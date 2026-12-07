import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeOrderCode, orderCodeError } from "../src/lib/utils/order-code";
import { isJpeg } from "../src/lib/utils/photo";
import { monthFolder, startOfDayUtc } from "../src/lib/utils/dates";

test("normalise le code", () => {
  assert.equal(normalizeOrderCode("  wxfr-2440 -rtbs\n"), "WXFR-2440-RTBS");
});

test("valide le code", () => {
  assert.equal(orderCodeError("WXFR-2440-RTBS"), null);
  assert.equal(orderCodeError("101234567890"), null);
  assert.ok(orderCodeError(""));
  assert.ok(orderCodeError("123"), "code de retrait à 3 chiffres refusé");
  assert.ok(orderCodeError("A".repeat(65)));
  assert.ok(orderCodeError("ABC%(1)"));
});

test("reconnaît un JPEG", () => {
  assert.equal(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(isJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), false);
  assert.equal(isJpeg(new Uint8Array([])), false);
});

test("bornes de journée dans le fuseau", () => {
  assert.equal(startOfDayUtc("2026-07-10", 0, "Europe/Paris"), "2026-07-09T22:00:00.000Z");
  assert.equal(startOfDayUtc("2026-07-10", 1, "Europe/Paris"), "2026-07-10T22:00:00.000Z");
  assert.equal(startOfDayUtc("2026-01-10", 0, "UTC"), "2026-01-10T00:00:00.000Z");
  assert.equal(startOfDayUtc("n'importe", 0, "UTC"), null);
});

test("dossier mensuel", () => {
  assert.equal(monthFolder(new Date("2026-12-31T23:30:00Z"), "Europe/Paris"), "2027/01");
});
