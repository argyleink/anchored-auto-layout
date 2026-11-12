# Publish readiness

Generated weekly by claudeclaw `aal-readiness.mjs` from the committed state of `main`. It only reports; every library change is Adam's call. Edits above the manual-notes marker are overwritten.

Checked 2026-11-12 at `f8c1eb5`: **10/11 required**, 6/7 recommended.

## Required to publish

- [x] package.json is publishable (no `"private": true`) <!-- not-private -->
- [x] license declared and a LICENSE file ships <!-- license -->
- [x] README.md at the repo root with install + usage <!-- readme -->
- [x] every main/style/exports target exists after build <!-- exports -->
- [x] every `files` entry exists <!-- files-field -->
- [ ] npm name `anchored-auto-layout` is free (or already yours), `1.0.0` unpublished — 1.0.0 is already published, bump the version <!-- npm-name -->
- [x] `npm run build` passes <!-- build -->
- [x] `npm test` passes — 18 files, 99 assertions, 0 failed, 3 known-issue xfail <!-- tests -->
- [x] `npm pack --dry-run` packs cleanly — 9 files, 22.3 kB packed / 86.6 kB unpacked <!-- pack -->
- [x] SPEC.md documents every attribute the CSS defines, and nothing it doesn't <!-- spec-attrs -->
- [x] html-data.json covers exactly the CSS attributes (no duplicates) <!-- html-data -->

## Recommended

- [x] SPEC.md and the CSS agree on the `--⚓️-*` custom properties <!-- spec-props -->
- [x] every attribute is exercised by a tests/*.html page <!-- test-coverage -->
- [x] a Browser support section names Chrome, Safari and Firefox status <!-- browser-support -->
- [x] `sideEffects` doesn't let bundlers drop the CSS <!-- side-effects -->
- [x] CHANGELOG.md exists for release notes <!-- changelog -->
- [ ] GitHub repo is public (homepage/bugs links resolve) — repo is private, so package.json's homepage/bugs URLs 404 for everyone else <!-- repo-public -->
- [x] site/ and examples/ demo every attribute against the current CSS <!-- demos -->

## Facts

- version 1.0.0, 37 attributes in the CSS
- tarball: 9 files, 22.3 kB packed / 86.6 kB unpacked
- library CSS last changed 2026-10-11; demos last changed 2026-11-09

<!-- manual notes: everything below this line is kept across runs -->

