import { validateAttributes } from "../../validate/validateAttributes.js"
import { validateComplexTypeContent } from "../../validate/validateComplexTypeContent.js"
import type { XmlElementNode } from "../../xml/ast.js"
import type { ComplexTypeDef } from "../ir.js"
import type { CompiledComplexType, CompilerContext } from "./context.js"

export function compileComplexType(ctx: CompilerContext, typeDef: ComplexTypeDef): CompiledComplexType {
  return {
    kind: 'complexType',
    internalId: typeDef.internalId,
    validate: (node: XmlElementNode, path: string) => {
      return [
        ...validateAttributes(ctx, node, typeDef.attributes, path),
        ...validateComplexTypeContent(ctx, node, typeDef, path)
      ]
    }
  }
}