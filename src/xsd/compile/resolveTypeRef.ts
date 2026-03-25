import { qNameKey, type QName } from "../../xml/qname.js";
import { XSD_NAMESPACE } from "../constants.js";
import type { TypeDef, TypeRef } from "../ir.js";
import type { CompilerContext } from "./context.js";

export type ResolvedTypeRef =
  | {
      kind: 'schemaType';
      type: TypeDef;
    }
  | {
      kind: 'builtInType';
      name: QName;
    }
  | {
      kind: 'notFound';
      name: QName;
    };

export function resolveTypeRef(ctx: CompilerContext, typeRef: TypeRef): ResolvedTypeRef {
  if (typeRef.kind === 'inline') {
    return {
      kind: 'schemaType',
      type: typeRef.type
    };
  }

  const userDefinedType = ctx.schemaTypes.get(qNameKey(typeRef.name));
  if (userDefinedType) {
    return {
      kind: 'schemaType',
      type: userDefinedType
    };
  }

  if (typeRef.name.namespaceUri === XSD_NAMESPACE) {
    return {
      kind: 'builtInType',
      name: typeRef.name
    };
  }

  return {
    kind: 'notFound',
    name: typeRef.name
  };
}
