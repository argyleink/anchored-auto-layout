# Publish readiness

Generated weekly by claudeclaw `aal-readiness.mjs` from the committed state of `main`. It only reports; every library change is Adam's call. Edits above the manual-notes marker are overwritten.

Checked 2026-10-04 at `57f4c2d`: **5/11 required**, 2/7 recommended.

## Required to publish

- [ ] package.json is publishable (no `"private": true`) — `private: true` blocks `npm publish` <!-- not-private -->
- [ ] license declared and a LICENSE file ships — `license: MIT` but no LICENSE file in the repo <!-- license -->
- [ ] README.md at the repo root with install + usage — no README.md (npm shows it as the package page) <!-- readme -->
- [x] every main/style/exports target exists after build <!-- exports -->
- [x] every `files` entry exists <!-- files-field -->
- [x] npm name `anchored-auto-layout` is free (or already yours), `1.0.0` unpublished — unclaimed on npm <!-- npm-name -->
- [x] `npm run build` passes <!-- build -->
- [x] `npm test` passes — 17 files, 91 assertions, 0 failed, 3 known-issue xfail <!-- tests -->
- [ ] `npm pack --dry-run` packs cleanly — 9 files, 20.9 kB packed / 99.3 kB unpacked; tarball lacks README.md + LICENSE <!-- pack -->
- [ ] SPEC.md documents every attribute the CSS defines, and nothing it doesn't — in CSS, not in SPEC: align-self, align-x, align-y, area, center-all, name, scope-name <!-- spec-attrs -->
- [ ] html-data.json covers exactly the CSS attributes (no duplicates) — duplicated: side <!-- html-data -->

## Recommended

- [x] SPEC.md and the CSS agree on the `--⚓️-*` custom properties <!-- spec-props -->
- [ ] every attribute is exercised by a tests/*.html page — untested: try-order <!-- test-coverage -->
- [ ] a Browser support section names Chrome, Safari and Firefox status — SPEC has Chromium-specific limitations but no support matrix for Safari/Firefox <!-- browser-support -->
- [x] `sideEffects` doesn't let bundlers drop the CSS <!-- side-effects -->
- [ ] CHANGELOG.md exists for release notes — no CHANGELOG.md <!-- changelog -->
- [ ] GitHub repo is public (homepage/bugs links resolve) — repo is private, so package.json's homepage/bugs URLs 404 for everyone else <!-- repo-public -->
- [ ] site/ and examples/ demo every attribute against the current CSS — site/public/anchored-auto-layout.css differs from the library source <!-- demos -->

## Facts

- version 1.0.0, 37 attributes in the CSS
- tarball: 9 files, 20.9 kB packed / 99.3 kB unpacked
- library CSS last changed 2026-09-24; demos last changed 2026-10-01

<!-- manual notes: everything below this line is kept across runs -->

