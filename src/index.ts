export { parseXml } from "./xml/parseXml.js";
export type {
  XmlDocument,
  XmlNode,
  XmlElementNode,
  XmlAttributeNode,
  XmlTextNode
} from "./xml/ast.js";

export type { QName } from "./xml/qname.js";

export { compileXsd } from "./xsd/compileXsd.js";
export type { CompiledSchema } from "./xsd/compileXsd.js";
export type {
  SchemaIr,
  ElementDecl,
  TypeDef,
  SimpleTypeDef,
  ComplexTypeDef,
  Particle,
  SequenceParticle,
  ElementParticle
} from "./xsd/ir.js";

export type { ValidationError, ValidationResult } from "./validate/types.js";
