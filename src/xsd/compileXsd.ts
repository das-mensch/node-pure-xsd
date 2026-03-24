import type { XmlElementNode, XmlNode } from "../xml/ast.js";
import { parseXml } from "../xml/parseXml.js";
import { qNameKey, sameQName } from "../xml/qname.js";
import type { ValidationError, ValidationResult } from "../validate/types.js";
import type {
  ComplexTypeDef,
  ElementDecl,
  SchemaIr,
  SequenceParticle,
  SimpleTypeDef,
  TypeDef
} from "./ir.js";
import { parseSchema } from "./parseSchema.js";
import { validateBuiltInType } from "./builtins.js";

export type CompiledSchema = {
  validate(xml: string): ValidationResult;
};

function getElementChildren(node: XmlElementNode): XmlElementNode[] {
  return node.children.filter(
    (child): child is XmlElementNode => child.kind === 'element'
  );
}

function getConcatenatedText(node: XmlElementNode): string {
  return node.children
    .filter((child): child is Extract<XmlNode, { kind: 'text' }> => child.kind === 'text')
    .map((child) => child.value)
    .join('');
}

function makeError(path: string, code: string, message: string): ValidationError {
  return { path, code, message };
}

function validateSimpleType(
  node: XmlElementNode,
  type: SimpleTypeDef,
  path: string
): ValidationError[] {
  const text = getConcatenatedText(node).trim();
  const error = validateBuiltInType(type.baseTypeName, text);

  return error ? [makeError(path, 'invalid_simple_type', error)] : [];
}

function validateSequence(
  node: XmlElementNode,
  sequence: SequenceParticle,
  path: string
): ValidationError[] {
  const childElements = getElementChildren(node);
  const errors: ValidationError[] = [];

  let index = 0;

  for (const item of sequence.items) {
    const expectedName = item.element.name;
    let count = 0;

    while (index < childElements.length) {
      const current = childElements[index]!;
      if (!sameQName(current.name, expectedName)) {
        break;
      }

      const childPath = `${path}/${current.name.localName}`;
      errors.push(...validateElementAgainstDecl(current, item.element, childPath));
      count += 1;
      index += 1;

      if (item.element.maxOccurs !== 'unbounded' && count >= item.element.maxOccurs) {
        break;
      }
    }

    if (count < item.element.minOccurs) {
      errors.push(
        makeError(
          path,
          'missing_element',
          `Expected element '${qNameKey(expectedName)}' at least ${item.element.minOccurs} time(s).`
        )
      );
    }
  }

  if (index < childElements.length) {
    const unexpected = childElements[index]!;
    const unexpectedQnameKey = qNameKey(unexpected.name);
    errors.push(
      makeError(
        `${path}/${unexpectedQnameKey}`,
        'unexpected_element',
        `Unexpected element '${unexpectedQnameKey}'.`
      )
    );
  }

  return errors;
}

function validateComplexType(
  node: XmlElementNode,
  type: ComplexTypeDef,
  path: string
): ValidationError[] {
  switch (type.content.kind) {
    case 'sequence':
      return validateSequence(node, type.content, path);
    default:
      return [];
  }
}

function validateType(
  node: XmlElementNode,
  type: TypeDef,
  path: string
): ValidationError[] {
  switch (type.kind) {
    case 'simpleType':
      return validateSimpleType(node, type, path);

    case 'complexType':
      return validateComplexType(node, type, path);
  }
}

function validateElementAgainstDecl(
  node: XmlElementNode,
  decl: ElementDecl,
  path: string
): ValidationError[] {
  if (sameQName(node.name, decl.name)) {
    return validateType(node, decl.type, path);
  }
  return [
    makeError(
      path,
      'wrong_element_name',
      `Expected element '${qNameKey(node.name)}', got '${qNameKey(decl.name)}'.`
    )
  ];
}

function validateDocument(schema: SchemaIr, xmlRoot: XmlElementNode): ValidationResult {
  const rootKey = qNameKey(xmlRoot.name);
  const rootDecl = schema.rootElements.get(rootKey);

  if (!rootDecl) {
    return {
      valid: false,
      errors: [
        makeError(
          '/',
          'unknown_root',
          `No schema declaration found for root element '${rootKey}'.`
        )
      ]
    };
  }

  const path = `/${rootKey}`;
  const errors = validateElementAgainstDecl(xmlRoot, rootDecl, path);

  return {
    valid: errors.length === 0,
    errors
  };
}

export function compileXsd(xsd: string): CompiledSchema {
  const xsdAst = parseXml(xsd);
  const schema = parseSchema(xsdAst.root);

  return {
    validate(xml: string): ValidationResult {
      const xmlAst = parseXml(xml);
      return validateDocument(schema, xmlAst.root);
    }
  };
}
