// Run with Node 22.3+ using node --experimental-test-module-mocks --test scripts/avatar-sharing.test.mjs
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { createAvatar, standard } from "../web/avatar.js";

function card(shareStandard = true) {
  const canvas = { cloneNode() { return this; }, replaceWith() {} };
  return createAvatar(canvas, {}, { manual: true, shareStandard });
}

test("only the bundled model is shared, until its last card is gone", async t => {
  const release = mock.fn();
  const pkg = { release };
  const openAvatar = mock.fn(async () => pkg);
  const loadMeshAvatar = mock.fn(async () => ({ destroy() {} }));
  t.mock.module("../web/mesh.js", { namedExports: { openAvatar, loadMeshAvatar } });

  const cards = Array.from({ length: 5 }, () => card());
  assert.deepEqual(await Promise.all(cards.map(c => c.select())), Array(5).fill(true));
  assert.equal(openAvatar.mock.callCount(), 1);
  assert.equal(openAvatar.mock.calls[0].arguments[0], standard);
  assert.equal(loadMeshAvatar.mock.callCount(), 5);
  for (const call of loadMeshAvatar.mock.calls) assert.equal(call.arguments[1], pkg);

  const custom = { name: "miko.mavatar" };
  assert.ok(await cards[0].select(custom));
  assert.equal(loadMeshAvatar.mock.calls.at(-1).arguments[1], custom);
  const single = card(false);
  assert.ok(await single.select());
  assert.equal(loadMeshAvatar.mock.calls.at(-1).arguments[1], standard);
  single.destroy();
  cards.slice(0, 4).forEach(c => c.destroy());
  assert.equal(release.mock.callCount(), 0);
  cards[4].destroy();
  cards[4].destroy();
  assert.equal(release.mock.callCount(), 1);
  const next = card();
  assert.ok(await next.select());
  assert.equal(openAvatar.mock.callCount(), 2);
  next.destroy();
  assert.equal(release.mock.callCount(), 2);
});

test("failed loads can retry and do not pin the package", async t => {
  const release = mock.fn();
  const fail = async () => { throw Error("unavailable"); };
  const openAvatar = mock.fn(async () => ({ release }));
  openAvatar.mock.mockImplementationOnce(fail);
  const loadMeshAvatar = mock.fn(async () => ({ destroy() {} }));
  loadMeshAvatar.mock.mockImplementationOnce(fail);
  t.mock.module("../web/mesh.js", { namedExports: { openAvatar, loadMeshAvatar } });

  const a = card(), b = card();
  assert.deepEqual(await Promise.all([a.select(), b.select()]), [false, false]);
  assert.equal(openAvatar.mock.callCount(), 1);
  assert.equal(await a.select(), false);
  assert.equal(release.mock.callCount(), 1);
  assert.ok(await b.select());
  assert.equal(openAvatar.mock.callCount(), 3);
  b.destroy();
  assert.equal(release.mock.callCount(), 2);
});

test("a card closed during loading holds its assets until the renderer settles", async t => {
  const release = mock.fn(), destroy = mock.fn();
  const slow = Promise.withResolvers(), started = Promise.withResolvers();
  const openAvatar = async () => ({ release });
  let first = true;
  async function loadMeshAvatar() {
    if (first) { first = false; started.resolve(); return slow.promise; }
    return { destroy() {} };
  }
  t.mock.module("../web/mesh.js", { namedExports: { openAvatar, loadMeshAvatar } });
  const a = card(), b = card();
  const pending = a.select();
  await started.promise;
  assert.ok(await b.select());
  a.destroy();
  b.destroy();
  assert.equal(release.mock.callCount(), 0);
  slow.resolve({ destroy });
  assert.equal(await pending, false);
  assert.equal(destroy.mock.callCount(), 1);
  assert.equal(release.mock.callCount(), 1);
});
