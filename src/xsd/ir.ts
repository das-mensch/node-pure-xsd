import type { QName } from "../xml/qname.ts";

export type SchemaIr = {
  targetNamespace: string | null;
  elements: Map<string, ElementDecl>;
  types: Map<string, TypeDef>;
};

export type ElementDecl = {
  kind: 'element';
  name: QName;
  typeRef: TypeRef;
  minOccurs: number;
  maxOccurs: number | 'unbounded';
};

export type AttributeDecl = {
  kind: 'attribute';
  name: QName;
  typeRef: TypeRef;
  use: 'optional' | 'required';
};

export type TypeRef =
  | { kind: 'named'; name: QName }
  | { kind: 'inline'; type: TypeDef };

export type TypeDef = SimpleTypeDef | ComplexTypeDef;

export type SimpleTypeDef = {
  kind: 'simpleType';
  name?: QName;
  baseType: QName;
  facets: Facet[];
  // compile-time only type id for cache lookup
  internalId: string;
};

export type ComplexTypeDef = {
  kind: 'complexType';
  name?: QName;
  content: Particle;
  attributes: AttributeDecl[];
  // compile-time only type id for cache lookup
  internalId: string;
};

export type Particle = SequenceParticle | ChoiceParticle | ElementParticle;

export type SequenceParticle = {
  kind: 'sequence';
  items: Particle[];
};

export type ChoiceParticle = {
  kind: 'choice';
  items: Particle[];
};

export type ElementParticle = {
  kind: 'element';
  element: ElementDecl;
};

export type EnumerationFacet = {
  kind: 'enumeration';
  value: string
}

export type MinInclusiveFacet = {
  kind: 'minInclusive';
  value: number
}

export type MaxInclusiveFacet = {
  kind: 'maxInclusive';
  value: number
}

export type PatternFacet = {
  kind: 'pattern';
  value: string
}

export type Facet =
  | EnumerationFacet
  | MinInclusiveFacet
  | MaxInclusiveFacet
  | PatternFacet;
