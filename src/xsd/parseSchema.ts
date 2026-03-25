import type { XmlElementNode } from "../xml/ast.js";
import { getAttribute, getChildElements, getSingleChildElement } from "../xml/helpers.js";
import { qNameKey, sameQName, type QName } from "../xml/qname.js";
import { type CompilerContext } from "./compile/context.js";
import { XSD_NAMESPACE } from "./constants.js";
import { isXsElement } from "./helpers.js";
import type {
  AttributeDecl,
  ComplexTypeDef,
  ElementDecl,
  ElementParticle,
  EnumerationFacet,
  Facet,
  Particle,
  SchemaIr,
  SequenceParticle,
  SimpleTypeDef,
  TypeDef,
  TypeRef
} from "./ir.js";
import type { ComplexTypeStub, ElementStub, SchemaDecls, SimpleTypeStub } from "./stubs.js";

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

function collectTopLevelElementStub(element: XmlElementNode, targetNamespace: string): ElementStub {
  const localName = getAttribute(element, "name");
  if (!localName) {
    throw new Error(`xs:element is missing required attribute 'name'`);
  }
  return {
    name: resolveSchemaTypeQName(localName, element, targetNamespace),
    node: element,
    minOccurs: 1,
    maxOccurs: 1
  }
}

function collectTopLevelComplexTypeStub(element: XmlElementNode, targetNamespace: string): ComplexTypeStub {
  const localName = getAttribute(element, "name");
  if (!localName) {
    throw new Error(`xs:complexType is missing required attribute 'name'`);
  }
  return {
    name: resolveSchemaTypeQName(localName, element, targetNamespace),
    node: element,
  }
}

function collectTopLevelSimpleTypeStub(element: XmlElementNode, targetNamespace: string): SimpleTypeStub {
  const localName = getAttribute(element, "name");
  if (!localName) {
    throw new Error(`xs:simpleType is missing required attribute 'name'`);
  }
  return {
    name: resolveSchemaTypeQName(localName, element, targetNamespace),
    node: element,
  }
}

function collectSchemaDecl(ctx: CompilerContext, schemaElement: XmlElementNode): void {
  if (!isXsElement(schemaElement, 'schema')) {
    throw new Error('Root element must be xs:schema.');
  }
  ctx.targetNamespace = getAttribute(schemaElement, 'targetNamespace') ?? '';
  for (const child of getChildElements(schemaElement)) {
    if (isXsElement(child, 'element')) {
      const element = collectTopLevelElementStub(child, ctx.targetNamespace);
      ctx.elementStubs.set(qNameKey(element.name), element);
    }
    if (isXsElement(child, 'complexType')) {
      const cplxType = collectTopLevelComplexTypeStub(child, ctx.targetNamespace);
      ctx.complexTypeStubs.set(qNameKey(cplxType.name), cplxType);
    }
    if (isXsElement(child, 'simpleType')) {
      const simpleType = collectTopLevelSimpleTypeStub(child, ctx.targetNamespace);
      ctx.simpleTypeStubs.set(qNameKey(simpleType.name), simpleType);
    }
  }
}

function resolveSchemaTypeQName(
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

function compileBaseType(element: XmlElementNode, targetNamespace: string): QName {
  const restrictionQname: QName = {
    localName: 'restriction',
    namespaceUri: XSD_NAMESPACE
  };
  const restrictionElement = getChildElements(element).find(child => sameQName(restrictionQname, child.name))
  if (!restrictionElement) {
    throw new Error(`xs:simpleType without restriction element ${element.name}`);
  }
  const baseTypeAttribute = getAttribute(restrictionElement, 'base');
  if (!baseTypeAttribute) {
    throw new Error(`xs:restriction without base attribute ${element.name}`);
  }
  return resolveSchemaTypeQName(baseTypeAttribute, restrictionElement, targetNamespace);
}

function compileEnumerationFacet(element: XmlElementNode, ctx: CompilerContext): EnumerationFacet {
  const value = getAttribute(element, 'value', ctx.targetNamespace);
  if (!value) {
    throw new Error(`xs:enumeration is missing required attribute 'value'.`);
  }
  return {
    kind: 'enumeration',
    value
  }
}

function compileFacet(element: XmlElementNode, ctx: CompilerContext): Facet {
  if (element.name.namespaceUri !== XSD_NAMESPACE) {
    throw new Error(`Unknown restriction element ${qNameKey(element.name)}.`);
  }
  const localName = element.name.localName;
  switch (localName) {
    case 'enumeration':
      return compileEnumerationFacet(element, ctx);
    default:
      throw new Error(`${qNameKey(element.name)} support not implemented yet`);
  }
}

function compileFacets(element: XmlElementNode, ctx: CompilerContext): Facet[] {
  const restrictionElement = getSingleChildElement(element, child => isXsElement(child, 'restriction'));
  if (!restrictionElement) {
    return [];
  }
  return getChildElements(restrictionElement).map(el => compileFacet(el, ctx));
}

function compileSimpleTypeDef(element: SimpleTypeStub, ctx: CompilerContext): SimpleTypeDef {
  return {
    internalId: ctx.nextTypeId('simpleType'),
    baseType: compileBaseType(element.node, ctx.targetNamespace),
    facets: compileFacets(element.node, ctx),
    kind: 'simpleType',
    name: element.name
  }
}

function compileLocalElementParticle(node: XmlElementNode, ctx: CompilerContext): ElementParticle {
  return {
    kind: 'element',
    element: compileElementDeclFromNode(node, ctx)
  }
}

function compileSequenceParticle(node: XmlElementNode, ctx: CompilerContext): SequenceParticle {
  return {
    items: getChildElements(node).map(el => compileLocalElementParticle(el, ctx)),
    kind: 'sequence'
  };
}

function compileParticle(node: XmlElementNode, ctx: CompilerContext): Particle {
  switch (node.name.localName) {
    case 'sequence':
      return compileSequenceParticle(node, ctx);
    case 'choice':
    case 'all':
    case 'group':
    case 'any':
      throw new Error(`not-implemented: xs:complexType currently does not support an element of type ${node.name.localName}`);
    default:
      throw new Error(`xs:complexType does not support an element of type ${node.name.localName}`);
  }
}

function compileAttributeDecl(node: XmlElementNode, ctx: CompilerContext): AttributeDecl {
  const localName = getAttribute(node, "name");
  if (!localName) {
    throw new Error(`top level xs:attribute is missing required attribute 'name'`);
  }
  const baseAttributeDecl: Omit<AttributeDecl, 'typeRef'> = {
    kind: 'attribute',
    name: {
      localName,
      namespaceUri: ctx.targetNamespace
    },
    use: (getAttribute(node, 'use', ctx.targetNamespace) ?? 'optional') as 'required' | 'optional'
  };
  const typeAttr = getAttribute(node, 'type');
  if (typeAttr) {
    return {
      ...baseAttributeDecl,
      typeRef: { kind: 'named', name: resolveSchemaTypeQName(typeAttr, node, ctx.targetNamespace) }
    };
  }
  const inlineSimpleType = getChildElements(node).find(
    (child) => sameQName(child.name, { namespaceUri: XSD_NAMESPACE, localName: 'simpleType' })
  );

  if (inlineSimpleType) {
    return {
      ...baseAttributeDecl,
      typeRef: { kind: 'inline', type: compileSimpleTypeDef({ node: inlineSimpleType, name: inlineSimpleType.name }, ctx) }
    };
  }
  throw new Error(`xs.attribute is missing type definition`);
}

function compileComplexTypeDef(stub: ComplexTypeStub, ctx: CompilerContext): ComplexTypeDef {
  const particleNode = getChildElements(stub.node).find(child => isXsElement(child, 'sequence'));

  if (!particleNode) {
    throw new Error(`xs.complexType must have one child element`);
  }

  const attributeNodes = getChildElements(stub.node).filter(child => isXsElement(child, 'attribute'));

  return {
    internalId: ctx.nextTypeId('complexType'),
    kind: 'complexType',
    name: stub.name,
    content: compileParticle(particleNode, ctx),
    attributes: attributeNodes.map(attr => compileAttributeDecl(attr, ctx))
  }
}

function compileElementDeclFromNode(node: XmlElementNode, ctx: CompilerContext): ElementDecl {
  const minOccurs = parseOccurs(getAttribute(node, 'minOccurs'), 1);
  if (typeof minOccurs !== 'number') {
    throw new Error(`minOccurs cannot be 'unbounded'.`);
  }
  const maxOccurs = parseOccurs(getAttribute(node, 'maxOccurs'), 1);
  const elementStub = {
    maxOccurs,
    minOccurs,
    name: node.name,
    node
  };
  return compileElementDeclFromStub(elementStub, ctx);
}

function compileElementDeclFromStub(stub: ElementStub, ctx: CompilerContext): ElementDecl {
  const localName = getAttribute(stub.node, "name");
  if (!localName) {
    throw new Error(`top level xs:element is missing required attribute 'name'`);
  }
  const baseElementDecl: Omit<ElementDecl, 'typeRef'> = {
    kind: 'element',
    minOccurs: stub.minOccurs,
    maxOccurs: stub.maxOccurs,
    name: {
      localName,
      namespaceUri: ctx.targetNamespace
    }
  };
  const typeAttr = getAttribute(stub.node, "type");
  if (typeAttr) {
    return {
      ...baseElementDecl,
      typeRef: { kind: 'named', name: resolveSchemaTypeQName(typeAttr, stub.node, ctx.targetNamespace) }
    };
  }

  const inlineComplexType = getChildElements(stub.node).find(
    (child) => sameQName(child.name, { namespaceUri: XSD_NAMESPACE, localName: 'complexType' })
  );
  const inlineSimpleType = getChildElements(stub.node).find(
    (child) => sameQName(child.name, { namespaceUri: XSD_NAMESPACE, localName: 'simpleType' })
  );
  if (inlineSimpleType && inlineComplexType) {
    throw new Error(`xs:element can not have xs:simpleType and xs:complexType at the same time`);
  }

  if (inlineComplexType) {
    return {
      ...baseElementDecl,
      typeRef: { kind: 'inline', type: compileComplexTypeDef({ node: inlineComplexType, name: inlineComplexType.name }, ctx) }
    };
  }

  if (inlineSimpleType) {
    return {
      ...baseElementDecl,
      typeRef: { kind: 'inline', type: compileSimpleTypeDef({ node: inlineSimpleType, name: inlineSimpleType.name }, ctx) }
    };
  }
  throw new Error(
    `xs:element must define either a 'type' attribute or an inline xs:simpleType/xs:complexType`
  );
}

function compileSchema(ctx: CompilerContext): SchemaIr {
  const types: Map<string, TypeDef> = new Map();
  const elements: Map<string, ElementDecl> = new Map();
  Array.from(ctx.simpleTypeStubs)
    .forEach(([key, value]: [string, SimpleTypeStub]) => types.set(key, compileSimpleTypeDef(value, ctx)));
  Array.from(ctx.complexTypeStubs)
    .forEach(([key, value]: [string, ComplexTypeStub]) => types.set(key, compileComplexTypeDef(value, ctx)));
  Array.from(ctx.elementStubs)
    .forEach(([key, value]: [string, ElementStub]) => elements.set(key, compileElementDeclFromStub(value, ctx)));
  ctx.schemaTypes = types;
  return {
    elements,
    types,
    targetNamespace: ctx.targetNamespace
  }
}

export function parseSchema(ctx: CompilerContext, schemaElement: XmlElementNode): SchemaIr {
  collectSchemaDecl(ctx, schemaElement);
  return compileSchema(ctx);
}
