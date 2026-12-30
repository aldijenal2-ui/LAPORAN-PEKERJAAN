// Sidebar admin, Data ODP per POP, dan status akun aktif
(() => {
  const $ = (id) => document.getElementById(id);
  const POPS = [['sukamakmur','POP Sukamakmur'],['gunungbatu','POP Gunung Batu'],['tjcpty','POP TJ / CPTY'],['kds','POP KDS'],['khayangan','POP Khayangan']];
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
        d.append(head, ...o.clients.map((c) => el('div', c, 'odp-client')), btn('Edit / geser data', () => edit(sheet, o)));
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

  function edit(sheet, odp) {
    const dlg = $('odpEdit'), slots = odp ? toSlots(odp) : Array(8).fill(''), moves = [];
    const [gw, group] = field('Kelompok / area', sheet?.title || '');
    const [nw, name] = field('Nama ODP', odp?.name || '');
    const [lw, lokasi] = field('Lokasi', odp?.lokasi || '');
    const [kw, kap] = field('Kapasitas (port)', odp?.kapasitas || (odp ? '' : 8), 'number');
    const ports = el('div');
    const others = sheets.flatMap((s) => s.odps).filter((o) => o !== odp);
    const swap = (a, b) => { if (b < 0 || b >= slots.length) return; [slots[a], slots[b]] = [slots[b], slots[a]]; rows(); };
    function rows() {
      ports.replaceChildren(...slots.map((client, i) => {
        const row = el('div', null, 'port-row'), input = el('input', null, 'input'), to = el('select', null, 'input');
        input.value = client; input.placeholder = 'Kosong'; input.oninput = () => { slots[i] = input.value; };
        to.append(new Option('Pindah ke...', ''), ...others.map((o, n) => new Option(o.name, n)));
        to.onchange = () => { if (!slots[i].trim()) return rows(); moves.push([others[to.value], slots[i].trim()]); slots[i] = ''; rows(); };
        row.append(el('b', i + 1), input, btn('↑', () => swap(i, i - 1)), btn('↓', () => swap(i, i + 1)), to);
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
    actions.append(btn('+ Port', () => { slots.push(''); rows(); }), ...(odp ? [btn('Hapus ODP', remove, 'btn btn-danger btn-sm')] : []),
      btn('Batal', () => dlg.close()), btn('Simpan', submit, 'btn btn-primary btn-sm'));
    dlg.replaceChildren(el('h3', odp ? `Edit ${odp.name}` : 'Tambah ODP'), gw, nw, lw, kw, ports, actions);
    dlg.showModal();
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
      await loadOdp();
    } catch (err) { alert(`Import gagal: ${err.message}`); }
  }

  function show(page) {
    ['modalKpi','modalUsers','modalSettings','devPanel','viewOdp'].forEach((id) => $(id).classList.add('hidden'));
    document.body.classList.remove('menu-open');
    document.querySelectorAll('#sidebar [data-page]').forEach((b) => b.classList.toggle('active', b.dataset.page === page && (page !== 'odp' || b.dataset.pop === pop)));
    if (page === 'arsip') $('adminOpenArchive').click();
    if (page === 'kpi') $('adminOpenKpi').click();
    if (page === 'users') { $('btnSettingsUsers').click(); online(); }
    if (page === 'odp') {
      $('viewOdp').classList.remove('hidden');
      $('odpTitle').textContent = POPS.find((p) => p[0] === pop)[1];
      $('odpSearch').value = ''; loadOdp();
    }
  }

  window.bnOnUser = (u) => {
    user = u;
    timers.forEach(clearInterval);
    beat();
    timers = [setInterval(beat, 60000), setInterval(online, 60000)];
    const admin = u.role === 'admin';
    document.body.classList.toggle('is-admin', admin);
    if (!admin) return;
    $('sideName').textContent = u.name;
    show('home');
  };

  POPS.forEach(([key, label]) => {
    const b = el('button', label); b.type = 'button'; b.dataset.page = 'odp'; b.dataset.pop = key;
    $('popMenu').append(b);
  });
  $('sidebar').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-page]');
    if (!b) return;
    if (b.dataset.pop) pop = b.dataset.pop;
    show(b.dataset.page);
  });
  $('sideLogout').addEventListener('click', () => $('btnSettingsLogout').click());
  $('menuToggle').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  $('odpSearch').addEventListener('input', draw);
  $('odpImport').addEventListener('click', () => $('odpFile').click());
  $('odpFile').addEventListener('change', (e) => { if (e.target.files[0]) importOdp(e.target.files[0]); e.target.value = ''; });
})();
