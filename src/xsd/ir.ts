import type { QName } from "../xml/qname.ts";

export type SchemaIr = {
  targetNamespace: string | null;
  rootElements: Map<string, ElementDecl>;
};

export type ElementDecl = {
  kind: 'element';
  name: QName;
  type: TypeDef;
  minOccurs: number;
  maxOccurs: number | 'unbounded';
};

export type TypeDef = SimpleTypeDef | ComplexTypeDef;

export type SimpleTypeDef = {
  kind: 'simpleType';
  baseTypeName: QName;
};

export type ComplexTypeDef = {
  kind: 'complexType';
  content: Particle;
};

export type Particle = SequenceParticle | ElementParticle;

export type SequenceParticle = {
  kind: 'sequence';
  items: ElementParticle[];
};

export type ElementParticle = {
  kind: 'element';
  element: ElementDecl;
};
