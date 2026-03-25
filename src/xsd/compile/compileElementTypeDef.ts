import type { TypeDef } from "../ir.js";
import { compileComplexType } from "./compileComplexType.js";
import { compileSimpleType } from "./compileSimpleType.js";
import type { CompiledType, CompilerContext } from "./context.js";

export function compileElementTypeDef(ctx: CompilerContext, typeDef: TypeDef): CompiledType {
  if (typeDef.kind === 'simpleType') {
    const cachedCompiledSimpleType = ctx.compiledSimpleTypes.get(typeDef.internalId);
    if (cachedCompiledSimpleType !== undefined) {
      return cachedCompiledSimpleType;
    }
    const compiledSimpleType = compileSimpleType(ctx, typeDef);
    ctx.compiledSimpleTypes.set(typeDef.internalId, compiledSimpleType);
    return compiledSimpleType;
  }

  const cachedCompiledComplexType = ctx.compiledComplexTypes.get(typeDef.internalId);
  if (cachedCompiledComplexType !== undefined) {
    return cachedCompiledComplexType;
  }
  const compiledComplexType = compileComplexType(ctx, typeDef);
  ctx.compiledComplexTypes.set(typeDef.internalId, compiledComplexType);
  return compiledComplexType;
}
