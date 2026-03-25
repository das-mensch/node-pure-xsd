import type { XmlElementNode } from "../xml/ast.js";
import type { CompilerContext } from "../xsd/compile/context.js";
import type { ComplexTypeDef } from "../xsd/ir.js";
import type { ValidationError } from "./types.js";
import { validateSequence } from "./validateSequence.js";

export function validateComplexTypeContent(
  ctx: CompilerContext,
  node: XmlElementNode,
  typeDef: ComplexTypeDef,
  path: string
): ValidationError[] {
  switch (typeDef.content.kind) {
    case 'sequence':
      return validateSequence(ctx, node, typeDef.content, path);
    default:
      // TODO: support other childs
      throw new Error(`handling for ${typeDef.content.kind} not implemented`);
  }
}
