# knowledge-retrieval

Searches a local folder of .md and .txt files for content relevant to a query.
Returns ranked excerpts — useful for giving an AI agent context from a local
knowledge base.

## Usage

```bash
skill run knowledge-retrieval --input '{"query":"how to authenticate","folder":"/path/to/docs","topK":3}'
```

## Inputs

- `query` (required): the search string
- `folder` (required): absolute path to the folder to search
- `topK` (optional, default 5): number of results to return

## Outputs

Array of `{ file, excerpt, score }` sorted by relevance score descending.

## Limitations

- Keyword-based scoring only (no embeddings)
- Does not follow symlinks
- Files larger than 1MB are skipped
