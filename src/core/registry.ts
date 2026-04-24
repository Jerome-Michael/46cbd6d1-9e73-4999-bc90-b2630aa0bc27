import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { RegistryEntry } from "../types";

export const REGISTRY_DIR =
  process.env.SKILL_RUNNER_HOME && process.env.SKILL_RUNNER_HOME.trim() !== ""
    ? path.resolve(process.env.SKILL_RUNNER_HOME)
    : path.join(os.homedir(), ".skill-runner");
export const SKILLS_DIR = path.join(REGISTRY_DIR, "skills");
export const REGISTRY_FILE = path.join(REGISTRY_DIR, "registry.json");

export function initRegistry(): void {
  if (!fs.existsSync(REGISTRY_DIR)) {
    fs.mkdirSync(REGISTRY_DIR, { recursive: true });
  }
  if (!fs.existsSync(SKILLS_DIR)) {
    fs.mkdirSync(SKILLS_DIR, { recursive: true });
  }
  if (!fs.existsSync(REGISTRY_FILE)) {
    fs.writeFileSync(REGISTRY_FILE, JSON.stringify([], null, 2), "utf8");
  }
}

export function getRegistry(): RegistryEntry[] {
  initRegistry();
  try {
    const raw = fs.readFileSync(REGISTRY_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as RegistryEntry[];
  } catch {
    return [];
  }
}

function writeRegistry(entries: RegistryEntry[]): void {
  initRegistry();
  fs.writeFileSync(REGISTRY_FILE, JSON.stringify(entries, null, 2), "utf8");
}

export function addToRegistry(entry: RegistryEntry): void {
  const entries = getRegistry().filter((e) => e.name !== entry.name);
  entries.push(entry);
  writeRegistry(entries);
}

export function removeFromRegistry(name: string): void {
  const entries = getRegistry().filter((e) => e.name !== name);
  writeRegistry(entries);
}

export function findSkill(name: string): RegistryEntry | undefined {
  return getRegistry().find((e) => e.name === name);
}
