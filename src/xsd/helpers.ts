import type { XmlElementNode } from "../xml/ast.js";
import type { QName } from "../xml/qname.js";
import { XSD_NAMESPACE } from "./constants.js";

export function isXsElement(element: XmlElementNode, localName: string): boolean {
  return (
    element.name.namespaceUri === XSD_NAMESPACE &&
    element.name.localName === localName
  );
}

export function parseOccurs(value: string | undefined, fallback: number): number | "unbounded" {
  if (value === undefined) {
    return fallback;
  }

  if (value === "unbounded") {
    return "unbounded";
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`Invalid occurrence value: ${value}`);
  }

  return parsed;
}

export function resolveSchemaTypeQName(
  lexicalQName: string,
  ctxElement: XmlElementNode,
  schemaTargetNamespace: string
): QName {
  const colonIndex = lexicalQName.indexOf(":");

  if (colonIndex === -1) {
    return {
      namespaceUri: schemaTargetNamespace,
      localName: lexicalQName
    };
  }

  const prefix = lexicalQName.slice(0, colonIndex);
  const localName = lexicalQName.slice(colonIndex + 1);

  const namespaceUri = ctxElement.nsBindings[prefix];
  if (!namespaceUri) {
    throw new Error(`Unknown namespace prefix '${prefix}' in QName '${lexicalQName}'.`);
  }

  return {
    namespaceUri,
    localName
  };
}
