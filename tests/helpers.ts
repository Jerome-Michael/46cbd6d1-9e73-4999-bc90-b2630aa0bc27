import * as fs from "fs";
import * as os from "os";
import * as path from "path";

export interface SkillFiles {
  skillJson?: string | object;
  skillMd?: string;
  indexTs?: string;
}

export const VALID_METADATA = {
  name: "sample-skill",
  version: "1.0.0",
  description: "A valid sample skill used by tests.",
  author: "tests",
  tags: ["test"],
  inputs: {
    message: { type: "string", description: "echoed", required: true },
  },
  outputs: {
    echoed: { type: "string", description: "the echoed message" },
  },
  tools: ["filesystem"],
  minRiskLevel: "low" as const,
};

export const VALID_README = "# sample-skill\n\nA sample skill for tests.\n";

export const VALID_INDEX = `export async function execute(input: { message: string }) {
  return { echoed: input.message };
}
`;

export function makeSkillDir(parent: string, files: SkillFiles = {}): string {
  const dir = fs.mkdtempSync(path.join(parent, "skill-"));
  if (files.skillJson !== undefined) {
    const body =
      typeof files.skillJson === "string"
        ? files.skillJson
        : JSON.stringify(files.skillJson, null, 2);
    fs.writeFileSync(path.join(dir, "skill.json"), body, "utf8");
  }
  if (files.skillMd !== undefined) {
    fs.writeFileSync(path.join(dir, "SKILL.md"), files.skillMd, "utf8");
  }
  if (files.indexTs !== undefined) {
    fs.writeFileSync(path.join(dir, "index.ts"), files.indexTs, "utf8");
  }
  return dir;
}

export function makeValidSkillDir(parent: string): string {
  return makeSkillDir(parent, {
    skillJson: VALID_METADATA,
    skillMd: VALID_README,
    indexTs: VALID_INDEX,
  });
}

export function makeTmpRoot(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function removeTmp(dir: string): void {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // Best effort cleanup; never fail a test over this.
  }
}
