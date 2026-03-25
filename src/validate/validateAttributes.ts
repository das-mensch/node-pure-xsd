import type { XmlElementNode } from "../xml/ast.js";
import { qNameKey, sameQName } from "../xml/qname.js";
import type { CompilerContext } from "../xsd/compile/context.js";
import type { AttributeDecl, TypeRef } from "../xsd/ir.js";
import { makeError } from "./helpers.js";
import type { ValidationError } from "./types.js";
import { validateAttributeType } from "./validateAttributeType.js";

function validateRequiredAttributes(
  node: XmlElementNode,
  attributeDecls: AttributeDecl[],
  path: string
): ValidationError[] {
  const errors: ValidationError[] = [];
  for (const decl of attributeDecls) {
    if (decl.use !== 'required') {
      continue;
    }

    const isPresent = node.attributes.some(attr => sameQName(attr.name, decl.name));
    if (!isPresent) {
      const attrKey = qNameKey(decl.name);
      errors.push(
        makeError(
          `${path}#${attrKey}`,
          'missing_attribute',
          `Attribute '${attrKey}' is required on ${qNameKey(node.name)}.`
        )
      );
    }
  }
  return errors;
}

function validateExistingAttributes(
  ctx: CompilerContext,
  node: XmlElementNode,
  attributeDecls: AttributeDecl[],
  path: string
): ValidationError[] {
  const declByKey = new Map<string, AttributeDecl>();
  for (const decl of attributeDecls) {
    declByKey.set(qNameKey(decl.name), decl);
  }
  const errors: ValidationError[] = [];
  for (const attr of node.attributes) {
    const attrKey = qNameKey(attr.name);
    const decl = declByKey.get(qNameKey(attr.name));
    if (!decl) {
      errors.push(
        makeError(
          `${path}#${attrKey}`,
          'unexpected_attribute',
          `Attribute '${attrKey}' is not expected on ${qNameKey(node.name)}.`
        )
      );
      continue;
    }
    errors.push(
      ...validateAttributeType(ctx, attr, decl.typeRef, `${path}#${attrKey}`)
    );
  }
  return errors;
}

export function validateAttributes(
  ctx: CompilerContext,
  node: XmlElementNode,
  attributeDecls: AttributeDecl[],
  path: string
): ValidationError[] {
  return [
    ...validateRequiredAttributes(node, attributeDecls, path),
    ...validateExistingAttributes(ctx, node, attributeDecls, path)
  ]
}
