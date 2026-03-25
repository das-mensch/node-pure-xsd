import type { ValidationResult } from "../validate/types.js";
import { validateDocument } from "../validate/validateDocument.js";
import { parseXml } from "../xml/parseXml.js";
import { createCompilerContext } from "./compile/context.js";
import { parseSchema } from "./parseSchema.js";

export type CompiledSchema = {
  validate(xml: string): ValidationResult;
};

export function compileXsd(xsd: string): CompiledSchema {
  const xsdAst = parseXml(xsd);
  const ctx = createCompilerContext();
  const schema = parseSchema(ctx, xsdAst.root);

  return {
    validate(xml: string): ValidationResult {
      const xmlAst = parseXml(xml);
      return validateDocument(ctx, schema, xmlAst.root);
    }
  };
}
