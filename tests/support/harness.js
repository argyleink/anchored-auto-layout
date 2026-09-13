/*
 * Minimal WPT-inspired test harness for anchored-auto-layout.
 *
 * Each test page includes this script, calls `test(fn, name)` one or more
 * times, then `done()`. Results render live in the page (so a developer can
 * just open the file in a browser and read pass/fail + see the real demo),
 * and are also exposed on `window.__aalResults` so `tests/run-tests.mjs` can
 * read them headlessly for CI/regression runs.
 */
(function () {
  const results = [];

  function test(fn, name) {
    let status = "PASS";
    let message = "";
    try {
      fn();
    } catch (e) {
      status = "FAIL";
      message = e && e.message ? e.message : String(e);
    }
    results.push({ name, status, message });
  }

  // For a documented, currently-known browser limitation (see SPEC.md's
  // "Known Browser Limitations" section): keep the real assertion running as
  // a live probe, but don't let it turn every CI run permanently red for a
  // bug that isn't ours to fix. XFAIL (failed, as expected) is informational.
  // XPASS (unexpectedly started passing) is treated as a real signal worth
  // surfacing — it means a browser shipped a fix, and SPEC.md/the workaround
  // are probably stale.
  function test_known_issue(fn, name) {
    let status;
    let message;
    try {
      fn();
      status = "XPASS";
      message = "unexpectedly passing — a browser may have fixed this; revisit SPEC.md's Known Browser Limitations section";
    } catch (e) {
      status = "XFAIL";
      message = e && e.message ? e.message : String(e);
    }
    results.push({ name, status, message });
  }

  function assert_equals(actual, expected, description) {
    if (actual !== expected) {
      throw new Error(
        `${description || "assert_equals"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
      );
    }
  }

  function assert_approx_equals(actual, expected, epsilon, description) {
    if (Math.abs(actual - expected) > epsilon) {
      throw new Error(
        `${description || "assert_approx_equals"}: expected ${expected} ± ${epsilon}, got ${actual}`
      );
    }
  }

  function assert_true(value, description) {
    if (!value) throw new Error(description || "assert_true failed");
  }

  function assert_less_than_equal(actual, expected, description) {
    if (!(actual <= expected)) {
      throw new Error(`${description || "assert_less_than_equal"}: expected <= ${expected}, got ${actual}`);
    }
  }

  function render() {
    let el = document.getElementById("aal-results");
    if (!el) {
      el = document.createElement("div");
      el.id = "aal-results";
      document.body.appendChild(el);
    }
    const failed = results.filter((r) => r.status === "FAIL" || r.status === "XPASS").length;
    el.innerHTML = `
      <h2>${failed === 0 ? "✅ All passed" : `❌ ${failed} of ${results.length} failed`}</h2>
      <ul>
        ${results
          .map(
            (r) =>
              `<li class="result-${r.status.toLowerCase()}"><strong>${r.status}</strong> — ${r.name}${
                r.message ? ` <code>${escapeHtml(r.message)}</code>` : ""
              }</li>`
          )
          .join("")}
      </ul>
    `;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function done() {
    render();
    // XFAIL (a documented, already-known browser gap failing as expected)
    // doesn't count against the suite — only a real FAIL, or an XPASS
    // (a known gap unexpectedly starting to work, worth a look) do.
    const failed = results.filter((r) => r.status === "FAIL" || r.status === "XPASS").length;
    window.__aalResults = {
      done: true,
      pass: failed === 0,
      total: results.length,
      failed,
      results,
    };
    document.title = (failed === 0 ? "✅ " : "❌ ") + document.title;
  }

  window.test = test;
  window.test_known_issue = test_known_issue;
  window.assert_equals = assert_equals;
  window.assert_approx_equals = assert_approx_equals;
  window.assert_true = assert_true;
  window.assert_less_than_equal = assert_less_than_equal;
  window.done = done;
})();
