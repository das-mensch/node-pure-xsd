import type { XmlElementNode } from "../../xml/ast.js";
import { getAttribute, getChildElements, getSingleChildElement } from "../../xml/helpers.js";
import { qNameKey } from "../../xml/qname.js";
import { XSD_NAMESPACE } from "../constants.js";
import { isXsElement, resolveSchemaTypeQName } from "../helpers.js";
import type { EnumerationFacet, Facet, PatternFacet, SimpleTypeDef } from "../ir.js";
import type { SimpleTypeStub } from "../stubs.js";
import type { CompilerContext } from "./context.js";

function compileBaseType(element: XmlElementNode, targetNamespace: string) {
  const restrictionElement = getSingleChildElement(element, child => isXsElement(child, "restriction"));
  if (!restrictionElement) {
    throw new Error(`xs:simpleType without restriction element`);
  }

  const baseTypeAttribute = getAttribute(restrictionElement, "base");
  if (!baseTypeAttribute) {
    throw new Error(`xs:restriction without base attribute`);
  }

  return resolveSchemaTypeQName(baseTypeAttribute, restrictionElement, targetNamespace);
}

function compileEnumerationFacet(element: XmlElementNode): EnumerationFacet {
  const value = getAttribute(element, "value");
  if (!value) {
    throw new Error(`xs:enumeration is missing required attribute 'value'.`);
  }

  return {
    kind: "enumeration",
    value
  };
}

function compilePatternFacet(element: XmlElementNode): PatternFacet {
  const value = getAttribute(element, "value");
  if (!value) {
    throw new Error(`xs:pattern is missing required attribute 'value'.`);
  }

  return {
    kind: "pattern",
    value
  };
}

function compileFacet(element: XmlElementNode): Facet {
  if (element.name.namespaceUri !== XSD_NAMESPACE) {
    throw new Error(`Unknown restriction element ${qNameKey(element.name)}.`);
  }

  switch (element.name.localName) {
    case "enumeration":
      return compileEnumerationFacet(element);
    case 'pattern':
      return compilePatternFacet(element);
    default:
      throw new Error(`${qNameKey(element.name)} support not implemented yet`);
  }
}

function compileFacets(element: XmlElementNode): Facet[] {
  const restrictionElement = getSingleChildElement(element, child => isXsElement(child, "restriction"));
  if (!restrictionElement) {
    return [];
  }

  return getChildElements(restrictionElement).map(compileFacet);
}

export function compileSimpleTypeDef(stub: SimpleTypeStub, ctx: CompilerContext): SimpleTypeDef {
  return {
    internalId: ctx.nextTypeId("simpleType"),
    baseType: compileBaseType(stub.node, ctx.targetNamespace),
    facets: compileFacets(stub.node),
    kind: "simpleType",
    name: stub.name
  };
}

export function compileInlineSimpleTypeDef(
  node: XmlElementNode,
  ctx: CompilerContext
): SimpleTypeDef {
  return {
    internalId: ctx.nextTypeId("simpleType"),
    baseType: compileBaseType(node, ctx.targetNamespace),
    facets: compileFacets(node),
    kind: "simpleType"
  };
}
