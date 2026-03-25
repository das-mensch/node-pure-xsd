import type { XmlElementNode } from "../xml/ast.js";
import { qNameKey, sameQName } from "../xml/qname.js";
import { compileElementTypeRef } from "../xsd/compile/compileElementTypeRef.js";
import type { CompilerContext } from "../xsd/compile/context.js";
import type { ElementDecl } from "../xsd/ir.js";
import { makeError } from "./helpers.js";
import type { ValidationError } from "./types.js";
import { validateElementType } from "./validateElementType.js";

export function validateElementAgainstDecl(
  ctx: CompilerContext,
  node: XmlElementNode,
  decl: ElementDecl,
  path: string
): ValidationError[] {
  if (sameQName(node.name, decl.name)) {
    const compiledType = compileElementTypeRef(ctx, decl.typeRef);
    return validateElementType(node, compiledType, path);
  }
  return [
    makeError(
      path,
      'wrong_element_name',
      `Expected element '${qNameKey(decl.name)}', got '${qNameKey(node.name)}'.`
    )
  ];
}