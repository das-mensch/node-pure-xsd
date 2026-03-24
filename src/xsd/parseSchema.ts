import type { XmlElementNode } from "../xml/ast.js";
import { getAttribute, getChildElements, getSingleChildElement } from "../xml/helpers.js";
import { qNameKey, type QName } from "../xml/qname.js";
import { XSD_NAMESPACE } from "./constants.js";
import type {
  ComplexTypeDef,
  ElementDecl,
  ElementParticle,
  Particle,
  SchemaIr,
  SequenceParticle,
  SimpleTypeDef,
  TypeDef
} from "./ir.js";

function isXsElement(element: XmlElementNode, localName: string): boolean {
  return (
    element.name.namespaceUri === XSD_NAMESPACE &&
    element.name.localName === localName
  );
}

function parseOccurs(value: string | undefined, fallback: number): number | 'unbounded' {
  if (value === undefined) {
    return fallback;
  }

  if (value === 'unbounded') {
    return 'unbounded';
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`Invalid occurrence value: ${value}`);
  }

  return parsed;
}

function parseTypeQName(typeValue: string, schemaTargetNamespace: string | null): QName {
  if (typeValue.startsWith('xs:')) {
    return {
      namespaceUri: XSD_NAMESPACE,
      localName: typeValue.slice(3)
    };
  }

  return {
    namespaceUri: schemaTargetNamespace,
    localName: typeValue
  };
}

function parseSimpleTypeFromTypeAttribute(
  typeValue: string,
  schemaTargetNamespace: string
): SimpleTypeDef {
  return {
    kind: 'simpleType',
    baseTypeName: parseTypeQName(typeValue, schemaTargetNamespace)
  };
}

function parseNestedElement(
  element: XmlElementNode,
  schemaTargetNamespace: string
): ElementParticle {
  const name = getAttribute(element, 'name');
  if (!name) {
    throw new Error(`xs:element is missing required 'name' attribute.`);
  }

  const typeAttr = getAttribute(element, 'type');
  if (!typeAttr) {
    throw new Error(`Nested xs:element currently requires a 'type' attribute.`);
  }

  const minOccurs = parseOccurs(getAttribute(element, 'minOccurs'), 1);
  const maxOccurs = parseOccurs(getAttribute(element, 'maxOccurs'), 1);

  if (typeof minOccurs !== 'number') {
    throw new Error(`minOccurs cannot be 'unbounded'.`);
  }

  const elementDecl: ElementDecl = {
    kind: 'element',
    name: {
      namespaceUri: schemaTargetNamespace,
      localName: name
    },
    type: parseSimpleTypeFromTypeAttribute(typeAttr, schemaTargetNamespace),
    minOccurs,
    maxOccurs
  };

  return {
    kind: 'element',
    element: elementDecl
  };
}

function parseSequence(
  sequenceElement: XmlElementNode,
  schemaTargetNamespace: string
): SequenceParticle {
  const items = getChildElements(sequenceElement).map((child) => {
    if (!isXsElement(child, 'element')) {
      throw new Error(`Unsupported child in xs:sequence: ${qNameKey(child.name)}`);
    }

    return parseNestedElement(child, schemaTargetNamespace);
  });

  return {
    kind: 'sequence',
    items
  };
}

function parseComplexType(
  complexTypeElement: XmlElementNode,
  schemaTargetNamespace: string
): ComplexTypeDef {
  const sequence = getSingleChildElement(
    complexTypeElement,
    (child) => isXsElement(child, 'sequence')
  );

  if (!sequence) {
    throw new Error('Only xs:complexType with xs:sequence is supported currently.');
  }

  return {
    kind: 'complexType',
    content: parseSequence(sequence, schemaTargetNamespace)
  };
}

function parseElementType(
  element: XmlElementNode,
  schemaTargetNamespace: string
): TypeDef {
  const typeAttr = getAttribute(element, 'type');
  if (typeAttr) {
    return parseSimpleTypeFromTypeAttribute(typeAttr, schemaTargetNamespace);
  }

  const complexType = getSingleChildElement(
    element,
    (child) => isXsElement(child, 'complexType')
  );

  if (complexType) {
    return parseComplexType(complexType, schemaTargetNamespace);
  }

  throw new Error(`xs:element must define either a 'type' attribute or an inline xs:complexType.`);
}

function parseTopLevelElement(
  element: XmlElementNode,
  schemaTargetNamespace: string
): ElementDecl {
  const name = getAttribute(element, 'name');
  if (!name) {
    throw new Error(`Top-level xs:element is missing required 'name' attribute.`);
  }

  return {
    kind: 'element',
    name: {
      namespaceUri: schemaTargetNamespace,
      localName: name
    },
    type: parseElementType(element, schemaTargetNamespace),
    minOccurs: 1,
    maxOccurs: 1
  };
}

export function parseSchema(schemaElement: XmlElementNode): SchemaIr {
  if (!isXsElement(schemaElement, 'schema')) {
    throw new Error('Root element must be xs:schema.');
  }

  const targetNamespace = getAttribute(schemaElement, 'targetNamespace') ?? '';
  const rootElements = new Map<string, ElementDecl>();

  for (const child of getChildElements(schemaElement)) {
    if (!isXsElement(child, 'element')) {
      throw new Error(`Unsupported top-level schema child: ${child.name.localName}`);
    }

    const elementDecl = parseTopLevelElement(child, targetNamespace);
    rootElements.set(qNameKey(elementDecl.name), elementDecl);
  }

  return {
    targetNamespace,
    rootElements
  };
}
