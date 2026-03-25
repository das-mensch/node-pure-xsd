import { SaxesParser, type SaxesTag } from "saxes";
import type {
  XmlAttributeNode,
  XmlDocument,
  XmlElementNode,
  XmlTextNode
} from "./ast.js";

type OpenElementFrame = {
  element: XmlElementNode;
};

function toAttributeNodes(tag: SaxesTag): XmlAttributeNode[] {
  const result: XmlAttributeNode[] = [];

  for (const attr of Object.values(tag.attributes)) {
    result.push({
      name: {
        // xmlns is set to true, so we can safely assume that uri and local are set!
        namespaceUri: attr.uri,
        localName: attr.local
      },
      value: attr.value
    });
  }

  return result;
}

export function parseXml(xml: string): XmlDocument {
  const parser = new SaxesParser({ xmlns: true });

  const stack: OpenElementFrame[] = [];
  let root: XmlElementNode | null = null;
  let parseError: Error | null = null;

  parser.on("error", (err) => {
    parseError = err;
  });

  parser.on("opentag", (tag: SaxesTag) => {
    const element: XmlElementNode = {
      kind: "element",
      name: {
        // xmlns is set to true, so we can safely assume that uri and local are set!
        namespaceUri: tag.uri!,
        localName: tag.local!
      },
      attributes: toAttributeNodes(tag),
      children: [],
      nsBindings: {}
    };

    const parent = stack.at(-1);
    if (parent) {
      element.nsBindings = {...parent.element.nsBindings, ...tag.ns};
      parent.element.children.push(element);
    } else if (root === null) {
      element.nsBindings = tag.ns ?? {};
      root = element;
    } else {
      parseError = new Error("XML document must have exactly one root element.");
    }

    stack.push({ element });
  });

  parser.on("text", (text: string) => {
    const parent = stack.at(-1);
    if (!parent) {
      if (text.trim().length > 0) {
        parseError = new Error("Text outside the root element is not supported.");
      }
      return;
    }

    const textNode: XmlTextNode = {
      kind: "text",
      value: text
    };

    parent.element.children.push(textNode);
  });

  parser.on("closetag", () => {
    stack.pop();
  });

  parser.write(xml).close();

  if (parseError) {
    throw parseError;
  }

  // saxes already guarantees a single root element for well-formed XML so root must be non-null here
  return { root: root! };
}
