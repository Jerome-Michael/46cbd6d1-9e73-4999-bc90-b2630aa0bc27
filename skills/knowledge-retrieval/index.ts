import * as fs from "fs";
import * as path from "path";

interface RetrievalInput {
  query: string;
  folder: string;
  topK?: number;
}

interface RetrievalResult {
  file: string;
  excerpt: string;
  score: number;
}

const CHUNK_SIZE = 500;
const CHUNK_OVERLAP = 50;
const MAX_FILE_BYTES = 1_000_000;
const ALLOWED_EXTENSIONS = new Set([".md", ".txt"]);

function walkFiles(dir: string, baseDir: string, out: string[]): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, baseDir, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      try {
        const stat = fs.statSync(full);
        if (stat.size > MAX_FILE_BYTES) continue;
      } catch {
        continue;
      }
      out.push(full);
    }
  }
}

function chunkText(text: string): string[] {
  if (text.length <= CHUNK_SIZE) return [text];
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + CHUNK_SIZE, text.length);
    chunks.push(text.slice(start, end));
    if (end >= text.length) break;
    start = end - CHUNK_OVERLAP;
  }
  return chunks;
}

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0);
}

export async function execute(
  input: RetrievalInput
): Promise<{ results: RetrievalResult[] }> {
  if (!input || typeof input.query !== "string" || input.query.trim() === "") {
    throw new Error("query is required and must be a non-empty string");
  }
  if (!input || typeof input.folder !== "string" || input.folder.trim() === "") {
    throw new Error("folder is required and must be a string");
  }

  const folder = path.resolve(input.folder);
  if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) {
    throw new Error(`folder does not exist or is not a directory: ${folder}`);
  }

  const topK = typeof input.topK === "number" && input.topK > 0 ? input.topK : 5;
  const queryTokens = tokenize(input.query);
  if (queryTokens.length === 0) {
    return { results: [] };
  }
  const uniqueQueryTokens = Array.from(new Set(queryTokens));

  const files: string[] = [];
  walkFiles(folder, folder, files);

  const scored: RetrievalResult[] = [];

  for (const file of files) {
    let content: string;
    try {
      content = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const chunks = chunkText(content);
    for (const chunk of chunks) {
      const chunkTokens = new Set(tokenize(chunk));
      let matched = 0;
      for (const token of uniqueQueryTokens) {
        if (chunkTokens.has(token)) matched += 1;
      }
      const score = matched / uniqueQueryTokens.length;
      if (score <= 0) continue;
      scored.push({
        file: path.relative(folder, file),
        excerpt: chunk.slice(0, 200),
        score,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return { results: scored.slice(0, topK) };
}
