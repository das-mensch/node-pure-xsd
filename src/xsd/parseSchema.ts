import type { XmlElementNode } from "../xml/ast.js";
import { collectSchemaDecls } from "./collectSchemaDecls.js";
import { compileSchema } from "./compile/compileSchema.js";
import type { CompilerContext } from "./compile/context.js";
import type { SchemaIr } from "./ir.js";

export function parseSchema(ctx: CompilerContext, schemaElement: XmlElementNode): SchemaIr {
  collectSchemaDecls(ctx, schemaElement);
  return compileSchema(ctx);
}
