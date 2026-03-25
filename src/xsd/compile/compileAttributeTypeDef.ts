import type { SimpleTypeDef } from "../ir.js";
import { compileSimpleType } from "./compileSimpleType.js";
import type { CompiledSimpleType, CompilerContext } from "./context.js";

export function compileAttributeTypeDef(ctx: CompilerContext, typeDef: SimpleTypeDef): CompiledSimpleType {
  const cachedCompiledType = ctx.compiledSimpleTypes.get(typeDef.internalId);
  if (cachedCompiledType !== undefined) {
    return cachedCompiledType;
  }
  const compiledSimpleType = compileSimpleType(ctx, typeDef);
  ctx.compiledSimpleTypes.set(typeDef.internalId, compiledSimpleType);
  return compiledSimpleType;
}
