import type { XmlElementNode } from "../xml/ast.js";
import { getAttribute, getChildElements } from "../xml/helpers.js";
import { qNameKey } from "../xml/qname.js";
import type { CompilerContext } from "./compile/context.js";
import { isXsElement } from "./helpers.js";
import { resolveSchemaTypeQName } from "./helpers.js";
import type { ComplexTypeStub, ElementStub, SimpleTypeStub } from "./stubs.js";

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
  };
}

function collectTopLevelComplexTypeStub(
  element: XmlElementNode,
  targetNamespace: string
): ComplexTypeStub {
  const localName = getAttribute(element, "name");
  if (!localName) {
    throw new Error(`xs:complexType is missing required attribute 'name'`);
  }

  return {
    name: resolveSchemaTypeQName(localName, element, targetNamespace),
    node: element
  };
}

function collectTopLevelSimpleTypeStub(
  element: XmlElementNode,
  targetNamespace: string
): SimpleTypeStub {
  const localName = getAttribute(element, "name");
  if (!localName) {
    throw new Error(`xs:simpleType is missing required attribute 'name'`);
  }

  return {
    name: resolveSchemaTypeQName(localName, element, targetNamespace),
    node: element
  };
}

export function collectSchemaDecls(ctx: CompilerContext, schemaElement: XmlElementNode): void {
  if (!isXsElement(schemaElement, "schema")) {
    throw new Error("Root element must be xs:schema.");
  }

  ctx.targetNamespace = getAttribute(schemaElement, "targetNamespace") ?? "";

  for (const child of getChildElements(schemaElement)) {
    if (isXsElement(child, "element")) {
      const element = collectTopLevelElementStub(child, ctx.targetNamespace);
      ctx.elementStubs.set(qNameKey(element.name), element);
    }

    if (isXsElement(child, "complexType")) {
      const complexType = collectTopLevelComplexTypeStub(child, ctx.targetNamespace);
      ctx.complexTypeStubs.set(qNameKey(complexType.name), complexType);
    }

    if (isXsElement(child, "simpleType")) {
      const simpleType = collectTopLevelSimpleTypeStub(child, ctx.targetNamespace);
      ctx.simpleTypeStubs.set(qNameKey(simpleType.name), simpleType);
    }
  }
}
