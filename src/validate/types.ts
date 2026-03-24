export type ValidationError = {
  code: string;
  message: string;
  path: string;
};

export type ValidationResult = {
  valid: boolean;
  errors: ValidationError[];
};
