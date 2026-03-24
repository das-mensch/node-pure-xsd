import type { QName } from "./qname.js";

export type XmlNode = XmlElementNode | XmlTextNode;

export type XmlDocument = {
  root: XmlElementNode;
};

export type XmlElementNode = {
  kind: "element";
  name: QName;
  attributes: XmlAttributeNode[];
  children: XmlNode[];
};

export type XmlAttributeNode = {
  name: QName;
  value: string;
};

export type XmlTextNode = {
  kind: "text";
  value: string;
};
