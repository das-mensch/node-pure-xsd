import { makeError } from "../../validate/helpers.js";
import { validateBuiltInType } from "../builtins.js";
import type { SimpleTypeDef } from "../ir.js";
import type { CompiledSimpleType, CompilerContext } from "./context.js";

export function compileSimpleType(ctx: CompilerContext, typeDef: SimpleTypeDef): CompiledSimpleType {
  return {
    kind: 'simpleType',
    internalId: typeDef.internalId,
    validate: (value: string, path: string) => {
      const error = validateBuiltInType(typeDef.baseType, value);
      return error ? [makeError(path, 'invalid_simple_type', error)] : [];
    }
  }
}
