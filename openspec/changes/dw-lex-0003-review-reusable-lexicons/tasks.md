## 1. Read the published schemas

- [ ] 1.1 Read the descriptions of the tasks named in the design's inventory, and note what each of the 50 types needs; verify every name in the inventory has its needs noted and no planned type is missing
- [ ] 1.2 Search Lexicon Garden by meaning and by name for each type or family, including `task` and `message`; keep the queries and results outside the repository
- [ ] 1.3 Resolve every candidate and every referenced type with `resolveLexicon`, and record URI, CID and the full schema; verify each has a URI and CID or a noted failure

## 2. Write the review

- [ ] 2.1 Write `docs/reuse.md`: the verdict rule, the date, one row per planned Lexicon, the referenced types, the note on AI training preferences, and "For David to confirm" with a recommendation per entry (or "none")
- [ ] 2.2 Link `docs/reuse.md` from `README.md` where it says to reuse a published Lexicon first

## 3. Check

- [ ] 3.1 With a throwaway script outside the repository, verify that all 50 names have exactly one row, and that every cited URI and CID matches a saved `resolveLexicon` response (the task asks for no tests in the repository)
- [ ] 3.2 Run `bash scripts/validate.sh` and verify it passes
