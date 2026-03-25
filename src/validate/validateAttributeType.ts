import type { XmlAttributeNode } from "../xml/ast.js";
import { compileAttributeTypeRef } from "../xsd/compile/compileAttributeTypeRef.js";
import type { CompilerContext } from "../xsd/compile/context.js";
import type { TypeRef } from "../xsd/ir.js";
import type { ValidationError } from "./types.js";

export function validateAttributeType(
  ctx: CompilerContext,
  node: XmlAttributeNode,
  typeRef: TypeRef,
  path: string
): ValidationError[] {
  const compiledType = compileAttributeTypeRef(ctx, typeRef);
  return compiledType.validate(node.value, path);
}
