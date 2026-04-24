import { SkillMetadata } from "../types";

export interface InputValidationResult {
  valid: boolean;
  errors: string[];
}

const KNOWN_TYPES = new Set([
  "string",
  "number",
  "boolean",
  "array",
  "object",
]);

export function validateInputs(
  metadata: SkillMetadata,
  input: Record<string, unknown>
): InputValidationResult {
  const errors: string[] = [];
  const declared = metadata.inputs ?? {};

  for (const [key, spec] of Object.entries(declared)) {
    const present = Object.prototype.hasOwnProperty.call(input, key);
    const value = input[key];

    if (!present || value === undefined || value === null) {
      if (spec.required) {
        errors.push(`Missing required input: "${key}" (expected ${spec.type})`);
      }
      continue;
    }

    const declaredType = spec.type;
    if (!KNOWN_TYPES.has(declaredType)) {
      // Unknown declared type — we stay permissive rather than false-positive.
      continue;
    }

    if (!matchesType(value, declaredType)) {
      errors.push(
        `Input "${key}" must be of type ${declaredType}, got ${describeType(value)}`
      );
    }
  }

  return { valid: errors.length === 0, errors };
}

function matchesType(value: unknown, expected: string): boolean {
  switch (expected) {
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "array":
      return Array.isArray(value);
    case "object":
      return (
        typeof value === "object" && value !== null && !Array.isArray(value)
      );
    default:
      return true;
  }
}

function describeType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}
