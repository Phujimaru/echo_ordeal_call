// ตารางเผ่าฝั่ง client (client/src/data/elements.js RACE_TABLE) ต้องตรงกับ server (characters/_race.js) — แท็บเผ่าในตารางปฏิกิริยาธาตุ (ผู้ใช้ 2026-12-07)
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { RACES, RACE_ELEMENTS } = require('../characters/_race');

test('RACE_TABLE ของ client ตรงกับ RACES + RACE_ELEMENTS ของ server', async () => {
  const { RACE_TABLE } = await import(pathToFileURL(path.join(__dirname, '..', 'client', 'src', 'data', 'elements.js')).href);
  const want = RACES.map((r) => ({ key: r.key, label: r.label, weak: RACE_ELEMENTS[r.key].weak, resist: RACE_ELEMENTS[r.key].resist }));
  assert.deepEqual(RACE_TABLE, want);
});
