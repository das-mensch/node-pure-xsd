import type { CompilerContext } from "../compile/context.js";
import { compileComplexTypeDef, compileElementDeclFromStub } from "./compileComplexTypeDef.js";
import { compileSimpleTypeDef } from "./compileSimpleTypeDef.js";
import type { SchemaIr, TypeDef } from "../ir.js";
import type { ComplexTypeStub, ElementStub, SimpleTypeStub } from "../stubs.js";

export function compileSchema(ctx: CompilerContext): SchemaIr {
  const types: Map<string, TypeDef> = new Map();
  const elements = new Map();

  Array.from(ctx.simpleTypeStubs).forEach(([key, value]: [string, SimpleTypeStub]) => {
    types.set(key, compileSimpleTypeDef(value, ctx));
  });

  Array.from(ctx.complexTypeStubs).forEach(([key, value]: [string, ComplexTypeStub]) => {
    types.set(key, compileComplexTypeDef(value, ctx));
  });

  Array.from(ctx.elementStubs).forEach(([key, value]: [string, ElementStub]) => {
    elements.set(key, compileElementDeclFromStub(value, ctx));
  });

  ctx.schemaTypes = types;

  return {
    elements,
    types,
    targetNamespace: ctx.targetNamespace
  };
}
