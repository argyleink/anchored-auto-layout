# Publish readiness

Generated weekly by claudeclaw `aal-readiness.mjs` from the committed state of `main`. It only reports; every library change is Adam's call. Edits above the manual-notes marker are overwritten.

Checked 2026-10-29 at `a9edd04`: **8/11 required**, 3/7 recommended.

## Required to publish

- [x] package.json is publishable (no `"private": true`) <!-- not-private -->
- [x] license declared and a LICENSE file ships <!-- license -->
- [x] README.md at the repo root with install + usage — README lacks an install command or a usage snippet <!-- readme -->
- [x] every main/style/exports target exists after build <!-- exports -->
- [x] every `files` entry exists <!-- files-field -->
- [ ] npm name `anchored-auto-layout` is free (or already yours), `1.0.0` unpublished — 1.0.0 is already published, bump the version <!-- npm-name -->
- [x] `npm run build` passes <!-- build -->
- [x] `npm test` passes — 17 files, 94 assertions, 0 failed, 3 known-issue xfail <!-- tests -->
- [x] `npm pack --dry-run` packs cleanly — 9 files, 21.0 kB packed / 82.6 kB unpacked <!-- pack -->
- [ ] SPEC.md documents every attribute the CSS defines, and nothing it doesn't — in CSS, not in SPEC: align-self, align-x, align-y, area, center-all, name, scope-name <!-- spec-attrs -->
- [ ] html-data.json covers exactly the CSS attributes (no duplicates) — duplicated: side <!-- html-data -->

## Recommended

- [x] SPEC.md and the CSS agree on the `--⚓️-*` custom properties <!-- spec-props -->
- [ ] every attribute is exercised by a tests/*.html page — untested: try-order <!-- test-coverage -->
- [ ] a Browser support section names Chrome, Safari and Firefox status — SPEC has Chromium-specific limitations but no support matrix for Safari/Firefox <!-- browser-support -->
- [x] `sideEffects` doesn't let bundlers drop the CSS <!-- side-effects -->
- [ ] CHANGELOG.md exists for release notes — no CHANGELOG.md <!-- changelog -->
- [ ] GitHub repo is public (homepage/bugs links resolve) — repo is private, so package.json's homepage/bugs URLs 404 for everyone else <!-- repo-public -->
- [x] site/ and examples/ demo every attribute against the current CSS <!-- demos -->

## Facts

- version 1.0.0, 37 attributes in the CSS
- tarball: 9 files, 21.0 kB packed / 82.6 kB unpacked
- library CSS last changed 2026-10-11; demos last changed 2026-10-20

<!-- manual notes: everything below this line is kept across runs -->

