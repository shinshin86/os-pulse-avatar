// Run from the project root with Go, Playwright and Chrome installed.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { chromium } = require("playwright");

const url = "https://viewer.invalid/";
let browser, html;

before(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pulse-viewer-"));
  const file = path.join(dir, "viewer.html");
  try {
    execFileSync("go", ["run", ".", "-export-html", file]);
    html = fs.readFileSync(file);
  } finally {
    fs.rmSync(file, { force: true });
    fs.rmdirSync(dir);
  }
  browser = await chromium.launch({ channel: "chrome" });
});
after(() => browser?.close());

async function open(t, policy = "", width = 520) {
  const page = await browser.newPage({ viewport: { width, height: 680 } });
  page.setDefaultTimeout(10000);
  const unexpected = [];
  t.after(async () => {
    await page.close();
    assert.deepEqual(unexpected, []);
  });
  page.on("pageerror", e => unexpected.push(e.name));
  // Intercept the document locally. No server, account or external assets.
  await page.route("**/*", route => {
    if (route.request().url() !== url) {
      unexpected.push(route.request().resourceType());
      return route.abort();
    }
    return route.fulfill({
      contentType: "text/html; charset=utf-8",
      headers: { "Content-Security-Policy": "sandbox allow-scripts" + policy },
      body: html,
    });
  });
  return page;
}

async function capture(page, name) {
  if (process.env.SCREENSHOT_DIR)
    await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, name + ".png") });
}

// Observe the public APIs rather than grepping the bundle. The runtime also
// supports loading a remote URL, which is not used by this viewer.
async function observe(page, fallback = false) {
  await page.addInitScript(fallback => {
    if (fallback) window.createImageBitmap = undefined;
    window.calls = [];
    for (const [obj, name] of [[window, "fetch"], [URL, "createObjectURL"]]) {
      const original = obj[name];
      obj[name] = function (...args) {
        window.calls.push(name);
        return original.apply(this, args);
      };
    }
    document.addEventListener("securitypolicyviolation", e => window.calls.push(e.effectiveDirective));
  }, fallback);
}

async function checkFrame(page) {
  await page.waitForFunction(() => {
    const probe = document.createElement("canvas").getContext("2d");
    probe.drawImage(document.querySelector("canvas"), 0, 0, 32, 32);
    return probe.getImageData(0, 0, 32, 32).data.filter((v, i) => i % 4 === 3 && v > 0).length > 100;
  });
  assert.equal(await page.locator("figcaption").isVisible(), false);
  assert.equal(await page.textContent("#diagnostic"), "");
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(await page.evaluate(() => window.calls), []);
}

const strict = "; connect-src 'none'; img-src 'none'";
const sample = { version: 1, timeMs: 1234567890000, source: "host", cpu: .42,
  memory: .5, bytesPerSec: 0, traffic: 0, busy: .2, fatigue: .1 };

test("Miko animates with connections and image URLs blocked", async t => {
  const page = await open(t, strict);
  await observe(page);
  await page.goto(url);
  await checkFrame(page);
  await capture(page, "strict");
  // Sample only the transparent canvas. Changing labels and progress bars
  // outside the avatar cannot make this assertion pass.
  await page.waitForFunction(() => {
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.drawImage(document.querySelector("canvas"), 0, 0, 96, 72);
    const pixels = ctx.getImageData(0, 0, 96, 72).data;
    window.firstFrame ??= pixels;
    return pixels.some((v, i) => Math.abs(v - window.firstFrame[i]) > 32);
  }, null, { polling: 150 });
  await page.waitForFunction(() => document.querySelector("section b").textContent === "87%");
  await capture(page, "busy");
  await checkFrame(page);
});

test("offline demo and recorded measurements survive mode changes", async t => {
  const page = await open(t, strict, 320);
  await observe(page);
  await page.goto(url);
  await checkFrame(page);
  const upload = obj => page.setInputFiles("#file", {
    name: "sample.jsonl", mimeType: "text/plain", buffer: Buffer.from(JSON.stringify(obj)),
  });
  await upload({});
  await page.locator("#error").waitFor();
  await upload(sample);
  await page.getByText("記録", { exact: true }).waitFor();
  assert.equal(await page.locator("section b").first().textContent(), "42%");
  assert.equal(await page.textContent("#error"), "");
  await capture(page, "record");
  await page.click("#demo");
  assert.equal(await page.textContent("#mode"), "デモ");
  await checkFrame(page);
});

test("the host bridge can update readings without fetching assets", async t => {
  const page = await open(t, strict);
  await observe(page);
  await page.addInitScript(f => {
    let updates = 0;
    window.readPulse = () => {
      updates++;
      return { ...f, timeMs: f.timeMs + updates, cpu: updates === 1 ? .42 : .44 };
    };
  }, sample);
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector("section b").textContent === "44%");
  assert.equal(await page.textContent("#mode"), "実測");
  await checkFrame(page);
});

test("PNG fallback works when only data images are allowed", async t => {
  const page = await open(t, "; connect-src 'none'; img-src data:");
  await observe(page, true);
  await page.goto(url);
  await checkFrame(page);
  await capture(page, "fallback");
});

test("a blocked data image fallback still reports the policy and shows metrics", async t => {
  const page = await open(t, strict);
  await page.addInitScript(() => { window.createImageBitmap = undefined; });
  await page.goto(url);
  await page.locator("figcaption").waitFor();
  await page.getByText("CSP · img-src · data:", { exact: true }).waitFor();
  assert.match(await page.locator("section b").first().textContent(), /%/);
  await capture(page, "blocked-fallback");
});

test("a WebGL failure is distinct from a policy violation", async t => {
  const page = await open(t);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name === "webgl2" ? null : get.call(this, name, ...args);
    };
  });
  await page.goto(url);
  await page.locator("figcaption").waitFor();
  assert.match(await page.textContent("#reason"), /WebGL 2/);
  assert.equal(await page.textContent("#diagnostic"), "");
  await capture(page, "webgl");
});
