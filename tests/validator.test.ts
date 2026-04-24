import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { validateSkill } from "../src/core/validator";
import { validateInputs } from "../src/core/inputValidator";
import {
  VALID_METADATA,
  VALID_README,
  VALID_INDEX,
  makeSkillDir,
  makeValidSkillDir,
  makeTmpRoot,
  removeTmp,
} from "./helpers";

let root: string;

before(() => {
  root = makeTmpRoot("skill-runner-validator-");
});

after(() => {
  removeTmp(root);
});

test("validator accepts a well-formed skill", () => {
  const dir = makeValidSkillDir(root);
  const result = validateSkill(dir);
  assert.equal(result.valid, true, result.errors.join("; "));
  assert.deepEqual(result.errors, []);
});

test("validator rejects a folder missing skill.json", () => {
  const dir = makeSkillDir(root, {
    skillMd: VALID_README,
    indexTs: VALID_INDEX,
  });
  const result = validateSkill(dir);
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((e) => e.includes("skill.json is missing")),
    `expected missing-skill.json error, got: ${result.errors.join("; ")}`
  );
});

test("validator rejects malformed skill.json", () => {
  const dir = makeSkillDir(root, {
    skillJson: "{ not valid json",
    skillMd: VALID_README,
    indexTs: VALID_INDEX,
  });
  const result = validateSkill(dir);
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((e) => e.includes("not valid JSON")),
    `expected JSON parse error, got: ${result.errors.join("; ")}`
  );
});

test("validator rejects skill.json missing required field", () => {
  const { version: _omitted, ...incomplete } = VALID_METADATA;
  const dir = makeSkillDir(root, {
    skillJson: incomplete,
    skillMd: VALID_README,
    indexTs: VALID_INDEX,
  });
  const result = validateSkill(dir);
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((e) => e.includes("missing required field: version")),
    `expected version-missing error, got: ${result.errors.join("; ")}`
  );
});

test("validator rejects empty SKILL.md", () => {
  const dir = makeSkillDir(root, {
    skillJson: VALID_METADATA,
    skillMd: "   \n  ",
    indexTs: VALID_INDEX,
  });
  const result = validateSkill(dir);
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((e) => e.includes("SKILL.md is empty")),
    `expected empty SKILL.md error, got: ${result.errors.join("; ")}`
  );
});

test("validator rejects index.ts without an execute export", () => {
  const dir = makeSkillDir(root, {
    skillJson: VALID_METADATA,
    skillMd: VALID_README,
    indexTs: `export function somethingElse() {}\n`,
  });
  const result = validateSkill(dir);
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((e) =>
      e.includes("does not appear to export an execute()")
    ),
    `expected execute-missing error, got: ${result.errors.join("; ")}`
  );
});

test("validator rejects unknown tools entries", () => {
  const dir = makeSkillDir(root, {
    skillJson: { ...VALID_METADATA, tools: ["filesystem", "nuclear-launch"] },
    skillMd: VALID_README,
    indexTs: VALID_INDEX,
  });
  const result = validateSkill(dir);
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((e) => e.includes("unknown tool")),
    `expected unknown-tool error, got: ${result.errors.join("; ")}`
  );
});

test("input validator catches type mismatches and missing required fields", () => {
  const metadata = {
    ...VALID_METADATA,
    inputs: {
      query: { type: "string", description: "q", required: true },
      topK: { type: "number", description: "k", required: false },
    },
  };

  const missingRequired = validateInputs(metadata, {});
  assert.equal(missingRequired.valid, false);
  assert.ok(
    missingRequired.errors.some((e) =>
      e.includes('Missing required input: "query"')
    )
  );

  const wrongType = validateInputs(metadata, { query: 123 });
  assert.equal(wrongType.valid, false);
  assert.ok(
    wrongType.errors.some((e) => e.includes('must be of type string'))
  );

  const wrongOptionalType = validateInputs(metadata, {
    query: "hi",
    topK: "five",
  });
  assert.equal(wrongOptionalType.valid, false);
  assert.ok(
    wrongOptionalType.errors.some((e) => e.includes('must be of type number'))
  );

  const allGood = validateInputs(metadata, { query: "hi", topK: 3 });
  assert.equal(allGood.valid, true, allGood.errors.join("; "));
});
