import type { XmlAttributeNode, XmlElementNode, XmlNode } from "./ast.js";
import { sameQName } from "./qname.js";

export function getAttribute(
  element: XmlElementNode,
  localName: string,
  namespaceUri: string = ''
): string | undefined {
  return element.attributes.find(
    (attribute) => sameQName(attribute.name, { localName, namespaceUri })
  )?.value;
}

export function getChildElements(element: XmlElementNode): XmlElementNode[] {
  return element.children.filter(
    (child): child is XmlElementNode => child.kind === 'element'
  );
}

export function getSingleChildElement(
  element: XmlElementNode,
  predicate: (child: XmlElementNode) => boolean
): XmlElementNode | undefined {
  return getChildElements(element).find(predicate);
}

export function isWhitespaceTextNode(node: XmlNode): boolean {
  return node.kind === 'text' && node.value.trim().length === 0;
}

export function getConcatenatedText(node: XmlElementNode): string {
  return node.children
    .filter((child): child is Extract<XmlNode, { kind: 'text' }> => child.kind === 'text')
    .map((child) => child.value)
    .join('');
}
