import * as fs from "fs";
import * as path from "path";
import { Skill, SkillMetadata } from "../types";

export async function loadSkill(skillPath: string): Promise<Skill> {
  const absolutePath = path.resolve(skillPath);

  const metadataPath = path.join(absolutePath, "skill.json");
  const readmePath = path.join(absolutePath, "SKILL.md");

  if (!fs.existsSync(metadataPath)) {
    throw new Error(`skill.json not found at ${metadataPath}`);
  }
  if (!fs.existsSync(readmePath)) {
    throw new Error(`SKILL.md not found at ${readmePath}`);
  }

  const metadataRaw = fs.readFileSync(metadataPath, "utf8");
  let metadata: SkillMetadata;
  try {
    metadata = JSON.parse(metadataRaw) as SkillMetadata;
  } catch (err) {
    throw new Error(
      `Failed to parse skill.json as JSON: ${(err as Error).message}`
    );
  }

  const readmeContent = fs.readFileSync(readmePath, "utf8");

  return {
    metadata,
    skillPath: absolutePath,
    readmeContent,
  };
}
