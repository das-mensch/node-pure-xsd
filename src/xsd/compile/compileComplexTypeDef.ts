import type { XmlElementNode } from "../../xml/ast.js";
import { getAttribute, getChildElements } from "../../xml/helpers.js";
import { sameQName } from "../../xml/qname.js";
import type { CompilerContext } from "../compile/context.js";
import { XSD_NAMESPACE } from "../constants.js";
import { isXsElement } from "../helpers.js";
import type {
  AttributeDecl,
  ComplexTypeDef,
  ElementDecl,
  ElementParticle,
  Particle,
  SequenceParticle
} from "../ir.js";
import { compileInlineSimpleTypeDef } from "./compileSimpleTypeDef.js";
import { parseOccurs, resolveSchemaTypeQName } from "../helpers.js";
import type { ComplexTypeStub, ElementStub } from "../stubs.js";

function compileLocalElementParticle(node: XmlElementNode, ctx: CompilerContext): ElementParticle {
  return {
    kind: "element",
    element: compileElementDeclFromNode(node, ctx)
  };
}

function compileSequenceParticle(node: XmlElementNode, ctx: CompilerContext): SequenceParticle {
  return {
    kind: "sequence",
    items: getChildElements(node).map(el => compileLocalElementParticle(el, ctx))
  };
}

function compileParticle(node: XmlElementNode, ctx: CompilerContext): Particle {
  switch (node.name.localName) {
    case "sequence":
      return compileSequenceParticle(node, ctx);
    case "choice":
    case "all":
    case "group":
    case "any":
      throw new Error(
        `not-implemented: xs:complexType currently does not support an element of type ${node.name.localName}`
      );
    default:
      throw new Error(`xs:complexType does not support an element of type ${node.name.localName}`);
  }
}

function compileAttributeDecl(node: XmlElementNode, ctx: CompilerContext): AttributeDecl {
  const localName = getAttribute(node, "name");
  if (!localName) {
    throw new Error(`xs:attribute is missing required attribute 'name'`);
  }

  const baseAttributeDecl: Omit<AttributeDecl, "typeRef"> = {
    kind: "attribute",
    name: {
      localName,
      namespaceUri: ctx.targetNamespace
    },
    use: (getAttribute(node, "use") ?? "optional") as "required" | "optional"
  };

  const typeAttr = getAttribute(node, "type");
  if (typeAttr) {
    return {
      ...baseAttributeDecl,
      typeRef: {
        kind: "named",
        name: resolveSchemaTypeQName(typeAttr, node, ctx.targetNamespace)
      }
    };
  }

  const inlineSimpleType = getChildElements(node).find(
    child => sameQName(child.name, { namespaceUri: XSD_NAMESPACE, localName: "simpleType" })
  );

  if (inlineSimpleType) {
    return {
      ...baseAttributeDecl,
      typeRef: {
        kind: "inline",
        type: compileInlineSimpleTypeDef(inlineSimpleType, ctx)
      }
    };
  }

  throw new Error(`xs:attribute is missing type definition`);
}

export function compileComplexTypeDef(stub: ComplexTypeStub, ctx: CompilerContext): ComplexTypeDef {
  const particleNode = getChildElements(stub.node).find(child => isXsElement(child, "sequence"));
  if (!particleNode) {
    throw new Error(`xs:complexType must have one supported child content particle`);
  }

  const attributeNodes = getChildElements(stub.node).filter(child => isXsElement(child, "attribute"));

  return {
    internalId: ctx.nextTypeId("complexType"),
    kind: "complexType",
    name: stub.name,
    content: compileParticle(particleNode, ctx),
    attributes: attributeNodes.map(attr => compileAttributeDecl(attr, ctx))
  };
}

export function compileInlineComplexTypeDef(
  node: XmlElementNode,
  ctx: CompilerContext
): ComplexTypeDef {
  const particleNode = getChildElements(node).find(child => isXsElement(child, "sequence"));
  if (!particleNode) {
    throw new Error(`xs:complexType must have one supported child content particle`);
  }

  const attributeNodes = getChildElements(node).filter(child => isXsElement(child, "attribute"));

  return {
    internalId: ctx.nextTypeId("complexType"),
    kind: "complexType",
    content: compileParticle(particleNode, ctx),
    attributes: attributeNodes.map(attr => compileAttributeDecl(attr, ctx))
  };
}

export function compileElementDeclFromNode(node: XmlElementNode, ctx: CompilerContext): ElementDecl {
  const nodeName = getAttribute(node, 'name');
  if (!nodeName) {
    throw new Error(`name is required'.`);
  }

  const minOccurs = parseOccurs(getAttribute(node, "minOccurs"), 1);
  if (typeof minOccurs !== "number") {
    throw new Error(`minOccurs cannot be 'unbounded'.`);
  }

  const maxOccurs = parseOccurs(getAttribute(node, "maxOccurs"), 1);

  const stub: ElementStub = {
    name: resolveSchemaTypeQName(nodeName, node, ctx.targetNamespace),
    node,
    minOccurs,
    maxOccurs
  };

  return compileElementDeclFromStub(stub, ctx);
}

export function compileElementDeclFromStub(stub: ElementStub, ctx: CompilerContext): ElementDecl {
  const baseElementDecl: Omit<ElementDecl, "typeRef"> = {
    kind: "element",
    minOccurs: stub.minOccurs,
    maxOccurs: stub.maxOccurs,
    name: stub.name
  };

  const typeAttr = getAttribute(stub.node, "type");
  if (typeAttr) {
    return {
      ...baseElementDecl,
      typeRef: {
        kind: "named",
        name: resolveSchemaTypeQName(typeAttr, stub.node, ctx.targetNamespace)
      }
    };
  }

  const inlineComplexType = getChildElements(stub.node).find(
    child => sameQName(child.name, { namespaceUri: XSD_NAMESPACE, localName: "complexType" })
  );
  const inlineSimpleType = getChildElements(stub.node).find(
    child => sameQName(child.name, { namespaceUri: XSD_NAMESPACE, localName: "simpleType" })
  );

  if (inlineSimpleType && inlineComplexType) {
    throw new Error(`xs:element can not have xs:simpleType and xs:complexType at the same time`);
  }

  if (inlineComplexType) {
    return {
      ...baseElementDecl,
      typeRef: {
        kind: "inline",
        type: compileInlineComplexTypeDef(inlineComplexType, ctx)
      }
    };
  }

  if (inlineSimpleType) {
    return {
      ...baseElementDecl,
      typeRef: {
        kind: "inline",
        type: compileInlineSimpleTypeDef(inlineSimpleType, ctx)
      }
    };
  }

  throw new Error(
    `xs:element must define either a 'type' attribute or an inline xs:simpleType/xs:complexType`
  );
}
