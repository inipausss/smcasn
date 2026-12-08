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
function buatSesi({sec, sub, jumlah, waktu}, riwayat = []) {
  const pernah = {};
  for (const s of riwayat) for (const x of s.soal) pernah[x] = (pernah[x] || 0) + 1;
  const soal = (sec ? [sec] : Object.keys(SECTIONS)).flatMap(k => {
    const idx = BANK[k].map((q, i) => i).filter(i => !sub || BANK[k][i][0] === sub);
    const n = sec ? jumlah || idx.length : SECTIONS[k].n;
    return acak(idx).sort((a, b) => (pernah[[k, a]] || 0) - (pernah[[k, b]] || 0)).slice(0, n).map(i => [k, i]);
  });
  return {
    judul: sec ? `Latihan ${sub || sec}` : 'Tryout SKD', tryout: !sec, soal,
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
    location.replace('#/hasil/0');
  }

  const tombol = (act, label, cls = '', extra = '') => `<button class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
  const opsiHuruf = n => 'ABCDE'[n];

  const views = {
    beranda() {
      const last = riwayat.find(r => r.tryout), n = last && nilai(last);
      return `<h1>Selamat belajar</h1><p class="dim">Simulasi CAT Seleksi Kompetensi Dasar.</p>
      ${sesi ? `<div class="card mt row between"><div><h3>${esc(sesi.judul)} belum selesai</h3><span class="dim small">${sesi.ans.filter(a => a != null).length} dari ${sesi.soal.length} terjawab</span></div><a class="btn primary" href="#/ujian" style="text-decoration:none">Lanjutkan</a></div>` : ''}
      <div class="card mt"><h3>Tryout SKD lengkap</h3><p class="dim">110 soal: 30 TWK, 35 TIU, 45 TKP.</p>
        <div class="row mt">${tombol('tryout', `Mulai · ${MENIT} menit`, 'primary', 'data-waktu="1"')}${tombol('tryout', 'Tanpa batas waktu')}</div></div>
      <h2>Ambang batas formasi umum</h2>
      <div class="cards">${Object.entries(SECTIONS).map(([k, v]) => `<div class="card"><div class="dim small">${k} · ${v.nama}</div><div class="big">${v.pg}</div>${n ? `<div class="small ${n.bidang[k].skor >= v.pg ? 'ok' : 'no'}">Terakhir: ${n.bidang[k].skor}</div>` : ''}</div>`).join('')}</div>`;
    },
    latihan() {
      return `<h1>Latihan</h1><p class="dim">Tanpa batas waktu, fokus per bidang atau subtopik.</p>` +
        Object.entries(SECTIONS).map(([k, v]) => {
          const subs = [...new Set(BANK[k].map(q => q[0]))];
          return `<h2>${k} · ${v.nama}</h2><div class="list">
          <div><b>Semua ${k}</b><span class="row">${tombol('latih', '15 soal', '', `data-sec="${k}" data-n="15"`)}${tombol('latih', `${BANK[k].length} soal`, 'primary', `data-sec="${k}"`)}</span></div>
          ${subs.map(s => `<div><span>${s} <span class="dim small">· ${BANK[k].filter(q => q[0] === s).length}</span></span>${tombol('latih', 'Mulai', '', `data-sec="${k}" data-sub="${s}"`)}</div>`).join('')}</div>`;
        }).join('');
    },
    ujian() {
      if (!sesi) return `<h1>Tidak ada sesi aktif</h1><p><a href="#/beranda">Kembali ke beranda</a></p>`;
      const c = sesi.cur, [sec, i] = sesi.soal[c], [sub, q, opsi] = BANK[sec][i];
      return `<div class="row between"><div><b>${esc(sesi.judul)}</b><div class="dim small">Soal ${c + 1} dari ${sesi.soal.length} · ${sec} · ${sub}</div></div><div class="timer" id="timer" role="timer"></div></div>
      <div class="exam"><div class="card"><p class="q">${esc(q)}</p>
        ${sesi.urut[c].map((o, n) => `<button class="opt" data-act="jawab" data-o="${o}" aria-pressed="${sesi.ans[c] === o}"><b>${opsiHuruf(n)}</b>${esc(opsi[o])}</button>`).join('')}
        <div class="row between mt">${tombol('geser', 'Sebelumnya', '', `data-d="-1" ${c ? '' : 'disabled'}`)}${tombol('ragu', 'Ragu-ragu', 'flag', `aria-pressed="${sesi.ragu[c]}"`)}${tombol('geser', 'Berikutnya', 'primary', `data-d="1" ${c < sesi.soal.length - 1 ? '' : 'disabled'}`)}</div></div>
        <div class="card"><b class="small">${sesi.ans.filter(a => a != null).length}/${sesi.soal.length} terjawab</b>
          <div class="grid">${sesi.soal.map((_, n) => `<button data-act="loncat" data-n="${n}" class="${sesi.ragu[n] ? 'flagged' : sesi.ans[n] != null ? 'done' : ''} ${n === c ? 'now' : ''}" aria-label="Soal ${n + 1}">${n + 1}</button>`).join('')}</div>
          <div class="mt">${tombol('akhiri', 'Selesaikan ujian')}</div></div></div>`;
    },
    hasil(x) {
      const s = riwayat[x];
      if (!s) return views.riwayat();
      const n = nilai(s);
      return `<h1>${esc(s.judul)}</h1><p class="dim">${new Date(s.akhir).toLocaleString('id-ID')} · ${Math.round((s.akhir - s.mulai) / 60000)} menit</p>
      <div class="card mt"><div class="big">${n.total} <span class="dim small">dari ${n.maks}</span></div>
        ${n.lulus === null ? '' : `<b class="${n.lulus ? 'ok' : 'no'}">${n.lulus ? 'Memenuhi ambang batas' : 'Belum memenuhi ambang batas'}</b>`}</div>
      <div class="cards mt">${Object.entries(n.bidang).map(([k, b]) => `<div class="card"><div class="dim small">${k}</div><div class="big ${s.tryout ? b.skor >= SECTIONS[k].pg ? 'ok' : 'no' : ''}">${b.skor}</div><div class="dim small">${s.tryout ? 'minimal ' + SECTIONS[k].pg : 'dari ' + b.maks}</div></div>`).join('')}</div>
      <h2>Penguasaan subtopik, terlemah di atas</h2><div class="list">${Object.entries(n.sub).sort((a, b) => a[1].skor / a[1].maks - b[1].skor / b[1].maks).map(([k, v]) => `<div><span>${k}</span><span class="row"><span class="bar"><i style="width:${100 * v.skor / v.maks}%"></i></span><b class="small">${Math.round(100 * v.skor / v.maks)}%</b></span></div>`).join('')}</div>
      <h2>Pembahasan</h2>${s.soal.map(([sec, i], c) => {
        const [sub, q, opsi, bahas] = BANK[sec][i];
        return `<div class="card mt"><div class="dim small">${c + 1}. ${sec} · ${sub}${s.ans[c] == null ? ' · <span class="no">tidak dijawab</span>' : ''}</div><p class="q">${esc(q)}</p>
        ${s.urut[c].map((o, m) => `<div class="opt ${s.ans[c] === o ? 'mine' : ''} ${o === 0 ? 'right' : ''}"><b>${opsiHuruf(m)}</b>${esc(opsi[o])}<em>${sec === 'TKP' ? poin(sec, o) + ' poin' : o === 0 ? 'Benar' : s.ans[c] === o ? '<span class="no">Salah</span>' : ''}</em></div>`).join('')}
        <p class="mt dim">${esc(bahas || 'TKP: pilihan terbaik aktif menyelesaikan masalah, sesuai aturan, dan melayani.')}</p></div>`;
      }).join('')}`;
    },
    riwayat() {
      return `<h1>Riwayat</h1><p class="dim">20 sesi terakhir, tersimpan di perangkat ini.</p>` + (riwayat.length ? `<div class="list mt">${riwayat.map((s, x) => {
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
      return `<h1>Strategi</h1>` + Object.entries(tips).map(([k, v]) => `<div class="card mt"><h3>${k}</h3><p class="dim">${v}</p></div>`).join('');
    }
  };

  function detik() {
    if (!sesi?.batas) { if ($('#timer')) $('#timer').textContent = 'Bebas waktu'; return; }
    const s = Math.max(0, Math.ceil((sesi.batas - Date.now()) / 1000));
    if (!s) return selesai();
    const t = $('#timer');
    if (t) { t.textContent = [s / 3600, s / 60 % 60, s % 60].map(v => String(v | 0).padStart(2, '0')).join(':'); t.classList.toggle('low', s < 300); }
  }

  function render(atas) {
    const [, nama = 'beranda', arg] = location.hash.split('/');
    app.innerHTML = (views[nama] || views.beranda)(+arg || 0);
    document.querySelectorAll('nav a').forEach(a => a.hash === '#/' + nama ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.body.className = nama;
    if (atas) { app.scrollTop = 0; scrollTo(0, 0); }
    detik();
  }

  const aksi = {
    tryout: d => mulai({waktu: !!d.waktu}),
    latih: d => mulai({sec: d.sec, sub: d.sub, jumlah: +d.n || 0}),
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
    aksi[act](b.dataset);
    if (['jawab', 'ragu', 'geser', 'loncat'].includes(act)) { save('sesi', sesi); render(); }
  });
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
    $('#tema').textContent = 'Tema: ' + MODE[tema];
  };
  $('#tema').onclick = () => { tema = (tema + 1) % 3; save('tema', tema); pakaiTema(); };
  gelap.addEventListener('change', pakaiTema);

  pakaiTema();
  addEventListener('hashchange', () => render(true));
  setInterval(detik, 1000);
  render();
}
