// Sidebar admin, Data ODP per POP, dan status akun aktif
(() => {
  const $ = (id) => document.getElementById(id);
  const POPS = [['sukamakmur','POP Sukamakmur'],['gunungbatu','POP Gunung Batu'],['tjcpty','POP Tinggarjaya'],['kds','POP Kebon Danas'],['khayangan','POP Khayangan'],['psty','POP PSTY']];
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  let user = null, pop = POPS[0][0], sheets = [], timers = [];
  const fail = (box, err) => { box.textContent = `Gagal: ${err.message}. Pastikan supabase-setup.sql sudah dijalankan.`; };

  const beat = () => window.bnRest('user_presence?on_conflict=user_id', {
    method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: { user_id: user.id, name: user.name, role: user.role }
  }).catch(() => {});

  async function online() {
    const box = $('onlineList');
    if ($('modalUsers').classList.contains('hidden')) return;
    try {
      const since = new Date(Date.now() - 180000).toISOString();
      const rows = await window.bnRest(`user_presence?select=name,role,last_seen&last_seen=gte.${since}&order=name`);
      box.replaceChildren(el('strong', `Sedang aktif (${rows.length})`),
        ...rows.map((r) => el('span', `${r.name} (${r.role})`, 'online-pill')));
    } catch (err) { fail(box, err); }
  }

  // Format form: "NO ODP | nama", lalu LOKASI, KAPASITAS, dan daftar CLIENT bernomor
  function parse(rows) {
    const list = [], s = (r, c) => String(rows[r]?.[c] ?? '').trim();
    rows.forEach((row, r) => row.forEach((_, c) => {
      if (s(r, c).toUpperCase() !== 'NO ODP') return;
      const odp = { name: s(r, c + 1), lokasi: '', kapasitas: 0, clients: [] };
      for (let i = r + 1; i < rows.length && s(i, c).toUpperCase() !== 'NO ODP'; i++) {
        const key = s(i, c).toUpperCase();
        if (key === 'LOKASI') odp.lokasi = s(i, c + 1);
        else if (key === 'KAPASITAS') odp.kapasitas = parseInt(s(i, c + 1), 10) || 0;
        else if (/^\d+$/.test(key) && s(i, c + 1)) odp.clients.push(`${key}. ${s(i, c + 1)}`);
      }
      if (odp.name) list.push(odp);
    }));
    return list;
  }

  function draw() {
    const q = $('odpSearch').value.toLowerCase(), box = $('odpList');
    box.replaceChildren();
    sheets.forEach((sheet) => {
      const found = sheet.odps.filter((o) => [o.name, o.lokasi, ...o.clients].join(' ').toLowerCase().includes(q));
      if (!found.length) return;
      const grid = el('div', null, 'odp-grid');
      found.forEach((o) => {
        const d = el('details', null, 'odp-item');
        const head = el('summary', o.name);
        head.append(
          el('div', `Lokasi: ${o.lokasi || 'belum diisi'}`, 'odp-info'),
          el('div', o.kapasitas ? `Kapasitas: ${o.kapasitas} port, terisi ${o.clients.length}` : `Kapasitas: belum diisi, ${o.clients.length} client`, 'odp-info'));
        const pct = o.kapasitas ? o.clients.length / o.kapasitas : 0;
        if (o.kapasitas) head.append(el('span', `${pct >= 1 ? 'Penuh' : pct >= 0.75 ? 'Hampir penuh' : 'Tersedia'} · ${o.clients.length}/${o.kapasitas}`, `odp-badge${pct >= 1 ? ' full' : pct >= 0.75 ? ' warn' : ''}`));
        d.append(head, ...toSlots(o).map((c, i) => {
          const row = el('div', null, `odp-client${c ? '' : ' empty'}`);
          row.append(el('span', `${i + 1}.`), el('span', c || 'Kosong'));
          row.tabIndex = 0; row.title = `Edit port ${i + 1}`;
          row.onclick = () => edit(sheet, o, i);
          row.onkeydown = (e) => { if (e.key === 'Enter') edit(sheet, o, i); };
          return row;
        }), btn('Edit / geser data', () => edit(sheet, o)));
        grid.append(d);
      });
      box.append(el('h3', sheet.title), grid);
    });
    if (!box.children.length) box.textContent = q ? 'Tidak ada yang cocok.' : 'Belum ada data. Klik "Import Excel POP ini".';
  }

  function btn(text, fn, cls = 'btn btn-outline btn-sm') { const b = el('button', text, cls); b.type = 'button'; b.onclick = fn; return b; }
  function field(label, value, type = 'text') {
    const w = el('label', label, 'odp-field'), i = el('input', null, 'input');
    i.type = type; i.value = value; w.append(i); return [w, i];
  }

  // Posisi dalam array = nomor port, supaya port kosong tetap di tempatnya
  const toSlots = (o) => {
    const slots = [];
    o.clients.forEach((c) => { const m = c.match(/^(\d+)\. (.*)$/); if (m) slots[m[1] - 1] = m[2]; });
    return Array.from({ length: Math.max(slots.length, o.kapasitas || 8) }, (_, i) => slots[i] || '');
  };
  const toClients = (slots) => slots.map((c, i) => c.trim() ? `${i + 1}. ${c.trim()}` : '').filter(Boolean);

  async function save(next) {
    await window.bnRest('odp_data?on_conflict=pop', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: { pop, sheets: next }
    });
    sheets = next; draw();
  }

  function edit(sheet, odp, focusPort) {
    const dlg = $('odpEdit'), slots = odp ? toSlots(odp) : Array(8).fill(''), moves = [];
    const [gw, group] = field('Kelompok / area', sheet?.title || '');
    const [nw, name] = field('Nama ODP', odp?.name || '');
    const [lw, lokasi] = field('Lokasi', odp?.lokasi || '');
    const [kw, kap] = field('Kapasitas (port)', odp?.kapasitas || (odp ? '' : 8), 'number');
    const ports = el('div');
    const others = sheets.flatMap((s) => s.odps).filter((o) => o !== odp);
    const swap = (a, b) => { [slots[a], slots[b]] = [slots[b], slots[a]]; rows(); };
    kap.min = 1; kap.max = 128;
    kap.onchange = () => {
      const n = Math.min(parseInt(kap.value, 10) || 0, 128);
      if (n < 1) return;
      const used = slots.reduce((last, c, i) => (c.trim() ? i + 1 : last), 0);
      if (n < used) alert(`Port ${used} masih terisi. Pindahkan atau kosongkan dulu.`);
      slots.length = Math.max(n, used);
      for (let i = 0; i < slots.length; i++) slots[i] ||= '';
      kap.value = slots.length; rows();
    };
    function rows() {
      ports.replaceChildren(...slots.map((client, i) => {
        const row = el('div', null, 'port-row'), input = el('input', null, 'input'), to = el('select', null, 'input');
        input.value = client; input.placeholder = 'Kosong'; input.oninput = () => { slots[i] = input.value; };
        to.append(new Option('Pindah ke...', ''), ...others.map((o, n) => new Option(o.name, n)));
        to.onchange = () => { if (!slots[i].trim()) return rows(); moves.push([others[to.value], slots[i].trim()]); slots[i] = ''; rows(); };
        const port = el('select', null, 'input');
        port.title = 'Nomor port (tukar isi)';
        port.append(...slots.map((_, n) => new Option(`Port ${n + 1}`, n)));
        port.value = i; port.onchange = () => swap(i, Number(port.value));
        row.append(port, input, to, btn('Kosongkan', () => { slots[i] = ''; rows(); }));
        return row;
      }));
    }
    rows();
    const submit = async () => {
      if (!name.value.trim()) return alert('Nama ODP wajib diisi.');
      const next = structuredClone(sheets);
      const find = (o) => { for (const [si, s] of sheets.entries()) { const oi = s.odps.indexOf(o); if (oi >= 0) return next[si].odps[oi]; } };
      moves.forEach(([target, client]) => {
        const t = find(target), list = toSlots(t), free = list.findIndex((c) => !c);
        list[free < 0 ? list.length : free] = client; t.clients = toClients(list);
      });
      const data = { name: name.value.trim(), lokasi: lokasi.value.trim(), kapasitas: parseInt(kap.value, 10) || 0, clients: toClients(slots) };
      const title = group.value.trim() || 'Lainnya';
      let dest = next.find((s) => s.title === title);
      if (!dest) next.push(dest = { title, odps: [] });
      if (odp) {
        const old = find(odp), from = next.find((s) => s.odps.includes(old));
        if (from === dest) Object.assign(old, data);
        else { from.odps.splice(from.odps.indexOf(old), 1); dest.odps.push(data); }
      } else dest.odps.push(data);
      try { await save(next.filter((s) => s.odps.length)); dlg.close(); } catch (err) { alert(`Gagal menyimpan: ${err.message}`); }
    };
    const remove = async () => {
      if (!confirm(`Hapus ODP ${odp.name} beserta daftar client-nya?`)) return;
      const next = sheets.map((s) => ({ ...s, odps: s.odps.filter((o) => o !== odp) })).filter((s) => s.odps.length);
      try { await save(next); dlg.close(); } catch (err) { alert(`Gagal menghapus: ${err.message}`); }
    };
    const actions = el('div', null, 'odp-actions');
    actions.append(btn('+ Port', () => { slots.push(''); if (kap.value) kap.value = slots.length; rows(); }), ...(odp ? [btn('Hapus ODP', remove, 'btn btn-danger btn-sm')] : []),
      btn('Batal', () => dlg.close()), btn('Simpan', submit, 'btn btn-primary btn-sm'));
    dlg.replaceChildren(el('h3', odp ? `Edit ${odp.name}` : 'Tambah ODP'), gw, nw, lw, kw, ports, actions);
    dlg.showModal();
    if (focusPort != null) ports.children[focusPort]?.querySelector('input').focus();
  }

  const theme = (dark) => { document.body.classList.toggle('dark', dark); try { localStorage.setItem('bn-theme', dark ? 'dark' : 'light'); } catch {} };
  try { theme(localStorage.getItem('bn-theme') === 'dark'); } catch {}
  document.querySelectorAll('.theme-btn').forEach((b) => { b.onclick = () => theme(!document.body.classList.contains('dark')); });
  $('odpAdd').onclick = () => edit(sheets[0], null);

  async function loadOdp() {
    const wanted = pop;
    sheets = []; $('odpList').textContent = 'Memuat...';
    try {
      const rows = await window.bnRest(`odp_data?select=sheets&pop=eq.${wanted}`);
      if (wanted !== pop) return;
      sheets = rows[0]?.sheets || []; draw();
    } catch (err) { fail($('odpList'), err); }
  }

  async function importOdp(file) {
    const target = pop, label = POPS.find((p) => p[0] === target)[1];
    try {
      const wb = XLSX.read(await file.arrayBuffer());
      const data = wb.SheetNames.map((n) => ({ title: n.trim(), odps: parse(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' })) }))
        .filter((s) => s.odps.length);
      const total = data.reduce((a, s) => a + s.odps.length, 0);
      if (!total) return alert('Tidak ditemukan blok "NO ODP" di file ini.');
      if (!confirm(`Ganti data ${label} dengan ${total} ODP dari ${file.name}? Hasil edit sebelumnya akan tertimpa.`)) return;
      await window.bnRest('odp_data?on_conflict=pop', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: { pop: target, sheets: data }
      });
      await saveTemplate(target, file);
      await loadOdp();
    } catch (err) { alert(`Import gagal: ${err.message}`); }
  }

  // File Excel asli disimpan sebagai cetakan, supaya hasil ekspor formatnya sama
  async function saveTemplate(target, file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    await window.bnRest('odp_data?on_conflict=pop', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: { pop: `${target}__template`, sheets: btoa(bin) }
    });
  }

  const loadExcelJs = () => window.ExcelJS ? Promise.resolve() : new Promise((ok, no) => {
    const s = el('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
    s.onload = ok; s.onerror = () => no(new Error('Library Excel gagal dimuat, cek internet.'));
    document.head.append(s);
  });

  const text = (cell) => String(cell.text ?? '').trim();
  const blocksOf = (ws) => {
    const out = [];
    ws.eachRow((row, r) => row.eachCell((cell, c) => { if (text(cell).toUpperCase() === 'NO ODP') out.push({ r, c }); }));
    return out;
  };
  const portRows = (ws, { r, c }) => { let n = 0; while (/^\d+$/.test(text(ws.getCell(r + 4 + n, c)))) n++; return n; };

  function fillBlock(ws, b, o) {
    const { r, c } = b, slots = o ? toSlots(o) : [], have = portRows(ws, b);
    ws.getCell(r, c + 1).value = o ? o.name : null;
    ws.getCell(r + 1, c + 1).value = o ? o.lokasi : null;
    ws.getCell(r + 2, c + 1).value = o?.kapasitas || null;
    for (let i = 0; i < Math.max(have, slots.length); i++) {
      if (i >= have) {
        if (!slots[i]) continue;
        const no = ws.getCell(r + 4 + i, c), nm = ws.getCell(r + 4 + i, c + 1);
        no.value = i + 1;
        no.style = { ...ws.getCell(r + 4, c).style }; nm.style = { ...ws.getCell(r + 4, c + 1).style };
      }
      ws.getCell(r + 4 + i, c + 1).value = slots[i] || null;
    }
  }

  // Blok baru meniru gaya blok pertama di file asli
  function newBlock(ws, src, model, r, c, ports) {
    for (let i = 0; i < 4 + ports; i++) for (let k = 0; k < 2; k++) {
      const from = src.getCell(model.r + Math.min(i, 4), model.c + k), to = ws.getCell(r + i, c + k);
      to.style = { ...from.style };
      if (i < 4 && (k === 0 || i === 3)) to.value = from.value;
      else if (i >= 4 && k === 0) to.value = i - 3;
    }
    return { r, c };
  }

  async function exportOdp(file) {
    const label = POPS.find((p) => p[0] === pop)[1];
    try {
      if (!sheets.length) return alert('Belum ada data untuk diekspor.');
      if (file) await saveTemplate(pop, file);
      const rows = await window.bnRest(`odp_data?select=sheets&pop=eq.${pop}__template`);
      if (!rows[0]) { alert(`Pilih file Excel asli ${label} sekali saja sebagai contoh format.`); return $('odpTemplate').click(); }
      await loadExcelJs();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(Uint8Array.from(atob(rows[0].sheets), (ch) => ch.charCodeAt(0)).buffer);
      const base = wb.worksheets.find((w) => blocksOf(w).length), model = blocksOf(base)[0];
      wb.worksheets.forEach((ws) => {
        const blocks = blocksOf(ws);
        if (!blocks.length) return;
        const data = [...(sheets.find((s) => s.title === ws.name.trim())?.odps || [])];
        const spare = [];
        blocks.forEach((b) => {
          const i = data.findIndex((o) => o.name === text(ws.getCell(b.r, b.c + 1)));
          if (i < 0) spare.push(b); else fillBlock(ws, b, data.splice(i, 1)[0]);
        });
        spare.forEach((b) => { if (data.length || text(ws.getCell(b.r, b.c + 1))) fillBlock(ws, b, data.shift()); });
        let r = ws.rowCount + 3;
        while (data.length) {
          const group = data.splice(0, 4), ports = Math.max(...group.map((o) => toSlots(o).length));
          group.forEach((o, n) => fillBlock(ws, newBlock(ws, base, model, r, model.c + n * 3, ports), o));
          r += ports + 6;
        }
      });
      sheets.filter((s) => !wb.worksheets.some((w) => w.name.trim() === s.title)).forEach((s) => {
        const ws = wb.addWorksheet(s.title.replace(/[\\/*?:\[\]]/g, ' ').slice(0, 31));
        for (let i = 1; i <= 12; i++) ws.getColumn(i).width = base.getColumn(i).width;
        let r = 2;
        for (let i = 0; i < s.odps.length; i += 4) {
          const group = s.odps.slice(i, i + 4), ports = Math.max(...group.map((o) => toSlots(o).length));
          group.forEach((o, n) => fillBlock(ws, newBlock(ws, base, model, r, 2 + n * 3, ports), o));
          r += ports + 6;
        }
      });
      const url = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));
      const a = el('a'); a.href = url; a.download = `FORM DATA ODP DAN ONT ${label}.xlsx`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { alert(`Ekspor gagal: ${err.message}`); }
  }

  // Laporan PSB: nama pelanggan otomatis mengisi port kosong di ODP yang cocok
  const norm = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  async function addClient(report, toast) {
    const d = report.data || {}, client = String(d.namaPelanggan || '').trim();
    if (report.category !== 'psb' || !client) return;
    const say = (msg, type = 'info') => setTimeout(() => toast(msg, type, 7000), 3000);
    try {
      const rows = (await window.bnRest('odp_data?select=pop,sheets')).filter((r) => Array.isArray(r.sheets));
      const all = rows.flatMap((row) => row.sheets.flatMap((s) => s.odps.map((o) => ({ row, o }))));
      if (all.some(({ o }) => o.clients.some((c) => norm(c.replace(/^\d+\.\s*/, '')) === norm(client)))) return;
      const odp = norm(d.odp), alamat = norm(d.alamat), popName = norm(d.popTerkait).replace(/^pop/, '');
      let found = odp ? all.filter(({ o }) => norm(o.name) === odp) : [];
      if (!found.length) found = all.filter(({ o }) => { const l = norm(o.lokasi); return l.length >= 4 && (l === odp || alamat.includes(l)); });
      if (found.length > 1 && popName) found = found.filter(({ row }) => norm(POPS.find((p) => p[0] === row.pop)?.[1]).includes(popName));
      if (found.length !== 1) return say(`${client} belum masuk ODP: ${found.length ? 'ada lebih dari satu ODP yang cocok' : 'nama/lokasi ODP tidak ditemukan'}.`, 'error');
      const { row, o } = found[0], slots = toSlots(o);
      let port = slots.findIndex((c) => !c);
      if (port < 0) return say(`${client} belum masuk: ODP ${o.name} penuh.`, 'error');
      slots[port] = client; o.clients = toClients(slots);
      const saved = await window.bnRest(`odp_data?pop=eq.${row.pop}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: { sheets: row.sheets } });
      if (!saved.length) throw new Error('akun ini belum diizinkan mengubah data ODP');
      say(`${client} masuk ke ${o.name}, port ${port + 1}.`, 'success');
    } catch (err) { say(`${client} belum masuk ODP: ${err.message}`, 'error'); }
  }
  window.bnOnSaved = addClient;

  // Daftar nama ODP sebagai saran saat teknisi mengisi kolom ODP
  async function suggestOdp() {
    try {
      const rows = await window.bnRest('odp_data?select=sheets');
      const list = el('datalist'); list.id = 'odpNames';
      rows.filter((r) => Array.isArray(r.sheets)).forEach((r) => r.sheets.forEach((s) => s.odps.forEach((o) => list.append(new Option(o.lokasi, o.name)))));
      $('odpNames')?.remove(); document.body.append(list);
    } catch {}
  }
  $('dynamicFields').addEventListener('focusin', (e) => { if (e.target.id === 'f_odp') e.target.setAttribute('list', 'odpNames'); });

  // Judul header biru mengikuti halaman yang sedang terbuka
  const shown = (id) => !$(id).classList.contains('hidden');
  function head() {
    $('pageTitle').textContent = shown('modalUsers') ? 'Users' : shown('modalKpi') ? 'Dashboard KPI'
      : shown('viewOdp') ? `Data ODP - ${$('odpTitle').textContent}`
      : shown('viewForm') ? $('formTitle').textContent : 'Dashboard';
    $('pageUser').textContent = user ? `${user.name} (${user.role})` : '';
  }
  const watch = new MutationObserver(head);
  ['modalUsers', 'modalKpi', 'viewOdp', 'viewForm'].forEach((id) => watch.observe($(id), { attributes: true, attributeFilter: ['class'] }));
  ['odpTitle', 'formTitle'].forEach((id) => watch.observe($(id), { childList: true }));

  let period = 'month', tab = 'full', homeData = null, year = new Date().getFullYear(), kind = 'all';
  const KINDS = [['psb', 'PSB', '#2563eb'], ['mnt', 'Maintenance', '#d97706'], ['dist', 'Distribusi', '#0d9488'], ['cctv', 'CCTV', '#7c6fd6']];
  const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('en-CA'); };
  const dateOf = (r) => String(r.data?.tanggal || r.createdAt || '').slice(0, 10);
  const who = (r) => String(r.data?.teknisi || r.owner || '-').trim();
  const titleOf = (r) => r.data?.namaPelanggan || r.data?.alamat || 'Tanpa nama';
  const box = (cls, ...kids) => { const d = el('div', null, cls); d.append(...kids); return d; };
  const panel = (title, ...kids) => box('stat-card dash-panel', el('h3', title), ...kids);
  const line = (left, sub, right) => box('home-row', box('', el('b', left), el('small', sub)), right);
  const bar = (pct, color) => { const i = el('i'); i.style.cssText = `width:${Math.min(pct, 100)}%;background:${color}`; return box('dash-bar', i); };
  const level = (p) => (p >= 90 ? '#ef4444' : p >= 75 ? '#f59e0b' : '#10b981');

  async function loadHome() {
    try {
      // Ambil bertahap supaya "Semua periode" tidak terpotong di 1000 baris
      const allReports = async () => {
        const out = [], cols = 'id:report->>id,category:report->>category,createdAt:report->>createdAt,owner:report->>owner,data:report->data';
        for (;;) {
          const batch = await window.bnRest(`reports?select=${cols}&order=created_at.desc,id.desc&limit=1000&offset=${out.length}`);
          out.push(...batch);
          if (batch.length < 1000) return out;
        }
      };
      const [reps, odps, online] = await Promise.all([
        allReports(),
        window.bnRest('odp_data?select=pop,sheets'),
        window.bnRest(`user_presence?select=name,role,last_seen&order=last_seen.desc&limit=20`).catch(() => [])
      ]);
      homeData = { all: reps, odps: odps.filter((r) => Array.isArray(r.sheets)), online };
      drawHome();
    } catch (err) { fail($('adminHome'), err); }
  }

  function drawHome() {
    const { all, odps, online } = homeData;
    const today = day(), thisYear = Number(today.slice(0, 4));
    const inRange = (from, to) => all.filter((r) => dateOf(r) >= from && dateOf(r) <= to);
    let now = all, prev = null;
    if (period === 'year') {
      now = inRange(`${year}-01-01`, `${year}-12-31`);
      prev = inRange(`${year - 1}-01-01`, `${year - 1}-${year === thisYear ? today.slice(5) : '12-31'}`);
    } else if (period !== 'all') {
      const span = period === 'today' ? 1 : period === 'week' ? 7 : new Date().getDate();
      now = inRange(day(span - 1), today);
      prev = inRange(day(span * 2 - 1), day(span));
    }
    const diff = prev ? now.length - prev.length : 0;
    const list = odps.flatMap((row) => row.sheets.flatMap((s) => s.odps.map((o) => ({ o, pop: row.pop, pct: o.kapasitas ? Math.round(o.clients.length / o.kapasitas * 100) : null }))));
    const groups = { full: list.filter((x) => x.pct >= 100), near: list.filter((x) => x.pct >= 75 && x.pct < 100), none: list.filter((x) => x.pct === null) };
    const sum = (items) => items.filter((x) => x.pct !== null).reduce((a, x) => [a[0] + x.o.clients.length, a[1] + x.o.kapasitas], [0, 0]);
    const rate = ([used, cap]) => (cap ? Math.round(used / cap * 100) : 0);
    const active = online.filter((u) => Date.now() - Date.parse(u.last_seen) < 180000);
    const popName = (key) => POPS.find((p) => p[0] === key)?.[1] || key;

    const tabs = box('view-toggle', ...[['today', 'Hari ini'], ['week', '7 Hari'], ['month', 'Bulan ini'], ['year', 'Per tahun'], ['all', 'Semua periode']].map(([k, t]) => btn(t, () => { period = k; drawHome(); }, k === period ? 'active' : '')));
    const years = [...new Set([thisYear, ...all.map((r) => Number(dateOf(r).slice(0, 4))).filter((y) => y > 2000)])].sort((a, b) => b - a);
    const yearPick = el('select', null, 'input');
    yearPick.setAttribute('aria-label', 'Pilih tahun');
    yearPick.append(...years.map((y) => new Option(y, y)));
    yearPick.value = year; yearPick.onchange = () => { year = Number(yearPick.value); drawHome(); };
    const periodBar = box('period-bar', ...(period === 'year' ? [yearPick] : []), tabs);
    const stat = (label, value, note) => box('stat-card', el('span', label), el('strong', String(value)), el('small', note));
    const stats = box('home-grid',
      stat('Total laporan', now.length, prev ? `${diff >= 0 ? '+' : ''}${diff} dari periode sebelumnya` : 'Sejak laporan pertama'),
      stat('Rincian kategori', now.length, KINDS.map(([k, t]) => `${t} ${now.filter((r) => r.category === k).length}`).join(' · ')),
      stat('Total ODP', list.length, `Port terpakai ${rate(sum(list))}% (${sum(list).join('/')})`),
      stat('ODP penuh', groups.full.length, `${groups.near.length} hampir penuh, ${groups.none.length} belum diisi`),
      stat('Teknisi online', active.filter((u) => u.role !== 'admin').length, active.filter((u) => u.role !== 'admin').map((u) => u.name).join(', ') || 'Tidak ada'));

    const pick = groups[tab];
    const priority = panel('Daftar prioritas ODP',
      box('view-toggle', ...[['full', 'Penuh'], ['near', 'Hampir penuh'], ['none', 'Belum diisi']].map(([k, t]) => btn(t, () => { tab = k; drawHome(); }, k === tab ? 'active' : ''))),
      box('dash-scroll', ...(pick.length ? pick.map(({ o, pop: p, pct }) => line(o.name, `${popName(p)} · ${o.lokasi || '-'} · ${o.clients.length}/${o.kapasitas || '?'} port`,
        btn('Lihat', () => { pop = p; show('odp'); $('odpSearch').value = o.name; }))) : [el('p', 'Tidak ada.')])));
    const latest = panel('Laporan masuk terbaru', box('dash-scroll', ...all.slice(0, 8).map((r) => line(titleOf(r), `${KINDS.find((k) => k[0] === r.category)?.[1] || ''} · ${dateOf(r)} · ${who(r)}`,
      btn('Detail', () => { show('arsip'); $('devSearch').value = r.id; $('devSearch').dispatchEvent(new Event('input', { bubbles: true })); })))));

    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const pad = (v) => String(v).padStart(2, '0');
    let keys, label, unit = 'hari';
    if (period === 'year') {
      unit = `bulan, ${year}`;
      keys = MONTHS.slice(0, year === thisYear ? Number(today.slice(5, 7)) : 12).map((_, i) => `${year}-${pad(i + 1)}`);
      label = (k) => MONTHS[Number(k.slice(5)) - 1];
    } else if (period === 'all') {
      const found = all.map(dateOf).filter((d) => /^20\d\d-\d\d/.test(d) && d <= today).sort();
      let y = Number((found[0] || today).slice(0, 4)), m = Number((found[0] || today).slice(5, 7));
      keys = [];
      while (`${y}-${pad(m)}` <= today.slice(0, 7)) { keys.push(`${y}-${pad(m)}`); if (++m > 12) { m = 1; y++; } }
      unit = 'bulan'; label = (k) => `${MONTHS[Number(k.slice(5)) - 1]} ${k.slice(2, 4)}`;
      if (keys.length > 24) { unit = 'tahun'; keys = [...new Set(keys.map((k) => k.slice(0, 4)))]; label = (k) => k; }
    } else {
      const n = period === 'month' ? new Date().getDate() : 7;
      keys = Array.from({ length: n }, (_, i) => day(n - 1 - i));
      label = (k) => String(Number(k.slice(8)));
    }
    const picked = KINDS.find((k) => k[0] === kind);
    const shownReports = picked ? all.filter((r) => r.category === kind) : all;
    const totals = keys.map((k) => shownReports.filter((r) => dateOf(r).startsWith(k)).length);
    const max = Math.max(1, ...totals), color = picked?.[2] || '#2563eb';
    const chart = box('dash-chart', ...keys.map((k, i) => {
      const fill = el('i'); fill.style.cssText = `height:${totals[i] / max * 130}px;background:${color}`;
      const col = box('dash-col', el('b', totals[i] || ''), fill, el('small', label(k)));
      col.title = `${label(k)}: ${totals[i]} laporan`;
      if (!picked) col.title += '\n' + KINDS.map(([c, t]) => `${t}: ${all.filter((r) => r.category === c && dateOf(r).startsWith(k)).length}`).join('\n');
      return col;
    }));
    const chips = box('view-toggle', ...[['all', 'Semua'], ...KINDS].map(([k, t]) => btn(t, () => { kind = k; drawHome(); }, k === kind ? 'active' : '')));
    const sumTren = totals.reduce((a, b) => a + b, 0);
    const trend = panel(`Tren laporan per ${unit}`, chips, el('small', `${sumTren} laporan, tertinggi ${Math.max(0, ...totals)}`), box('dash-chart-wrap', chart));
    trend.classList.add('dash-wide');
    const load = panel('Beban kapasitas per POP', ...POPS.map(([k, t]) => { const s = sum(list.filter((x) => x.pop === k)); return box('dash-item', el('b', t), el('small', s[1] ? `${s[0]}/${s[1]} port (${rate(s)}%)` : 'Belum ada data'), bar(rate(s), level(rate(s)))); }));

    const count = new Map();
    now.forEach((r) => { const key = who(r).toLowerCase(), v = count.get(key) || [who(r), 0]; v[1]++; count.set(key, v); });
    const top = [...count.values()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const ranking = panel('Top teknisi', ...(top.length ? top.map(([name, n]) => box('dash-item', el('b', name), el('small', `${n} laporan`), bar(n / top[0][1] * 100, '#2563eb'))) : [el('p', 'Belum ada laporan.')]), btn('Lihat KPI lengkap', () => show('kpi')));
    const activity = panel('Teknisi online & aktivitas terakhir', box('dash-scroll', ...online.filter((u) => u.role !== 'admin').map((u) => {
      const last = all.find((r) => who(r).toLowerCase() === u.name.trim().toLowerCase()), min = Math.round((Date.now() - Date.parse(u.last_seen)) / 60000);
      return line(u.name, last ? `Laporan terakhir: ${titleOf(last)} (${dateOf(last)})` : 'Belum ada laporan', el('small', min < 3 ? 'Aktif' : min < 60 ? `${min} mnt lalu` : min < 1440 ? `${Math.round(min / 60)} jam lalu` : `${Math.round(min / 1440)} hari lalu`));
    })));
    $('adminHome').replaceChildren(periodBar, stats, box('home-cols', priority, latest, trend, load, ranking, activity));
  }

  const mark = (nav) => document.querySelectorAll('#sidebar [data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === nav));

  function show(page) {
    ['modalKpi','modalUsers','modalSettings','devPanel','viewOdp','adminHome'].forEach((id) => $(id).classList.add('hidden'));
    document.body.classList.remove('menu-open');
    document.querySelectorAll('#sidebar [data-page]').forEach((b) => b.classList.toggle('active', b.dataset.page === page && (page !== 'odp' || b.dataset.pop === pop)));
    if (shown('viewForm')) $('navHome').click();
    if (page === 'home') { $('adminHome').classList.remove('hidden'); loadHome(); }
    if (page === 'arsip') $('adminOpenArchive').click();
    if (page === 'kpi') $('adminOpenKpi').click();
    if (page === 'users') { $('btnSettingsUsers').click(); online(); }
    if (page === 'odp') {
      $('viewOdp').classList.remove('hidden');
      $('odpTitle').textContent = POPS.find((p) => p[0] === pop)[1];
      $('odpSearch').value = ''; loadOdp();
    }
  }

  // Laporan dihitung untuk akun ini kalau dia pembuatnya atau namanya ditulis di kolom teknisi
  function myKpi() {
    if (!user || user.role === 'admin') return;
    const me = user.name.trim().toLowerCase(), month = $('myKpiMonth').value;
    const mine = (window.bnReports || []).filter((r) => {
      if (month && !String(r.data?.tanggal || r.createdAt || '').startsWith(month)) return false;
      const names = [r.owner, ...Object.entries(r.data || {}).filter(([k]) => /^teknisi/i.test(k)).map(([, v]) => v)]
        .flatMap((v) => String(v || '').split(/[,&\/+]|\bdan\b/i)).map((n) => n.trim().toLowerCase());
      return names.includes(me);
    });
    const items = [['PSB / MIG / DISM', 'psb'], ['Maintenance', 'mnt'], ['Distribusi', 'dist'], ['CCTV', 'cctv']];
    $('myKpiTitle').textContent = `KPI ${user.name}`;
    $('myKpiCards').replaceChildren(...[['Total Pekerjaan'], ...items].map(([label, key]) => {
      const card = el('div', label, 'stat-card');
      card.append(el('strong', String(key ? mine.filter((r) => r.category === key).length : mine.length)));
      return card;
    }));
  }
  window.bnOnReports = myKpi;

  window.bnOnUser = (u) => {
    user = u;
    head();
    suggestOdp();
    timers.forEach(clearInterval);
    beat();
    timers = [setInterval(beat, 60000), setInterval(online, 60000)];
    const admin = u.role === 'admin';
    document.body.classList.add('side');
    document.body.classList.toggle('is-admin', admin);
    if (!admin) {
      $('adminHome').classList.add('hidden');
      $('sideName').textContent = u.name;
      $('myKpiMonth').value = new Date().toLocaleDateString('en-CA').slice(0, 7);
      myKpi();
      $('viewOdp').classList.add('hidden');
      // Menu mengikuti hak akses yang sudah diatur aplikasi pada tombol aslinya
      setTimeout(() => {
        document.querySelectorAll('#sidebar [data-nav]').forEach((b) => b.classList.toggle('hidden', $(b.dataset.nav).classList.contains('hidden')));
        mark('navHome');
      }, 0);
      return;
    }
    $('sideName').textContent = 'Admin';
    $('whoami').textContent = 'Admin';
    show('home');
  };

  POPS.forEach(([key, label]) => {
    const b = el('button', label); b.type = 'button'; b.dataset.page = 'odp'; b.dataset.pop = key;
    $('popMenu').append(b);
  });
  $('sidebar').addEventListener('click', (e) => {
    const t = e.target.closest('button[data-nav]');
    if (t) {
      ['modalKpi','modalSettings','devPanel'].forEach((id) => $(id).classList.add('hidden'));
      document.body.classList.remove('menu-open');
      mark(t.dataset.nav);
      $(t.dataset.nav).click();
      return;
    }
    const b = e.target.closest('button[data-page]');
    if (!b) return;
    if (b.dataset.pop) pop = b.dataset.pop;
    show(b.dataset.page);
  });
  $('sideLogout').addEventListener('click', () => $('btnSettingsLogout').click());
  $('menuToggle').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  $('odpSearch').addEventListener('input', draw);
  $('myKpiMonth').addEventListener('input', myKpi);
  $('odpImport').addEventListener('click', () => $('odpFile').click());
  $('odpExport').addEventListener('click', () => exportOdp());
  $('odpTemplate').addEventListener('change', (e) => { if (e.target.files[0]) exportOdp(e.target.files[0]); e.target.value = ''; });
  $('odpFile').addEventListener('change', (e) => { if (e.target.files[0]) importOdp(e.target.files[0]); e.target.value = ''; });
})();
