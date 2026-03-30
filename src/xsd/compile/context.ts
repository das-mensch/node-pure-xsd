import type { ValidationError } from "../../validate/types.js";
import type { XmlElementNode } from "../../xml/ast.js";
import type { TypeDef } from "../ir.js";
import type { ComplexTypeStub, ElementStub, SimpleTypeStub } from "../stubs.js";

export type ParseResult<T = unknown> =
  | { ok: true, parsedValue: T }
  | { ok: false, error: ValidationError };

export type CompiledSimpleType<T = unknown> = {
  kind: 'simpleType';
  internalId: string;
  parse: (value: string) => ParseResult<T>;
  normalize: (value: string) => string;
  validate: (value: string, path: string) => ValidationError[];
};

export type CompiledComplexType = {
  kind: 'complexType';
  internalId: string;
  validate: (node: XmlElementNode, path: string) => ValidationError[];
};

export type CompiledType = CompiledComplexType | CompiledSimpleType;

export type CompilerContext = {
  targetNamespace: string;
  elementStubs: Map<string, ElementStub>;
  simpleTypeStubs: Map<string, SimpleTypeStub>;
  complexTypeStubs: Map<string, ComplexTypeStub>;
  nextTypeId: (prefix: 'simpleType' | 'complexType') => string;
  schemaTypes: Map<string, TypeDef>;
  compiledSimpleTypes: Map<string, CompiledSimpleType>;
  compiledComplexTypes: Map<string, CompiledComplexType>;
  compiledBuiltInTypes: Map<string, CompiledSimpleType>;
};

function createTypeIdGenerator(): (_: 'simpleType' | 'complexType') => string {
  let idxs: Record<'simpleType' | 'complexType', number> = {
    simpleType: 0,
    complexType: 0
  };
  return (prefix: 'simpleType' | 'complexType') => {
    const prefixedTypeId = `${prefix}_${idxs[prefix]}`;
    idxs[prefix]++;
    return prefixedTypeId;
  };
}

export function createCompilerContext(): CompilerContext {
  const generator = createTypeIdGenerator();
  return {
    targetNamespace: '',
    simpleTypeStubs: new Map(),
    complexTypeStubs: new Map(),
    elementStubs: new Map(),
    nextTypeId: (prefix: 'simpleType' | 'complexType') => generator(prefix),
    schemaTypes: new Map(),
    compiledSimpleTypes: new Map(),
    compiledComplexTypes: new Map(),
    compiledBuiltInTypes: new Map()
  };
}
