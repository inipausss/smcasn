// node test.js
const assert = require('assert'), fs = require('fs'), vm = require('vm');
const src = ['web/soal.js', 'web/app.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n');
vm.runInNewContext(src + `
  assert.deepStrictEqual(Object.values(BANK).map(b => b.length), [60, 70, 90]);
  for (const [k, b] of Object.entries(BANK)) for (const q of b) {
    assert.strictEqual(new Set(q[2]).size, 5, q[1]);
    assert(k === 'TKP' || q[3], 'tanpa pembahasan: ' + q[1]);
  }
  const s = buatSesi({waktu: true});
  assert.strictEqual(s.soal.length, 110);
  assert.deepStrictEqual(['TWK', 'TIU', 'TKP'].map(k => s.soal.filter(x => x[0] === k).length), [30, 35, 45]);
  // tryout kedua tidak mengulang soal tryout pertama
  const kedua = buatSesi({}, [s]), lama = new Set(s.soal.map(String));
  assert.strictEqual(kedua.soal.filter(x => lama.has(String(x))).length, 0);
  assert.strictEqual(nilai(s).total, 0);
  assert.strictEqual(nilai(s).lulus, false);
  s.ans = s.ans.map(() => 0);
  assert.strictEqual(nilai(s).total, 550);
  assert.strictEqual(nilai(s).lulus, true);
  assert.deepStrictEqual([poin('TKP', 4), poin('TWK', 1), poin('TIU', null)], [1, 0, 0]);
  assert.strictEqual(buatSesi({sec: 'TIU', jumlah: 15}).soal.length, 15);
`, {assert});
console.log('ok');
