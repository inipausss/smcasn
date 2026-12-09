'use strict';
const SECTIONS = {TWK:{nama:'Wawasan Kebangsaan',pg:65, n:30}, TIU:{nama:'Intelegensia Umum',pg:80, n:35}, TKP:{nama:'Karakteristik Pribadi',pg:166, n:45}};
const MENIT = 100;

// ans = indeks opsi asli (bukan posisi tampil). null = kosong.
const poin = (sec, ans) => ans == null ? 0 : sec === 'TKP' ? 5 - ans : ans === 0 ? 5 : 0;

function nilai(s) {
  const r = {total:0, maks:0, bidang:{}, sub:{}};
  s.soal.forEach(([sec, i], n) => {
    const p = poin(sec, s.ans[n]), sub = BANK[sec][i][0];
    const b = r.bidang[sec] ||= {skor:0, maks:0};
    const t = r.sub[sec + ' · ' + sub] ||= {skor:0, maks:0};
    for (const x of [b, t]) { x.skor += p; x.maks += 5; }
    r.total += p; r.maks += 5;
  });
  r.lulus = s.tryout ? Object.entries(SECTIONS).every(([k, v]) => r.bidang[k].skor >= v.pg) : null;
  return r;
}

function acak(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Soal yang paling jarang keluar di riwayat didahulukan; yang setara tetap acak.
// Gabung riwayat dua perangkat: satu sesi = satu waktu selesai; simpan 20 terbaru.
const gabung = (a, b) => [...new Map([...a, ...b].map(s => [s.akhir, s])).values()].sort((x, y) => y.akhir - x.akhir).slice(0, 20);

// TWK/TIU salah = bukan kunci; TKP dianggap kurang bila di bawah 4 poin. Kosong tidak dihitung salah.
const keliru = (sec, ans) => ans != null && poin(sec, ans) < (sec === 'TKP' ? 4 : 5);

// Soal yang jawaban terakhirnya masih keliru (riwayat urut terbaru dulu).
function daftarSalah(riwayat) {
  const terakhir = new Map();
  for (const s of riwayat) s.soal.forEach(([sec, i], n) => {
    const k = sec + ':' + i;
    if (s.ans[n] != null && !terakhir.has(k)) terakhir.set(k, keliru(sec, s.ans[n]) && [sec, i]);
  });
  return [...terakhir.values()].filter(Boolean);
}

function buatSesi({sec, sub, jumlah, waktu, daftar}, riwayat = []) {
  const pernah = {};
  for (const s of riwayat) for (const x of s.soal) pernah[x] = (pernah[x] || 0) + 1;
  const soal = daftar ? acak(daftar) : (sec ? [sec] : Object.keys(SECTIONS)).flatMap(k => {
    const idx = BANK[k].map((q, i) => i).filter(i => !sub || BANK[k][i][0] === sub);
    const n = sec ? jumlah || idx.length : SECTIONS[k].n;
    return acak(idx).sort((a, b) => (pernah[[k, a]] || 0) - (pernah[[k, b]] || 0)).slice(0, n).map(i => [k, i]);
  });
  return {
    judul: daftar ? 'Ulang soal salah' : sec ? `Latihan ${sub || sec}` : 'Tryout SKD', tryout: !sec && !daftar, soal,
    urut: soal.map(() => acak([0,1,2,3,4])), ans: soal.map(() => null), ragu: soal.map(() => false),
    cur: 0, mulai: Date.now(), batas: waktu ? Date.now() + MENIT * 60000 : null
  };
}

if (typeof document !== 'undefined') {
  const $ = s => document.querySelector(s);
  const app = $('#app'), dlg = $('#dlg');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let sesi = load('sesi', null), riwayat = load('riwayat', []);

  const tanya = (teks, ya) => {
    dlg.querySelector('p').textContent = teks;
    dlg.returnValue = '';
    dlg.onclose = () => dlg.returnValue === 'ok' && ya();
    dlg.showModal();
  };

  function mulai(opsi) {
    const jalan = () => { sesi = buatSesi(opsi, riwayat); save('sesi', sesi); location.hash = '#/ujian'; };
    sesi ? tanya('Sesi yang belum selesai akan dihapus. Mulai sesi baru?', jalan) : jalan();
  }

  function selesai() {
    if (!sesi) return;
    if (dlg.open) dlg.close();
    riwayat = [{...sesi, akhir: Date.now()}, ...riwayat].slice(0, 20); // ponytail: 20 sesi terakhir, naikkan bila perlu
    sesi = null; save('sesi', sesi); save('riwayat', riwayat);
    sinkron();
    location.replace('#/hasil/0');
  }

  const maskot = (senang = true) => `<svg class="maskot" viewBox="0 0 120 130" aria-hidden="true">
    <path d="M22 40 26 20l18 12M98 40 94 20 76 32" fill="#8fb6ff"/>
    <rect x="16" y="28" width="88" height="96" rx="42" fill="#8fb6ff"/><ellipse cx="60" cy="98" rx="28" ry="24" fill="#e8f0ff"/>
    <circle cx="42" cy="62" r="19" fill="#fff"/><circle cx="78" cy="62" r="19" fill="#fff"/>
    <circle cx="44" cy="${senang ? 62 : 67}" r="9" fill="#0e1630"/><circle cx="76" cy="${senang ? 62 : 67}" r="9" fill="#0e1630"/>
    <circle cx="47" cy="${senang ? 59 : 64}" r="3" fill="#fff"/><circle cx="79" cy="${senang ? 59 : 64}" r="3" fill="#fff"/>
    <path d="M53 76h14l-7 10z" fill="#ffb020"/><path d="M60 8 98 23 60 38 22 23z" fill="#0e1630"/><path d="M98 23v18" stroke="#ffb020" stroke-width="4" stroke-linecap="round"/></svg>`;
  const wajah = lulus => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${lulus === undefined ? 'var(--soft)' : lulus ? '#2fc46b' : '#ff8fc0'}"/>${lulus === undefined ? '' :
    `<circle cx="14" cy="17" r="3" fill="#0e1630"/><circle cx="26" cy="17" r="3" fill="#0e1630"/><path d="${lulus ? 'M13 25q7 7 14 0' : 'M14 29q6-6 12 0'}" fill="none" stroke="#0e1630" stroke-width="2.5" stroke-linecap="round"/>`}</svg>`;
  // Akun dan sinkron (Supabase). Kunci kosong di config.js = fitur mati.
  const CFG = typeof SUPABASE !== 'undefined' && SUPABASE.url && SUPABASE.key ? SUPABASE : null;
  let sb = null, akun = {email: null, pesan: ''};
  const pasang = async () => {
    if (!CFG || !navigator.onLine) return null;
    if (!sb) try { sb = (await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.112.4/+esm')).createClient(CFG.url, CFG.key); }
    catch { throw new Error('Tidak bisa terhubung, coba lagi saat online'); }
    return sb;
  };
  async function sinkron(pesan = 'Tersinkron') {
    try {
      const c = await pasang();
      if (!c) { if (adaSesi()) akun.pesan = 'Offline, akan sinkron nanti'; return; }
      const {data: {session}} = await c.auth.getSession();
      akun.email = session?.user.email ?? null;
      if (!session) return;
      const {data, error} = await c.from('skd_data').select('riwayat').maybeSingle();
      if (error) throw error;
      riwayat = gabung(riwayat, data?.riwayat || []); save('riwayat', riwayat);
      const {error: e2} = await c.from('skd_data').upsert({user_id: session.user.id, riwayat, diubah: new Date().toISOString()});
      if (e2) throw e2;
      akun.pesan = pesan + ' · ' + new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'});
    } catch (e) { if (adaSesi()) akun.pesan = 'Gagal sinkron: ' + (e.message || e); }
    if (!/^#\/ujian/.test(location.hash)) render();
  }
  const adaSesi = () => { try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch { return false; } };
  const gerbang = () => CFG && !adaSesi() && !load('lewati', false);
  let daftar = false;
  const layarMasuk = () => `<div class="masuk"><div class="hero">${maskot()}<div><h1 style="color:#fff">Simulasi SKD</h1><p>${daftar ? 'Buat akun supaya riwayatmu tersimpan dan sama di semua perangkat.' : 'Masuk agar riwayatmu tersimpan dan sama di semua perangkat.'}</p></div></div>
    <div class="card mt"><h3>${daftar ? 'Buat akun baru' : 'Masuk'}</h3><input id="em" class="inp" type="email" placeholder="Email" autocomplete="email" value="${esc(akun.em || '')}"><input id="pw" class="inp" type="password" placeholder="Kata sandi${daftar ? ' (min. 6 karakter)' : ''}" autocomplete="${daftar ? 'new-password' : 'current-password'}">
    ${daftar ? '<input id="pw2" class="inp" type="password" placeholder="Ulangi kata sandi" autocomplete="new-password">' : ''}
    ${tombol('masuk', daftar ? 'Daftar' : 'Masuk', 'cta', daftar ? 'data-baru="1"' : '')}${akun.pesan ? `<p class="${akun.info ? 'dim' : 'no'} small mt">${esc(akun.pesan)}</p>` : ''}</div>
    <div class="row mt" style="justify-content:center">${tombol('mode', daftar ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar', 'link')}</div>
    <div class="row" style="justify-content:center">${tombol('lewati', 'Lanjut tanpa akun', 'link')}</div></div>`;
  // Pesan galat Supabase dalam bahasa Indonesia.
  const pesanAuth = m => ({
    'Invalid login credentials': 'Email atau kata sandi salah.',
    'User already registered': 'Email ini sudah terdaftar. Silakan masuk.',
    'Email not confirmed': 'Email belum dikonfirmasi. Cek kotak masuk emailmu.'
  }[m] || (/rate limit/i.test(m) ? 'Terlalu banyak percobaan. Coba lagi beberapa saat.' : /password/i.test(m) ? 'Kata sandi minimal 6 karakter.' : /valid email|invalid.*email/i.test(m) ? 'Format email tidak valid.' : m));
  const kartuAkun = () => !CFG ? '' : akun.email
    ? `<div class="card mt row between"><div><b>${esc(akun.email)}</b><div class="dim small">${esc(akun.pesan || 'Tersambung')}</div></div><span class="row">${tombol('sinkron', 'Sinkron')}${tombol('keluar', 'Keluar', 'link')}</span></div>`
    : `<div class="card mt"><h3>Simpan ke akun</h3><p class="dim small">Masuk supaya riwayat sama di HP dan laptop.</p>
      <input id="em" class="inp" type="email" placeholder="Email" autocomplete="email"><input id="pw" class="inp" type="password" placeholder="Kata sandi (min. 6 karakter)" autocomplete="current-password">
      <div class="row mt">${tombol('masuk', 'Masuk', 'primary')}${tombol('masuk', 'Daftar', '', 'data-baru="1"')}</div>${akun.pesan ? `<p class="no small mt">${esc(akun.pesan)}</p>` : ''}</div>`;

  const tombol = (act, label, cls = '', extra = '') => `<button class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
  const opsiHuruf = n => 'ABCDE'[n];

  const SARING = {
    semua: ['Semua', () => true],
    salah: ['Salah', (s, c) => keliru(s.soal[c][0], s.ans[c])],
    ragu: ['Ragu-ragu', (s, c) => s.ragu[c]],
    kosong: ['Kosong', (s, c) => s.ans[c] == null]
  };
  let saring = 'semua';

  const views = {
    beranda() {
      const tryout = riwayat.filter(r => r.tryout), hasil = tryout.map(nilai), n = hasil[0];
      const jam = new Date().getHours(), salam = jam < 11 ? 'pagi' : jam < 15 ? 'siang' : jam < 18 ? 'sore' : 'malam';
      const tujuh = tryout.slice(0, 7).reverse();
      return `<div class="dua"><div><p class="dim">${new Date().toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long'})}</p><h1>Selamat ${salam}!</h1>
      <div class="hero"><div class="bubble">${sesi ? 'Sesimu belum selesai. Lanjut, yuk!' : n?.lulus ? 'Tryout terakhirmu lolos. Pertahankan!' : n ? 'Sedikit lagi. Kita coba lagi?' : 'Aku siap menemanimu belajar!'}</div>${maskot()}
        <div class="glass"><div>Skor terbaik<b>${hasil.length ? Math.max(...hasil.map(h => h.total)) : '–'}</b></div><div>Sesi selesai<b>${riwayat.length}</b></div></div></div>
      ${sesi ? `<a class="btn cta" href="#/ujian">Lanjutkan ${esc(sesi.judul)} · ${sesi.ans.filter(a => a != null).length}/${sesi.soal.length}</a>` : ''}
      ${tombol('tryout', `Mulai tryout · ${MENIT} menit`, 'cta', 'data-waktu="1"')}
      <div class="row" style="justify-content:center">${tombol('tryout', 'atau kerjakan tanpa batas waktu', 'link')}</div>
      ${daftarSalah(riwayat).length ? `<div class="card mt row between"><div><h3>${daftarSalah(riwayat).length} soal masih salah</h3><span class="dim small">Hilang dari daftar setelah dijawab benar</span></div>${tombol('ulang', 'Latih ulang', 'primary')}</div>` : ''}
      </div><div><h2>Latihan cepat 15 soal</h2>
      <div class="tiles">${Object.entries(SECTIONS).map(([k, v]) => `<button class="tile ${k}" data-act="latih" data-sec="${k}" data-n="15"><b>${k}</b><small>${v.nama}</small><span class="big">${n ? n.bidang[k].skor : v.pg}</span><small>${n ? 'terakhir · min. ' + v.pg : 'ambang batas'}</small></button>`).join('')}</div>
      <h2>7 tryout terakhir</h2>
      <div class="days">${[0,1,2,3,4,5,6].map(i => {
        const r = tujuh[i];
        if (!r) return `<span>${wajah()}<span class="dim">–</span></span>`;
        const h = nilai(r);
        return `<a href="#/hasil/${riwayat.indexOf(r)}" aria-label="Tryout ${i + 1}, ${h.total}, ${h.lulus ? 'lolos' : 'belum lolos'}">${wajah(h.lulus)}${h.total}</a>`;
      }).join('')}</div></div></div>`;
    },
    latihan() {
      return `<h1>Latihan</h1><p class="dim">Tanpa batas waktu. Pilih yang mau diasah.</p><div class="kolom">` +
        Object.entries(SECTIONS).map(([k, v]) => {
          const subs = [...new Set(BANK[k].map(q => q[0]))];
          return `<section><div class="banner ${k} mt"><h3>${k} · ${v.nama}</h3><div class="row mt">${tombol('latih', '15 soal', '', `data-sec="${k}" data-n="15"`)}${tombol('latih', `Semua ${BANK[k].length} soal`, '', `data-sec="${k}"`)}</div></div>
          <div class="list mt">${subs.map(s => `<div><span><b>${s}</b> <span class="dim small">· ${BANK[k].filter(q => q[0] === s).length} soal</span></span>${tombol('latih', 'Mulai', '', `data-sec="${k}" data-sub="${s}"`)}</div>`).join('')}</div></section>`;
        }).join('') + '</div>';
    },
    ujian() {
      if (!sesi) return `<h1>Tidak ada sesi aktif</h1><p><a href="#/beranda">Kembali ke beranda</a></p>`;
      const c = sesi.cur, [sec, i] = sesi.soal[c], [sub, q, opsi] = BANK[sec][i];
      const isi = sesi.ans.filter(a => a != null).length;
      return `<div class="row between"><a class="round" href="#/beranda" aria-label="Kembali, sesi tetap tersimpan">‹</a><div style="text-align:center"><b>${esc(sesi.judul)}</b><div class="dim small">Soal ${c + 1} dari ${sesi.soal.length}</div></div><div class="timer" id="timer" role="timer"></div></div>
      <div class="bar full mt" style="background:var(--soft)"><i style="width:${100 * isi / sesi.soal.length}%;background:var(--accent)"></i></div>
      <div class="exam"><div><div class="card"><p class="dim small">${sec} · ${sub}</p><p class="q">${esc(q)}</p>
        ${sesi.urut[c].map((o, n) => `<button class="opt" data-act="jawab" data-o="${o}" aria-pressed="${sesi.ans[c] === o}"><b>${opsiHuruf(n)}</b>${esc(opsi[o])}</button>`).join('')}</div>
        <div class="dock">${tombol('geser', 'Kembali', '', `data-d="-1" ${c ? '' : 'disabled'}`)}${tombol('ragu', 'Ragu-ragu', 'flag', `aria-pressed="${sesi.ragu[c]}"`)}${tombol('geser', 'Lanjut', 'primary', `data-d="1" ${c < sesi.soal.length - 1 ? '' : 'disabled'}`)}</div><p class="hint dim small">Keyboard: A–E untuk menjawab, ← → untuk pindah soal</p></div>
        <div class="card"><b class="small">${isi}/${sesi.soal.length} terjawab</b>
          <div class="grid">${sesi.soal.map((_, n) => `<button data-act="loncat" data-n="${n}" class="${sesi.ragu[n] ? 'flagged' : sesi.ans[n] != null ? 'done' : ''} ${n === c ? 'now' : ''}" aria-label="Soal ${n + 1}">${n + 1}</button>`).join('')}</div>
          ${tombol('akhiri', 'Selesaikan ujian', 'cta')}</div></div>`;
    },
    hasil(x) {
      const s = riwayat[x];
      if (!s) return views.riwayat();
      const n = nilai(s);
      return `<div class="dua hasil"><div><h1>${esc(s.judul)}</h1><p class="dim">${new Date(s.akhir).toLocaleString('id-ID')} · ${Math.round((s.akhir - s.mulai) / 60000)} menit</p>
      <div class="hero"><div><div class="big" style="font-size:48px">${n.total}</div><div>dari ${n.maks}</div>${n.lulus === null ? '' : `<b>${n.lulus ? 'Memenuhi ambang batas' : 'Belum memenuhi ambang batas'}</b>`}</div>${maskot(n.lulus ?? n.total >= n.maks / 2)}</div>
      <div class="tiles mt">${Object.entries(n.bidang).map(([k, b]) => `<div class="tile ${k}" style="cursor:default"><b>${k}</b><span class="big">${b.skor}</span><small>${s.tryout ? (b.skor >= SECTIONS[k].pg ? '✓ lolos' : '✗ kurang') + ' · min. ' + SECTIONS[k].pg : 'dari ' + b.maks}</small><span class="bar full"><i style="width:${100 * b.skor / b.maks}%"></i></span></div>`).join('')}</div>
      ${daftarSalah([s]).length ? tombol('ulang', `Latih ulang ${daftarSalah([s]).length} soal yang salah`, 'cta', `data-x="${x}"`) : ''}
      <h2>Penguasaan subtopik, terlemah di atas</h2><div class="list">${Object.entries(n.sub).sort((a, b) => a[1].skor / a[1].maks - b[1].skor / b[1].maks).map(([k, v]) => `<div><span>${k}</span><span class="row"><span class="bar"><i style="width:${100 * v.skor / v.maks}%"></i></span><b class="small">${Math.round(100 * v.skor / v.maks)}%</b></span></div>`).join('')}</div>
      </div><div><h2>Pembahasan</h2><div class="row chips">${Object.entries(SARING).map(([k, [label, cocok]]) => tombol('saring', `${label} ${s.soal.filter((_, c) => cocok(s, c)).length}`, saring === k ? 'primary' : '', `data-k="${k}" aria-pressed="${saring === k}"`)).join('')}</div>
      ${s.soal.some((_, c) => SARING[saring][1](s, c)) ? '' : '<div class="card mt dim">Tidak ada soal di kelompok ini.</div>'}${s.soal.map(([sec, i], c) => {
        if (!SARING[saring][1](s, c)) return '';
        const [sub, q, opsi, bahas] = BANK[sec][i];
        return `<div class="card mt"><div class="dim small">${c + 1}. ${sec} · ${sub}${s.ans[c] == null ? ' · <span class="no">tidak dijawab</span>' : ''}</div><p class="q">${esc(q)}</p>
        ${s.urut[c].map((o, m) => `<div class="opt ${s.ans[c] === o ? 'mine' : ''} ${o === 0 ? 'right' : ''}"><b>${opsiHuruf(m)}</b>${esc(opsi[o])}<em>${sec === 'TKP' ? poin(sec, o) + ' poin' : o === 0 ? 'Benar' : s.ans[c] === o ? '<span class="no">Salah</span>' : ''}</em></div>`).join('')}
        <p class="mt dim">${esc(bahas || 'TKP: pilihan terbaik aktif menyelesaikan masalah, sesuai aturan, dan melayani.')}</p></div>`;
      }).join('')}</div></div>`;
    },
    riwayat() {
      return `<h1>Riwayat</h1><p class="dim">20 sesi terakhir${CFG ? '.' : ', tersimpan di perangkat ini.'}</p>${kartuAkun()}` + (riwayat.length ? `<div class="list mt">${riwayat.map((s, x) => {
        const n = nilai(s);
        return `<a href="#/hasil/${x}"><span><b>${esc(s.judul)}</b><br><span class="dim small">${new Date(s.akhir).toLocaleString('id-ID')}</span></span><b class="${n.lulus === true ? 'ok' : n.lulus === false ? 'no' : ''}">${n.total}/${n.maks}</b></a>`;
      }).join('')}</div>` : `<div class="card mt">Belum ada sesi. <a href="#/beranda">Mulai tryout</a>.</div>`);
    },
    materi() {
      const tips = {
        'Manajemen waktu': '110 soal dalam 100 menit, rata-rata di bawah 1 menit per soal. Lewati soal yang macet, tandai ragu-ragu, kembali bila ada sisa waktu. Jawaban salah tidak mengurangi nilai, jadi jangan biarkan kosong.',
        'TWK': 'Benar 5 poin. Kuasai lini masa kemerdekaan, pasal-pasal pokok UUD 1945, pengamalan sila, dan kaidah ejaan.',
        'TIU': 'Benar 5 poin. Tulis urutan untuk soal analitis, cek selisih lalu rasio untuk deret, dan hafalkan pecahan-persen umum.',
        'TKP': 'Setiap opsi bernilai 1–5. Utamakan tindakan yang proaktif, sesuai aturan, mengutamakan pelayanan, dan melibatkan pihak yang tepat.'
      };
      return `<h1>Strategi</h1><div class="kolom dobel">${Object.entries(tips).map(([k, v]) => `<div class="card mt"><h3>${k}</h3><p class="dim">${v}</p></div>`).join('')}</div>`;
    }
  };

  const TAB = ['beranda', 'latihan', 'riwayat', 'materi', 'ujian', 'hasil'];
  const gerak = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

  function detik() {
    if (!sesi?.batas) { if ($('#timer')) $('#timer').textContent = 'Bebas waktu'; return; }
    const s = Math.max(0, Math.ceil((sesi.batas - Date.now()) / 1000));
    if (!s) return selesai();
    const t = $('#timer');
    if (t) { t.textContent = [s / 3600, s / 60 % 60, s % 60].map(v => String(v | 0).padStart(2, '0')).join(':'); t.classList.toggle('low', s < 300); }
  }

  function render(atas) {
    const [, nama = 'beranda', arg] = location.hash.split('/');
    const gulir = $('.grid')?.scrollTop;
    const kunci = gerbang();
    app.innerHTML = kunci ? layarMasuk() : (views[nama] || views.beranda)(+arg || 0);
    if (!atas && gulir) $('.grid').scrollTop = gulir;
    document.querySelectorAll('nav a').forEach(a => a.hash === '#/' + nama ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.body.className = kunci ? 'gerbang' : nama;
    const menu = $('nav'), i = TAB.indexOf(nama);
    menu.classList.toggle('kosong', i > 3);
    if (i >= 0 && i < 4) menu.style.setProperty('--i', i);
    if (atas) scrollTo(0, 0);
    detik();
  }

  const aksi = {
    tryout: d => mulai({waktu: !!d.waktu}),
    latih: d => mulai({sec: d.sec, sub: d.sub, jumlah: +d.n || 0}),
    sinkron: () => { akun.pesan = 'Menyinkronkan…'; render(); sinkron(); },
    lewati: () => { save('lewati', true); render(true); },
    keluar: async () => { await sb?.auth.signOut(); akun = {email: null, pesan: ''}; daftar = false; save('lewati', false); render(true); },
    mode: () => { akun.em = $('#em')?.value; daftar = !daftar; akun = {...akun, pesan: '', info: false}; render(); },
    masuk: async d => {
      try {
        const kirim = {email: $('#em').value.trim(), password: $('#pw').value};
        akun.em = kirim.email; // tetap terisi bila ada galat
        if (!kirim.email || !kirim.password) throw new Error('Isi email dan kata sandi.');
        if (d.baru) {
          if (kirim.password.length < 6) throw new Error('Kata sandi minimal 6 karakter.');
          if ($('#pw2') && $('#pw2').value !== kirim.password) throw new Error('Kata sandi tidak sama.');
        }
        const c = await pasang();
        if (!c) throw new Error('Perlu internet');
        if (d.baru && location.protocol.startsWith('http')) kirim.options = {emailRedirectTo: location.origin + location.pathname};
        const {data, error} = await (d.baru ? c.auth.signUp(kirim) : c.auth.signInWithPassword(kirim));
        if (error) throw error;
        if (!data.session) { akun.info = true; akun.pesan = 'Hampir selesai! Buka link konfirmasi yang dikirim ke emailmu, lalu masuk.'; return render(); }
        akun.info = false;
        sinkron(d.baru ? 'Akun dibuat' : 'Masuk berhasil');
      } catch (e) { akun.info = false; akun.pesan = pesanAuth(e.message); render(); }
    },
    ulang: d => mulai({daftar: daftarSalah(d.x ? [riwayat[+d.x]] : riwayat)}),
    saring: d => { saring = d.k; render(); },
    jawab: d => sesi.ans[sesi.cur] = +d.o,
    ragu: () => sesi.ragu[sesi.cur] = !sesi.ragu[sesi.cur],
    geser: d => sesi.cur = Math.min(sesi.soal.length - 1, Math.max(0, sesi.cur + +d.d)),
    loncat: d => sesi.cur = +d.n,
    akhiri: () => {
      const kosong = sesi.ans.filter(a => a == null).length;
      tanya(kosong ? `Masih ada ${kosong} soal kosong. Selesaikan sekarang?` : 'Selesaikan ujian sekarang?', selesai);
    }
  };
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    const dari = sesi?.cur;
    aksi[act](b.dataset);
    if (!['jawab', 'ragu', 'geser', 'loncat'].includes(act)) return;
    save('sesi', sesi); render();
    // ganti soal: kartu meluncur dari arah yang dituju
    if (sesi.cur !== dari && gerak()) $('.exam .card').animate([{opacity: 0, translate: `${sesi.cur > dari ? 48 : -48}px 0`}, {opacity: 1, translate: '0 0'}], {duration: 420, easing: 'cubic-bezier(.45,0,.2,1)'});
  });
  app.addEventListener('keydown', e => e.key === 'Enter' && e.target.matches('.inp') && app.querySelector('[data-act=masuk]')?.click());
  addEventListener('keydown', e => {
    if (location.hash !== '#/ujian' || !sesi || dlg.open || e.metaKey || e.ctrlKey || e.altKey) return;
    const o = 'abcde'.indexOf(e.key.toLowerCase());
    const sel = e.key.length === 1 && o >= 0 ? `.opt:nth-of-type(${o + 1})` : e.key === 'ArrowLeft' ? '[data-d="-1"]' : e.key === 'ArrowRight' ? '[data-d="1"]' : null;
    if (sel) app.querySelector(sel)?.click();
  });

  const gelap = matchMedia('(prefers-color-scheme: dark)');
  const MODE = ['Otomatis', 'Terang', 'Gelap'];
  let tema = load('tema', 0);
  const pakaiTema = () => {
    document.documentElement.dataset.theme = tema === 2 || (!tema && gelap.matches) ? 'dark' : 'light';
    $('#tema span').textContent = MODE[tema];
    $('#tema').title = $('#tema').ariaLabel = 'Tema: ' + MODE[tema];
    $('meta[name=theme-color]').content = document.documentElement.dataset.theme === 'dark' ? '#05070f' : '#cfe0ff';
  };
  $('#tema').onclick = () => { tema = (tema + 1) % 3; save('tema', tema); pakaiTema(); };
  gelap.addEventListener('change', pakaiTema);

  pakaiTema();
  // Bisa diinstal dan jalan offline bila dibuka lewat link (di APK sudah offline).
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

  // Pindah halaman: geser sesuai urutan tab. Browser lama langsung ganti.
  addEventListener('hashchange', () => {
    saring = 'semua';
    if (!document.startViewTransition || !gerak()) return render(true);
    const tujuan = location.hash.split('/')[1] || 'beranda';
    document.documentElement.dataset.arah = TAB.indexOf(tujuan) < TAB.indexOf(document.body.className) ? 'mundur' : 'maju';
    document.startViewTransition(() => render(true)).ready.catch(() => {}); // dilewati bila pindah lagi
  });
  setInterval(detik, 1000);
  if (CFG) sinkron('Tersinkron');
  render();
}
