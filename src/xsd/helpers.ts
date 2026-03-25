import type { XmlElementNode } from "../xml/ast.js";
import { XSD_NAMESPACE } from "./constants.js";

export function isXsElement(element: XmlElementNode, localName: string): boolean {
  return (
    element.name.namespaceUri === XSD_NAMESPACE &&
    element.name.localName === localName
  );
}
