# skill-runner

A CLI tool for installing and running folder-based agent skills locally.

## Setup

```bash
npm install
npm run build
npm link   # makes "skill" available globally
```

## Usage

```bash
skill install ./skills/knowledge-retrieval
skill install ./skills/code-explainer
skill list
skill info knowledge-retrieval
skill run knowledge-retrieval --input '{"query":"how to authenticate","folder":"./docs","topK":3}'
skill run code-explainer --input '{"filePath":"./src/cli.ts"}'
```

### Inputs are type-checked

`skill run` validates each input against the declared type in `skill.json`
(`string`, `number`, `boolean`, `array`, `object`) and reports every violation
before invoking the skill.

### Risk gating

Every skill declares a `minRiskLevel`. By default, only `low`-risk skills run
without acknowledgement. To run a `medium` or `high` risk skill, pass the flag
explicitly:

```bash
skill run some-risky-skill --allow-risk high --input '{...}'
```

### Tests

```bash
npm test
```

Runs the validator edge-case suite and an end-to-end install+run test using
Node's built-in test runner.

### Registry location

The registry lives in `~/.skill-runner/` by default. Override it (e.g. for
tests or sandboxes) via the `SKILL_RUNNER_HOME` environment variable.

## Skill Structure

Every skill is a folder containing:

- `SKILL.md` — human and agent readable description
- `skill.json` — machine-readable metadata
- `index.ts` — exports an `execute()` function

## Adding a New Skill

Create a new folder with the three files above. `skill.json` must declare the
skill `name`, `version`, `description`, `author`, `tags`, typed `inputs` and
`outputs`, allowed `tools`, and `minRiskLevel`. `index.ts` must export an
async `execute(input)` function that accepts the declared inputs and resolves
to the declared outputs. Install the skill with `skill install <path>` and it
will be copied into `~/.skill-runner/skills/` and registered so that
`skill run <name>` can invoke it from anywhere.