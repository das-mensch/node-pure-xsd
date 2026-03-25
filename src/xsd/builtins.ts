import { XSD_NAMESPACE } from "./constants.js";
import { qNameKey, type QName } from "../xml/qname.js";
import type { CompiledSimpleType, CompiledType } from "./compile/context.js";
import type { ValidationError } from "../validate/types.js";
import { makeError } from "../validate/helpers.js";

export function isBuiltInType(typeName: QName): boolean {
  return typeName.namespaceUri === XSD_NAMESPACE;
}

export function validateBuiltInType(typeName: QName, value: string): string | null {
  if (typeName.namespaceUri !== XSD_NAMESPACE) {
    return `Unsupported non-XSD built-in type: ${typeName.localName}`;
  }

  switch (typeName.localName) {
    case 'string':
      return null;

    case 'integer':
      return /^[-+]?\d+$/.test(value)
        ? null
        : `Value '${value}' is not a valid xs:integer`;

    default:
      return `Unsupported XSD built-in type: xs:${typeName.localName}`;
  }
}

export function compileBuiltInType(name: QName): CompiledSimpleType | undefined {
  const key = qNameKey(name);

  switch (key) {
    case `{${XSD_NAMESPACE}}string`:
      return {
        kind: 'simpleType',
        internalId: 'builtin_string',
        validate: (_value: string) => [] as ValidationError[]
      };

    case `{${XSD_NAMESPACE}}integer`:
      return {
        kind: 'simpleType',
        internalId: 'builtin_integer',
        validate: (value: string) => {
          const errors: ValidationError[] = [];

          if (!/^[+-]?\d+$/.test(value.trim())) {
            errors.push(
              makeError('', 'invalid_value', `Value "${value}" is not a valid xs:integer`)
            );
          }

          return errors;
        }
      };

    default:
      return undefined;
  }
}
