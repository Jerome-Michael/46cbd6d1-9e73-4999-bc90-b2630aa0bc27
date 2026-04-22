# code-explainer

Reads a source code file and produces a structured EXPLANATION.md file
in the same directory. Useful for auto-documenting unfamiliar codebases.

## Usage

```bash
skill run code-explainer --input '{"filePath":"/path/to/myfile.ts"}'
```

## Inputs

- `filePath` (required): absolute path to source file
- `language` (optional): language hint for display purposes

## Outputs

- `explanationPath`: where the EXPLANATION.md was written
- `summary`: one-sentence description of the file

## Limitations

- Static analysis only — no AI/LLM calls
- Best results with TypeScript, JavaScript, Python
- Does not handle minified files well
