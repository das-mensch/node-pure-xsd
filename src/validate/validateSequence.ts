import type { XmlElementNode } from "../xml/ast.js";
import { qNameKey, sameQName } from "../xml/qname.js";
import type { CompilerContext } from "../xsd/compile/context.js";
import type { SequenceParticle } from "../xsd/ir.js";
import { makeError } from "./helpers.js";
import type { ValidationError } from "./types.js";
import { validateElementAgainstDecl } from "./validateElementAgainstDecl.js";

function getElementChildren(node: XmlElementNode): XmlElementNode[] {
  return node.children.filter(
    (child): child is XmlElementNode => child.kind === 'element'
  );
}

export function validateSequence(
  ctx: CompilerContext,
  node: XmlElementNode,
  sequence: SequenceParticle,
  path: string
): ValidationError[] {
  const childElements = getElementChildren(node);
  const errors: ValidationError[] = [];

  let index = 0;

  for (const item of sequence.items) {
    if (item.kind !== 'element') {
      continue;
    }
    const expectedName = item.element.name;
    const expectedQName = qNameKey(item.element.name);
    let count = 0;

    while (index < childElements.length) {
      const current = childElements[index]!;
      if (!sameQName(current.name, expectedName)) {
        break;
      }

      const childPath = `${path}/${qNameKey(current.name)}`;
      errors.push(...validateElementAgainstDecl(ctx, current, item.element, childPath));
      count += 1;
      index += 1;

      if (item.element.maxOccurs !== 'unbounded' && count >= item.element.maxOccurs) {
        break;
      }
    }

    if (count < item.element.minOccurs) {
      errors.push(
        makeError(
          `${path}/${expectedQName}`,
          'missing_element',
          `Missing required element '${expectedQName}'.`
        )
      );
    }
  }

  if (index < childElements.length) {
    const unexpected = childElements[index]!;
    const unexpectedQnameKey = qNameKey(unexpected.name);
    errors.push(
      makeError(
        `${path}/${unexpectedQnameKey}`,
        'unexpected_element',
        `Unexpected element '${unexpectedQnameKey}'.`
      )
    );
  }

  return errors;
}
