// Skills are executed via: npx tsx <tempRunner>.ts which dynamically imports <skillPath>/index.ts
import { spawnSync } from "child_process";
import * as path from "path";
import * as fs from "fs";
import * as os from "os";
import * as crypto from "crypto";
import { Skill, SkillRunResult } from "../types";

const RESULT_MARKER = "__SKILL_RUNNER_RESULT__";

export async function runSkill(
  skill: Skill,
  input: Record<string, unknown>
): Promise<SkillRunResult> {
  const start = Date.now();
  const indexPath = path.join(skill.skillPath, "index.ts");

  if (!fs.existsSync(indexPath)) {
    return {
      success: false,
      output: null,
      error: `index.ts not found at ${indexPath}`,
      durationMs: Date.now() - start,
    };
  }

  const runnerDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "skill-runner-")
  );
  const runnerPath = path.join(
    runnerDir,
    `runner-${crypto.randomBytes(4).toString("hex")}.ts`
  );

  const indexImportPath = indexPath.replace(/\\/g, "/");
  const runnerSource = `import * as mod from ${JSON.stringify(indexImportPath)};

(async () => {
  try {
    if (typeof (mod as any).execute !== "function") {
      console.error("Skill does not export an execute() function");
      process.exit(2);
    }
    const input = JSON.parse(process.env.SKILL_INPUT || "{}");
    const result = await (mod as any).execute(input);
    process.stdout.write("\\n${RESULT_MARKER}" + JSON.stringify(result) + "${RESULT_MARKER}\\n");
    process.exit(0);
  } catch (err: any) {
    const message = err && err.stack ? err.stack : String(err);
    console.error(message);
    process.exit(1);
  }
})();
`;

  fs.writeFileSync(runnerPath, runnerSource, "utf8");

  try {
    const child = spawnSync("npx", ["--yes", "tsx", runnerPath], {
      env: {
        ...process.env,
        SKILL_INPUT: JSON.stringify(input),
      },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

    const durationMs = Date.now() - start;

    if (child.error) {
      return {
        success: false,
        output: null,
        error: `Failed to spawn tsx: ${child.error.message}`,
        durationMs,
      };
    }

    const stdout = child.stdout || "";
    const stderr = child.stderr || "";

    if (child.status !== 0) {
      return {
        success: false,
        output: null,
        error: stderr.trim() || `tsx exited with code ${child.status}`,
        durationMs,
      };
    }

    const markerRegex = new RegExp(
      `${RESULT_MARKER}([\\s\\S]*?)${RESULT_MARKER}`
    );
    const match = stdout.match(markerRegex);

    if (!match) {
      return {
        success: false,
        output: null,
        error: `Skill completed but did not produce a parseable result.\nstdout:\n${stdout}\nstderr:\n${stderr}`,
        durationMs,
      };
    }

    let output: unknown;
    try {
      output = JSON.parse(match[1]);
    } catch (err) {
      return {
        success: false,
        output: null,
        error: `Failed to parse skill result as JSON: ${(err as Error).message}`,
        durationMs,
      };
    }

    return {
      success: true,
      output,
      durationMs,
    };
  } finally {
    try {
      fs.rmSync(runnerDir, { recursive: true, force: true });
    } catch {
      // Best-effort cleanup; ignore failures.
    }
  }
}
