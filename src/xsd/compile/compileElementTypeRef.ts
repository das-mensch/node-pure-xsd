import { qNameKey } from "../../xml/qname.js";
import { compileBuiltInType } from "../builtins.js";
import type { TypeRef } from "../ir.js";
import { compileBuiltinTypeRef } from "./compileBuiltinTypeRef.js";
import { compileElementTypeDef } from "./compileElementTypeDef.js";
import type { CompiledType, CompilerContext } from "./context.js";
import { resolveTypeRef } from "./resolveTypeRef.js";

export function compileElementTypeRef(ctx: CompilerContext, typeRef: TypeRef): CompiledType {
  const resolved = resolveTypeRef(ctx, typeRef);

  switch (resolved.kind) {
    case 'schemaType':
      return compileElementTypeDef(ctx, resolved.type);

    case 'builtInType':
      return compileBuiltinTypeRef(ctx, resolved);

    case 'notFound':
      throw new Error(`Type not found: ${qNameKey(resolved.name)}`);
  }
}
