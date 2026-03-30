import { qNameKey } from "../../xml/qname.js";
import type { TypeRef } from "../ir.js";
import { compileBuiltinTypeRef } from "./compileBuiltinTypeRef.js";
import { compileSimpleType } from "./compileSimpleType.js";
import type { CompiledSimpleType, CompilerContext } from "./context.js";
import { resolveTypeRef } from "./resolveTypeRef.js";

export function compileAttributeTypeRef(ctx: CompilerContext, typeRef: TypeRef): CompiledSimpleType {
  const resolved = resolveTypeRef(ctx, typeRef);
  switch (resolved.kind) {
    case 'schemaType':
      if (resolved.type.kind === 'complexType') {
        const qname = resolved.type.name ? qNameKey(resolved.type.name) : 'anonymous';
        throw new Error(`${resolved.type.internalId} (${qname}): type was resolved to complexType`);
      }
      return compileSimpleType(ctx, resolved.type);

    case 'builtInType':
      return compileBuiltinTypeRef(ctx, resolved);

    case 'notFound':
      throw new Error(`Type not found: ${qNameKey(resolved.name)}`);
  }
}