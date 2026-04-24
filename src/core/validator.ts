import * as fs from "fs";
import * as path from "path";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const REQUIRED_METADATA_FIELDS = [
  "name",
  "version",
  "description",
  "author",
  "tags",
  "inputs",
  "outputs",
  "tools",
  "minRiskLevel",
] as const;

const ALLOWED_TOOLS = new Set(["filesystem", "shell", "http"]);

export function validateSkill(skillPath: string): ValidationResult {
  const errors: string[] = [];
  const absolutePath = path.resolve(skillPath);

  if (!fs.existsSync(absolutePath) || !fs.statSync(absolutePath).isDirectory()) {
    errors.push(`Skill path does not exist or is not a directory: ${absolutePath}`);
    return { valid: false, errors };
  }

  const metadataPath = path.join(absolutePath, "skill.json");
  const readmePath = path.join(absolutePath, "SKILL.md");
  const indexPath = path.join(absolutePath, "index.ts");

  if (!fs.existsSync(metadataPath)) {
    errors.push("skill.json is missing");
  } else {
    try {
      const raw = fs.readFileSync(metadataPath, "utf8");
      const metadata = JSON.parse(raw);
      for (const field of REQUIRED_METADATA_FIELDS) {
        if (!(field in metadata)) {
          errors.push(`skill.json is missing required field: ${field}`);
        }
      }
      if (metadata.minRiskLevel &&
        !["low", "medium", "high"].includes(metadata.minRiskLevel)) {
        errors.push(
          `skill.json minRiskLevel must be one of "low" | "medium" | "high"`
        );
      }
      if (metadata.tags && !Array.isArray(metadata.tags)) {
        errors.push("skill.json tags must be an array");
      }
      if (metadata.tools && !Array.isArray(metadata.tools)) {
        errors.push("skill.json tools must be an array");
      } else if (Array.isArray(metadata.tools)) {
        for (const tool of metadata.tools) {
          if (typeof tool !== "string" || !ALLOWED_TOOLS.has(tool)) {
            errors.push(
              `skill.json tools contains unknown tool "${tool}"; allowed: ${Array.from(
                ALLOWED_TOOLS
              ).join(", ")}`
            );
          }
        }
      }
    } catch (err) {
      errors.push(`skill.json is not valid JSON: ${(err as Error).message}`);
    }
  }

  if (!fs.existsSync(readmePath)) {
    errors.push("SKILL.md is missing");
  } else {
    const content = fs.readFileSync(readmePath, "utf8");
    if (content.trim().length === 0) {
      errors.push("SKILL.md is empty");
    }
  }

  if (!fs.existsSync(indexPath)) {
    errors.push("index.ts is missing");
  } else {
    const content = fs.readFileSync(indexPath, "utf8");
    if (!/export\s+(async\s+)?function\s+execute\b/.test(content) &&
        !/export\s+(const|let|var)\s+execute\b/.test(content) &&
        !/export\s*\{[^}]*\bexecute\b[^}]*\}/.test(content)) {
      errors.push(
        "index.ts does not appear to export an execute() function"
      );
    }
  }

  return { valid: errors.length === 0, errors };
}
