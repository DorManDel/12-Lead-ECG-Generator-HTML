const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = readFileSync(path.join(__dirname, "../js/site-analytics.js"), "utf8");
const publicToken = "1".repeat(32);

function loadedScripts({ token = publicToken, host = "dormandel.github.io",
  path = "/12-Lead-ECG-Generator-HTML/", query = "", view = "desktop",
  destination = view, embedded = false } = {}) {
  const scripts = [];
  const window = { ecgSiteServices: { webAnalyticsToken: token },
    ECGLayout: { resolvedView: () => destination } };
  window.top = embedded ? {} : window;
  const document = {
    documentElement: { dataset: { layout: view } },
    createElement: () => ({ dataset: {} }),
    head: { append: script => scripts.push(script) }
  };
  vm.runInNewContext(source, { window, document, URLSearchParams,
    location: { hostname: host, pathname: path, search: query } });
  return scripts;
}

test("only the selected live ECG layout with a configured token loads analytics", () => {
  assert.equal(loadedScripts().length, 1);
  assert.equal(loadedScripts({ path: "/12-Lead-ECG-Generator-HTML/mobile/", view: "mobile" }).length, 1);
  for (const overrides of [{ token: "" }, { host: "localhost" }, { path: "/other-site/" },
    { path: "/12-Lead-ECG-Generator-HTML/feedback/" }, { embedded: true },
    { query: "?view=preview" }, { destination: "mobile" }]) {
    assert.equal(loadedScripts(overrides).length, 0);
  }
  const [script] = loadedScripts();
  assert.equal(script.type, "module");
  assert.equal(script.src, "https://static.cloudflareinsights.com/beacon.min.js");
  assert.deepEqual(JSON.parse(script.dataset.cfBeacon), { token: publicToken, spa: false });
});
