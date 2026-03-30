import { XSD_NAMESPACE } from "./constants.js";
import { qNameKey, type QName } from "../xml/qname.js";
import type { CompiledSimpleType, ParseResult } from "./compile/context.js";
import type { ValidationError } from "../validate/types.js";
import { makeError } from "../validate/helpers.js";

function parseXsInteger (value: string): ParseResult<bigint> {
  const normalisedValue = value.trim().replace(/\s/g, '');
  if (!/^[+-]?\d+$/.test(normalisedValue)) {
    return {
      ok: false,
      error: makeError('', 'invalid_integer', `'${value}' is not a valid xs:integer`)
    };
  }
  try {
    const parsedValue = BigInt(normalisedValue);
    return {
      ok: true,
      parsedValue
    };
  } catch {
    return {
      ok: false,
      error: makeError('', 'invalid_integer', `${value} is not a valid xs:integer`)
    };
  }
}

export function isBuiltInType(typeName: QName): boolean {
  return typeName.namespaceUri === XSD_NAMESPACE;
}

export function compileBuiltInType(name: QName): CompiledSimpleType {
  switch (name.localName) {
    case 'string':
      return {
        kind: 'simpleType',
        internalId: 'builtin_string',
        parse: (value: string) => ({ ok: true, parsedValue: value }),
        validate: (_value: string) => [] as ValidationError[]
      };

    case 'integer':
      return {
        kind: 'simpleType',
        internalId: 'builtin_integer',
        parse: parseXsInteger,
        validate: (value: string, path: string) => {
          const parseResult = parseXsInteger(value);
          if (parseResult.ok === true) {
            return [];
          }
          return [
            {
              ...parseResult.error,
              path
            }
          ];
        }
      };

    default:
      throw new Error(`could not create builtin type ${qNameKey(name)}`);
  }
}
