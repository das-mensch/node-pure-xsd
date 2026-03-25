import { qNameKey } from "../../xml/qname.js";
import { compileBuiltInType } from "../builtins.js";
import type { CompiledSimpleType, CompilerContext } from "./context.js";
import type { ResolvedTypeRef } from "./resolveTypeRef.js";

export function compileBuiltinTypeRef(ctx: CompilerContext, typeRef: ResolvedTypeRef): CompiledSimpleType {
  if (typeRef.kind !== 'builtInType') {
    throw new Error(`typeRef is not of kind 'builtInType'`)
  }
  const builtInKey = qNameKey(typeRef.name);
  const cachedBuiltInType = ctx.compiledBuiltInTypes.get(builtInKey);
  if (cachedBuiltInType !== undefined) {
    return cachedBuiltInType;
  }
  const builtIn = compileBuiltInType(typeRef.name);
  if (!builtIn) {
    throw new Error(`Unsupported built-in type: ${builtInKey}`);
  }
  ctx.compiledBuiltInTypes.set(builtInKey, builtIn);
  return builtIn;
}