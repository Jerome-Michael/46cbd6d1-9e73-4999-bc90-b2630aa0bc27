#!/usr/bin/env node
import { Command } from "commander";
import * as fs from "fs";
import * as path from "path";
import { validateSkill } from "./core/validator";
import { validateInputs } from "./core/inputValidator";
import { loadSkill } from "./core/loader";
import { runSkill } from "./core/executor";
import {
  SKILLS_DIR,
  initRegistry,
  getRegistry,
  addToRegistry,
  findSkill,
} from "./core/registry";
import { RegistryEntry, SkillMetadata } from "./types";

const RISK_ORDER: Record<"low" | "medium" | "high", number> = {
  low: 0,
  medium: 1,
  high: 2,
};

const program = new Command();

program
  .name("skill")
  .description("Install and run folder-based agent skills locally")
  .version("1.0.0");

program
  .command("install <path>")
  .description("Install a skill from a local folder")
  .action(async (sourcePath: string) => {
    initRegistry();
    const absoluteSource = path.resolve(sourcePath);

    const validation = validateSkill(absoluteSource);
    if (!validation.valid) {
      console.error("✗ Skill validation failed:");
      for (const err of validation.errors) {
        console.error(`  - ${err}`);
      }
      process.exit(1);
    }

    const skill = await loadSkill(absoluteSource);
    const destination = path.join(SKILLS_DIR, skill.metadata.name);

    if (fs.existsSync(destination)) {
      fs.rmSync(destination, { recursive: true, force: true });
    }
    fs.cpSync(absoluteSource, destination, { recursive: true });

    const entry: RegistryEntry = {
      name: skill.metadata.name,
      version: skill.metadata.version,
      installedAt: new Date().toISOString(),
      skillPath: destination,
    };
    addToRegistry(entry);

    console.log(`✓ Installed skill: ${entry.name}@${entry.version}`);
  });

program
  .command("list")
  .description("List all installed skills")
  .action(() => {
    const entries = getRegistry();
    if (entries.length === 0) {
      console.log("No skills installed.");
      return;
    }

    const rows = entries.map((entry) => {
      let tags: string[] = [];
      try {
        const metaPath = path.join(entry.skillPath, "skill.json");
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(
            fs.readFileSync(metaPath, "utf8")
          ) as SkillMetadata;
          tags = Array.isArray(meta.tags) ? meta.tags : [];
        }
      } catch {
        tags = [];
      }
      return {
        Name: entry.name,
        Version: entry.version,
        InstalledAt: entry.installedAt,
        Tags: tags.join(", "),
      };
    });

    const headers = ["Name", "Version", "InstalledAt", "Tags"] as const;
    const widths = headers.map((h) =>
      Math.max(
        h.length,
        ...rows.map((r) => String(r[h as keyof typeof r]).length)
      )
    );

    const pad = (value: string, width: number) =>
      value + " ".repeat(Math.max(0, width - value.length));

    const headerLine = headers
      .map((h, i) => pad(h, widths[i]))
      .join("  ");
    const separator = widths.map((w) => "-".repeat(w)).join("  ");
    console.log(headerLine);
    console.log(separator);
    for (const row of rows) {
      console.log(
        headers.map((h, i) => pad(String(row[h]), widths[i])).join("  ")
      );
    }
  });

program
  .command("info <name>")
  .description("Show detailed information about an installed skill")
  .action(async (name: string) => {
    const entry = findSkill(name);
    if (!entry) {
      console.error(`✗ Skill not found in registry: ${name}`);
      process.exit(1);
    }

    const skill = await loadSkill(entry.skillPath);
    console.log("=== SKILL.md ===");
    console.log(skill.readmeContent.trim());
    console.log("\n=== Metadata ===");
    console.log(JSON.stringify(skill.metadata, null, 2));
  });

program
  .command("run <name>")
  .description("Run an installed skill")
  .option("--input <json>", "JSON-encoded input object", "{}")
  .option(
    "--allow-risk <level>",
    "Acknowledge skills with risk >= this level (low|medium|high)",
    "low"
  )
  .action(
    async (
      name: string,
      options: { input: string; allowRisk: string }
    ) => {
      const entry = findSkill(name);
      if (!entry) {
        console.error(`✗ Skill not found in registry: ${name}`);
        process.exit(1);
      }

      let input: Record<string, unknown>;
      try {
        input = JSON.parse(options.input);
        if (
          typeof input !== "object" ||
          input === null ||
          Array.isArray(input)
        ) {
          throw new Error("input must be a JSON object");
        }
      } catch (err) {
        console.error(
          `✗ Failed to parse --input as JSON: ${(err as Error).message}`
        );
        process.exit(1);
      }

      const skill = await loadSkill(entry.skillPath);

      const allowRisk = options.allowRisk as "low" | "medium" | "high";
      if (!(allowRisk in RISK_ORDER)) {
        console.error(
          `✗ --allow-risk must be one of: low, medium, high`
        );
        process.exit(1);
      }

      const skillRisk = skill.metadata.minRiskLevel;
      if (RISK_ORDER[skillRisk] > RISK_ORDER[allowRisk]) {
        console.error(
          `✗ Skill "${skill.metadata.name}" declares risk "${skillRisk}" but only "${allowRisk}" is permitted.`
        );
        console.error(
          `  Re-run with --allow-risk ${skillRisk} to acknowledge.`
        );
        process.exit(1);
      }

      const inputCheck = validateInputs(skill.metadata, input);
      if (!inputCheck.valid) {
        console.error("✗ Input validation failed:");
        for (const err of inputCheck.errors) {
          console.error(`  - ${err}`);
        }
        process.exit(1);
      }

      const result = await runSkill(skill, input);

      if (result.success) {
        console.log("✓ Skill completed successfully");
        console.log(`Duration: ${result.durationMs}ms`);
        console.log("Output:");
        console.log(JSON.stringify(result.output, null, 2));
      } else {
        console.error("✗ Skill failed");
        console.error(`Duration: ${result.durationMs}ms`);
        console.error(`Error: ${result.error}`);
        process.exit(1);
      }
    }
  );

program.parseAsync(process.argv).catch((err) => {
  console.error(err);
  process.exit(1);
});
