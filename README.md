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
skill run knowledge-retrieval --input '{"query":"auth","folder":"./docs"}'
skill run code-explainer --input '{"filePath":"./src/cli.ts"}'
```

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
