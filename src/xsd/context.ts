import type { SchemaDecls } from "./stubs.js"

type CompilerContext = {
  schemaDecls: SchemaDecls;
  typeIdGenerator: Generator<number, never, void>;
};