export interface SkillMetadata {
  name: string;
  version: string;
  description: string;
  author: string;
  tags: string[];
  inputs: Record<string, { type: string; description: string; required: boolean }>;
  outputs: Record<string, { type: string; description: string }>;
  tools: string[];
  minRiskLevel: "low" | "medium" | "high";
}

export interface Skill {
  metadata: SkillMetadata;
  skillPath: string;
  readmeContent: string;
}

export interface SkillRunResult {
  success: boolean;
  output: unknown;
  error?: string;
  durationMs: number;
}

export interface RegistryEntry {
  name: string;
  version: string;
  installedAt: string;
  skillPath: string;
}
