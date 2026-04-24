import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  VALID_METADATA,
  VALID_README,
  makeSkillDir,
  makeTmpRoot,
  removeTmp,
} from "./helpers";

const CLI = path.resolve(__dirname, "..", "dist", "cli.js");

let tmpHome: string;
let skillDir: string;

function runCli(args: string[]) {
  return spawnSync("node", [CLI, ...args], {
    env: { ...process.env, SKILL_RUNNER_HOME: tmpHome },
    encoding: "utf8",
  });
}

before(() => {
  if (!fs.existsSync(CLI)) {
    throw new Error(
      `CLI not built at ${CLI}. Run \`npm run build\` before tests.`
    );
  }
  tmpHome = makeTmpRoot("skill-runner-e2e-home-");
  const skillRoot = makeTmpRoot("skill-runner-e2e-skill-");

  const indexTs = `export async function execute(input: { message: string }) {
    return { echoed: input.message, length: input.message.length };
  }
  `;

  skillDir = makeSkillDir(skillRoot, {
    skillJson: {
      ...VALID_METADATA,
      name: "echo-skill",
      inputs: {
        message: { type: "string", description: "string to echo", required: true },
      },
      outputs: {
        echoed: { type: "string", description: "echoed" },
        length: { type: "number", description: "length of message" },
      },
    },
    skillMd: VALID_README,
    indexTs,
  });
});

after(() => {
  removeTmp(tmpHome);
});

test("e2e: install, list, then run a skill and get its output back", () => {
  const install = runCli(["install", skillDir]);
  assert.equal(install.status, 0, install.stderr || install.stdout);
  assert.match(install.stdout, /Installed skill: echo-skill@1\.0\.0/);

  const list = runCli(["list"]);
  assert.equal(list.status, 0, list.stderr);
  assert.match(list.stdout, /echo-skill/);

  const run = runCli([
    "run",
    "echo-skill",
    "--input",
    JSON.stringify({ message: "hello world" }),
  ]);
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.match(run.stdout, /Skill completed successfully/);
  assert.match(run.stdout, /"echoed": "hello world"/);
  assert.match(run.stdout, /"length": 11/);
});

test("e2e: run rejects inputs that do not match the declared types", () => {
  const run = runCli([
    "run",
    "echo-skill",
    "--input",
    JSON.stringify({ message: 42 }),
  ]);
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Input validation failed/);
  assert.match(run.stderr, /must be of type string/);
});
