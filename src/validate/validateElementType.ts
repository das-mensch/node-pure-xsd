import type { XmlElementNode } from "../xml/ast.js";
import { getConcatenatedText } from "../xml/helpers.js";
import type { CompiledType, CompilerContext } from "../xsd/compile/context.js";
import type { ValidationError } from "./types.js";

export function validateElementType(
  node: XmlElementNode,
  compiledType: CompiledType,
  path: string
): ValidationError[] {
  switch (compiledType.kind) {
    case "complexType":
      return compiledType.validate(node, path);
    case "simpleType":
      return compiledType.validate(getConcatenatedText(node), path);
  }
}
