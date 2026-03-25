import type { XmlElementNode } from "../xml/ast.js";
import type { QName } from "../xml/qname.js";

export type SchemaDecls = {
  targetNamespace: string;
  elementStubs: Map<string, ElementStub>;
  simpleTypeStubs: Map<string, SimpleTypeStub>;
  complexTypeStubs: Map<string, ComplexTypeStub>;
};

export type ElementStub = {
  node: XmlElementNode;
  name: QName;
  minOccurs: number;
  maxOccurs: number | 'unbounded';
};

export type SimpleTypeStub = {
  node: XmlElementNode;
  name: QName;
};

export type ComplexTypeStub = {
  node: XmlElementNode;
  name: QName;
};
