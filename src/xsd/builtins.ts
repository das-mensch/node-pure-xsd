import { XSD_NAMESPACE } from "./constants.js";
import type { QName } from "../xml/qname.js";

export function isBuiltInType(typeName: QName): boolean {
  return typeName.namespaceUri === XSD_NAMESPACE;
}

export function validateBuiltInType(typeName: QName, value: string): string | null {
  if (typeName.namespaceUri !== XSD_NAMESPACE) {
    return `Unsupported non-XSD built-in type: ${typeName.localName}`;
  }

  switch (typeName.localName) {
    case 'string':
      return null;

    case 'integer':
      return /^[-+]?\d+$/.test(value)
        ? null
        : `Value '${value}' is not a valid xs:integer`;

    default:
      return `Unsupported XSD built-in type: xs:${typeName.localName}`;
  }
}
