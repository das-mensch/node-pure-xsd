import type { XmlElementNode } from "../xml/ast.js";
import { qNameKey } from "../xml/qname.js";
import type { CompilerContext } from "../xsd/compile/context.js";
import type { SchemaIr } from "../xsd/ir.js";
import { makeError } from "./helpers.js";
import type { ValidationResult } from "./types.js";
import { validateElementAgainstDecl } from "./validateElementAgainstDecl.js";

export function validateDocument(
  ctx: CompilerContext,
  schema: SchemaIr,
  xmlRoot: XmlElementNode
): ValidationResult {
  const rootKey = qNameKey(xmlRoot.name);
  const rootDecl = schema.elements.get(rootKey);

  if (!rootDecl) {
    return {
      valid: false,
      errors: [
        makeError(
          '/',
          'unknown_root',
          `No schema declaration found for root element '${rootKey}'.`
        )
      ]
    };
  }

  const path = `/${rootKey}`;
  const errors = validateElementAgainstDecl(ctx, xmlRoot, rootDecl, path);

  return {
    valid: errors.length === 0,
    errors
  };
}
