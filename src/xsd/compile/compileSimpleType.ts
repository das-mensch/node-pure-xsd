import { makeError } from "../../validate/helpers.js";
import type { ValidationError } from "../../validate/types.js";
import { qNameKey } from "../../xml/qname.js";
import { compileBuiltInType } from "../builtins.js";
import type { SimpleTypeDef } from "../ir.js";
import type { CompiledSimpleType, CompilerContext } from "./context.js";

type SimpleTypeValidatorFn = (value: string, path: string) => ValidationError[];

function compileSimpleTypeEnumValidatorFn(typeDef: SimpleTypeDef, compiledBuiltInType: CompiledSimpleType): SimpleTypeValidatorFn {
  const enumFacets = typeDef.facets.filter(facet => facet.kind === 'enumeration');
  if (enumFacets.length === 0) {
    return () => []
  }
  const parsedEnumVals = enumFacets.map(facet => compiledBuiltInType.parse(facet.value));
  const parseFailures = parsedEnumVals.filter(parsedVal => parsedVal.ok === false);
  if (parseFailures.length > 0) {
    throw new Error(`xs:enumeration '${typeDef.name ? qNameKey(typeDef.name) : typeDef.internalId}': ${parseFailures.map(fail => fail.error.message).join("\n")}`);
  }
  const valueSet = new Set(
    parsedEnumVals
      .filter(parsedVal => parsedVal.ok === true)
      .map(enumVal => enumVal.parsedValue)
  );

  return (value: string, path: string) => {
    const parsedValue = compiledBuiltInType.parse(value);
    if (parsedValue.ok === false) {
      return [
        {
          ...parsedValue.error,
          path
        }
      ];
    }
    if (!valueSet.has(parsedValue.parsedValue)) {
      return [
        makeError(
          path,
          'enum_mismatch',
          `xs:enumeration: ${value} is not part of allowed values for ${typeDef.name ? qNameKey(typeDef.name) : typeDef.internalId}`
        )
      ];
    }
    return [];
  };
}

function compileSimpleTypePatternValidator(typeDef: SimpleTypeDef, compiledBuiltInType: CompiledSimpleType): SimpleTypeValidatorFn {
  const patternFacets = typeDef.facets.filter(facet => facet.kind === 'pattern');
  const regexFns: { source: string, regex: RegExp}[] = patternFacets.map(pattern => ({source: pattern.value, regex: new RegExp(`^${pattern.value}$`)}));

  return (value: string, path: string) => {
    const normalizedValue = compiledBuiltInType.normalize(value);
    return regexFns.map(({ source, regex }) => {
      if (!regex.test(normalizedValue)) {
        return makeError(
          path,
          'pattern_mismatch',
          `xs:pattern: '${value}' does not match pattern '${source}' for ${typeDef.name ? qNameKey(typeDef.name) : typeDef.internalId}`
        )
      }
      return null;
    }).filter(result => result !== null)
  }
}

function compileSimpleTypeValidatorFn(typeDef: SimpleTypeDef, compiledBuiltInType: CompiledSimpleType): SimpleTypeValidatorFn {
  const enumValidator = compileSimpleTypeEnumValidatorFn(typeDef, compiledBuiltInType);
  const patternValidator = compileSimpleTypePatternValidator(typeDef, compiledBuiltInType);
  return (value: string, path: string) => [
    ...compiledBuiltInType.validate(value, path),
    ...enumValidator(value, path),
    ...patternValidator(value, path)
  ]
}

export function compileSimpleType(ctx: CompilerContext, typeDef: SimpleTypeDef): CompiledSimpleType {
  const cachedCompiledType = ctx.compiledSimpleTypes.get(typeDef.internalId);
  if (cachedCompiledType !== undefined) {
    return cachedCompiledType;
  }
  const baseTypeQnameKey = qNameKey(typeDef.baseType);
  let compiledBuiltInType = ctx.compiledBuiltInTypes.get(baseTypeQnameKey);
  if (!compiledBuiltInType) {
    compiledBuiltInType = compileBuiltInType(typeDef.baseType);
    ctx.compiledBuiltInTypes.set(baseTypeQnameKey, compiledBuiltInType);
  }
  const compiledSimpleType: CompiledSimpleType = {
    kind: 'simpleType',
    internalId: typeDef.internalId,
    normalize: compiledBuiltInType.normalize,
    parse: compiledBuiltInType.parse,
    validate: compileSimpleTypeValidatorFn(typeDef, compiledBuiltInType)
  };
  ctx.compiledSimpleTypes.set(typeDef.internalId, compiledSimpleType);
  return compiledSimpleType;
}
