import * as fs from "fs";
import * as path from "path";

interface ExplainerInput {
  filePath: string;
  language?: string;
}

interface ExplainerOutput {
  explanationPath: string;
  summary: string;
}

function extractHeaderComment(source: string): string | null {
  const trimmed = source.trimStart();
  if (trimmed.startsWith("/**")) {
    const end = trimmed.indexOf("*/");
    if (end !== -1) {
      return trimmed.slice(0, end + 2).trim();
    }
  }
  if (trimmed.startsWith("/*")) {
    const end = trimmed.indexOf("*/");
    if (end !== -1) {
      return trimmed.slice(0, end + 2).trim();
    }
  }
  const lines = source.split(/\r?\n/);
  const collected: string[] = [];
  for (const line of lines) {
    const stripped = line.trim();
    if (stripped.startsWith("//") || stripped.startsWith("#")) {
      collected.push(stripped);
    } else if (stripped === "") {
      if (collected.length > 0) break;
    } else {
      break;
    }
  }
  if (collected.length > 0) return collected.join("\n");
  return null;
}

function extractImports(source: string): string[] {
  const imports: string[] = [];
  const lines = source.split(/\r?\n/);
  const importRegex = /^\s*import\b[^;]*/;
  const requireRegex = /\brequire\s*\(\s*['"][^'"]+['"]\s*\)/;
  const pyImportRegex = /^\s*(from\s+\S+\s+import\s+.+|import\s+\S+.*)$/;
  for (const line of lines) {
    if (importRegex.test(line) || requireRegex.test(line) || pyImportRegex.test(line)) {
      imports.push(line.trim());
    }
  }
  return imports;
}

function extractConstructs(source: string): {
  functions: string[];
  classes: string[];
  arrowFunctions: string[];
} {
  const functions: string[] = [];
  const classes: string[] = [];
  const arrowFunctions: string[] = [];

  const funcRegex = /(?:^|\s)function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  const classRegex = /(?:^|\s)class\s+([A-Za-z_$][\w$]*)\b/g;
  const arrowRegex =
    /(?:^|\s)(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::\s*[^=]+)?=\s*(?:async\s*)?\(?[^=)]*\)?\s*=>/g;
  const pyFuncRegex = /^\s*def\s+([A-Za-z_][\w]*)\s*\(/gm;
  const pyClassRegex = /^\s*class\s+([A-Za-z_][\w]*)\b/gm;

  let match: RegExpExecArray | null;
  while ((match = funcRegex.exec(source)) !== null) functions.push(match[1]);
  while ((match = classRegex.exec(source)) !== null) classes.push(match[1]);
  while ((match = arrowRegex.exec(source)) !== null) arrowFunctions.push(match[1]);
  while ((match = pyFuncRegex.exec(source)) !== null) functions.push(match[1]);
  while ((match = pyClassRegex.exec(source)) !== null) classes.push(match[1]);

  return {
    functions: Array.from(new Set(functions)),
    classes: Array.from(new Set(classes)),
    arrowFunctions: Array.from(new Set(arrowFunctions)),
  };
}

function extractExports(source: string): string[] {
  const exports: string[] = [];
  const lines = source.split(/\r?\n/);
  for (const line of lines) {
    if (/^\s*export\b/.test(line) || /\bmodule\.exports\b/.test(line)) {
      exports.push(line.trim());
    }
  }
  return exports;
}

export async function execute(input: ExplainerInput): Promise<ExplainerOutput> {
  if (!input || typeof input.filePath !== "string" || input.filePath.trim() === "") {
    throw new Error("filePath is required and must be a string");
  }

  const filePath = path.resolve(input.filePath);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new Error(`filePath does not exist or is not a file: ${filePath}`);
  }

  const source = fs.readFileSync(filePath, "utf8");
  const filename = path.basename(filePath);
  const language = input.language ?? path.extname(filename).replace(/^\./, "") ?? "unknown";

  const headerComment = extractHeaderComment(source);
  const imports = extractImports(source);
  const constructs = extractConstructs(source);
  const exports = extractExports(source);

  const totalConstructs =
    constructs.functions.length +
    constructs.classes.length +
    constructs.arrowFunctions.length;

  const summary =
    `${filename} is a ${language || "source"} file with ${constructs.functions.length} function(s), ` +
    `${constructs.classes.length} class(es), ${constructs.arrowFunctions.length} arrow function(s), ` +
    `${imports.length} import(s), and ${exports.length} export statement(s).`;

  const lines: string[] = [];
  lines.push(`# Explanation of ${filename}`);
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push(summary);
  if (totalConstructs === 0 && imports.length === 0 && exports.length === 0) {
    lines.push("");
    lines.push(
      "_No top-level constructs, imports, or exports were detected. The file may be data, plain text, or use a syntax this analyzer does not recognize._"
    );
  }
  lines.push("");
  lines.push("## Imports");
  lines.push("");
  if (imports.length === 0) {
    lines.push("_No imports detected._");
  } else {
    lines.push("```");
    for (const imp of imports) lines.push(imp);
    lines.push("```");
  }
  lines.push("");
  lines.push("## Key Constructs");
  lines.push("");
  lines.push(
    `- **Functions** (${constructs.functions.length}): ${
      constructs.functions.length ? constructs.functions.join(", ") : "_none_"
    }`
  );
  lines.push(
    `- **Classes** (${constructs.classes.length}): ${
      constructs.classes.length ? constructs.classes.join(", ") : "_none_"
    }`
  );
  lines.push(
    `- **Arrow Functions** (${constructs.arrowFunctions.length}): ${
      constructs.arrowFunctions.length
        ? constructs.arrowFunctions.join(", ")
        : "_none_"
    }`
  );
  lines.push("");
  lines.push("## Exports");
  lines.push("");
  if (exports.length === 0) {
    lines.push("_No exports detected._");
  } else {
    lines.push("```");
    for (const exp of exports) lines.push(exp);
    lines.push("```");
  }
  lines.push("");
  if (headerComment) {
    lines.push("## Header Comment");
    lines.push("");
    lines.push("```");
    lines.push(headerComment);
    lines.push("```");
    lines.push("");
  }

  const explanationPath = path.join(path.dirname(filePath), "EXPLANATION.md");
  fs.writeFileSync(explanationPath, lines.join("\n"), "utf8");

  return { explanationPath, summary };
}
