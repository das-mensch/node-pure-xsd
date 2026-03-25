import type { ValidationError } from "./types.js";

export function makeError(path: string, code: string, message: string): ValidationError {
  return { path, code, message };
}
