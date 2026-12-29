(function () {
      'use strict';

      const SAMPLE_COORDS = '-6.597147, 106.806039';

      const QC_ITEMS = [
        'Semua kamera tampil jernih (siang & malam / IR / Dual Light)',
        'Two-Way Audio / mikrofon berfungsi normal (jika ada)',
        'Perekaman berjalan normal & sudah diuji Playback',
        'Akses online di HP klien normal (uji pakai kuota seluler)',
        'Klien sudah diajari Live View, Playback & Backup video',
        'Kerapihan kabel, power supply, dan kebersihan area kerja'
      ];

      function buildCctvFields() {
        const list = [];
        const add = (name, label, extra = {}) => list.push({ name, label, type: 'text', ...extra });
        const checks = (name, label, options, single) => add(name, label, { type: 'checks', options, single, noOther: true });
        const secret = (name, label, extra = {}) => add(name, label, { type: 'password', secret: true, ...extra });

        add('noSpk', 'No. Formulir / SPK', { section: 'Data Pekerjaan', placeholder: 'BN/CCTV/001/2026' });
        add('tanggal', 'Tanggal Instalasi', { type: 'date', required: true });
        add('teknisi', 'Teknisi 1', { required: true });
        add('teknisi2', 'Teknisi 2');
        add('noHpTeknisi', 'No. HP Teknisi');
        add('jamSelesai', 'Jam Selesai', { type: 'time', plain: true });
        add('lokasiTtd', 'Lokasi Tanda Tangan', { value: 'Sukamakmur' });

        add('namaPelanggan', 'Nama Klien / Instansi', { section: 'A. Informasi Klien', required: true });
        add('alamat', 'Alamat Pemasangan', { type: 'textarea' });
        add('pic', 'Nama PIC (Penanggung Jawab)');
        add('noPic', 'No. WA/HP PIC');

        [['dvr', 'DVR / NVR', 'Kapasitas (CH)'], ['hdd', 'Hard Disk (HDD)', 'Kapasitas (GB / TB)'],
          ['psu', 'Power Supply / PoE', 'Kapasitas (A / W)'], ['ups', 'UPS / Rack (Opsional)', 'Kapasitas']].forEach(([key, title, capacity], index) => {
          add(`${key}Merk`, `${title} - Merk & Tipe`, index ? {} : { section: 'B. Perangkat Utama' });
          add(`${key}Kap`, `${title} - ${capacity}`);
          add(`${key}Sn`, `${title} - Serial Number`);
        });

        for (let number = 1; number <= 8; number++) {
          add(`cam${number}Jenis`, 'Jenis', { group: `Kamera CH ${number}`, chips: ['Indoor', 'Outdoor'], section: number === 1 ? 'C. Daftar Kamera' : undefined });
          add(`cam${number}Merk`, 'Merk / Tipe & Resolusi', { group: `Kamera CH ${number}` });
          add(`cam${number}Sn`, 'Serial Number', { group: `Kamera CH ${number}` });
          add(`cam${number}Lokasi`, 'Lokasi / Titik Pemasangan', { group: `Kamera CH ${number}` });
        }

        secret('userAdmin', 'Username Admin DVR/NVR', { section: 'D. Kredensial (RAHASIA - tidak disimpan)' });
        secret('passAdmin', 'Password Admin');
        secret('userOp', 'Username Operator (Jika Ada)');
        secret('passOp', 'Password Operator (Jika Ada)');
        secret('pola', 'Pola Kunci Layar (Pattern)', { type: 'pola' });
        secret('pemulihan', 'Email / No. HP Pemulihan');
        secret('akunApp', 'Akun Aplikasi Mobile (Email / No. HP)');
        secret('passApp', 'Password Akun Aplikasi');
        secret('kodeVerif', 'Verification / Encryption Code');
        secret('tanya1', 'Pertanyaan Keamanan 1');
        secret('jawab1', 'Jawaban 1');
        secret('tanya2', 'Pertanyaan Keamanan 2');
        secret('jawab2', 'Jawaban 2');
        checks('namaApp', 'Nama Aplikasi', ['Hik-Connect', 'DMSS', 'XMEye', 'Lainnya']);
        add('appLain', 'Nama Aplikasi Lainnya');
        for (let number = 1; number <= 3; number++) {
          add(`share${number}Nama`, `Akses Berbagi ${number} - Nama Pengguna`);
          add(`share${number}Akun`, `Akses Berbagi ${number} - Akun (Email / No. HP)`);
          add(`share${number}Hak`, `Akses Berbagi ${number} - Hak Akses`, { chips: ['Live', 'Live & Playback'] });
        }

        checks('metodeIp', 'Metode IP DVR/NVR', ['DHCP', 'Static IP'], true);
        list[list.length - 1].section = 'E. Jaringan & Sistem';
        add('ip', 'IP Lokal DVR/NVR');
        add('gateway', 'Gateway');
        add('subnet', 'Subnet');
        add('portHttp', 'Port HTTP');
        add('portServer', 'Port Server');
        add('portRtsp', 'Port RTSP');
        checks('modeRekam', 'Mode Perekaman', ['Continuous (24 Jam)', 'Motion Detection', 'Schedule']);
        add('estSimpan', 'Estimasi Simpan (Hari)');
        checks('fitur', 'Waktu & Fitur Aktif', ['WIB / NTP Sesuai', 'Dual Light / Smart Hybrid', 'Two-Way Audio', 'Human Detection']);

        add('kabelLan', 'Kabel Coaxial / LAN (m)', { section: 'F. Infrastruktur' });
        add('kabelListrik', 'Kabel Listrik (m)');
        add('conduit', 'Pipa Conduit (btg)');
        add('catatan', 'Catatan jalur kabel / sambungan / kendala', { type: 'textarea' });

        QC_ITEMS.forEach((item, index) => {
          checks(`qc${index + 1}`, `${index + 1}. ${item}`, ['OK', 'Tidak'], true);
          if (!index) list[list.length - 1].section = 'G. Uji Fungsi (QC)';
          add(`qc${index + 1}Note`, `Catatan item ${index + 1}`);
        });
        return list;
      }

      const FORMS = {
        psb: {
          key: 'psb',
          label: 'PSB / MIG / DISM',
          subtitle: 'Form laporan pemasangan baru.',
          btnClass: 'btn-psb',
          badgeClass: 'badge-psb',
          iconSvg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>',
          fields: [
            { name: 'teknisi', section: 'Data Teknisi', label: 'Nama Teknisi', type: 'text', required: true, placeholder: 'Nama teknisi' },
            { name: 'tanggal', label: 'Tanggal Pemasangan', type: 'date', required: true },
            { name: 'jamMulai', label: 'Jam Mulai', type: 'time', plain: true },
            { name: 'jamSelesai', label: 'Jam Selesai', type: 'time', plain: true },
            { name: 'namaPelanggan', section: 'Data Pelanggan', label: 'Nama Pelanggan', type: 'text', required: true, placeholder: 'Nama lengkap pelanggan' },
            { name: 'idPelanggan', label: 'ID Pelanggan', type: 'text', placeholder: 'Nomor ID pelanggan' },
            { name: 'alamat', label: 'Alamat / Lokasi', type: 'textarea', placeholder: 'Ketik alamat atau tempel sharelok' },
            { name: 'paketBerlangganan', label: 'Paket Berlangganan', type: 'text', placeholder: 'Contoh: Upto 30 Mbps' },
            { name: 'popTerkait', label: 'POP Terkait', type: 'text', placeholder: 'Nama POP' },
            { name: 'odp', label: 'ODP', type: 'text', placeholder: 'Nama ODP' },
            { name: 'panjangTarikanKabel', section: 'Detail Instalasi', label: 'Panjang Tarikan Kabel FO', type: 'text', placeholder: 'Contoh: 70 m' },
            { name: 'jenisKabel', label: 'Jenis Kabel', type: 'text', placeholder: 'Contoh: Fiber optic' },
            { name: 'jalurInstalasi', label: 'Jalur Instalasi', type: 'textarea', placeholder: 'Keterangan jalur instalasi' },
            { name: 'redamanOdp', section: 'Redaman / Sinyal TX/RX', label: 'Redaman ODP', type: 'text', placeholder: 'Contoh: -20,80' },
            { name: 'redamanRouter', label: 'Redaman di Router', type: 'text', placeholder: 'Contoh: -20,48' },
            { name: 'perangkat', section: 'Perangkat yang Dipasang', label: 'Perangkat yang Dipasang', type: 'checks', otherCheckbox: true, options: ['ONT / Router', 'Adaptor', 'Kabel FO', 'Pigtail', 'Fast Connector'] },
            { name: 'username', section: 'Hasil Pekerjaan', label: 'User Management', type: 'text', placeholder: 'Username perangkat' },
            { name: 'password', label: 'Password', type: 'text', placeholder: 'Password perangkat' },
            { name: 'speedtestDownload', label: 'Speedtest Download (Mbps)', type: 'text', placeholder: 'Contoh: 29,02' },
            { name: 'speedtestUpload', label: 'Speedtest Upload (Mbps)', type: 'text', placeholder: 'Contoh: 29,58' },
            { name: 'statusPemasangan', section: 'Status Pemasangan', label: 'Status Pemasangan', type: 'checks', single: true, noOther: true, options: ['Aktif / Normal', 'Belum Aktif', 'Monitoring'] }
          ]
        },
        mnt: {
          key: 'mnt',
          label: 'Maintenance',
          subtitle: 'Penanganan gangguan, preventive, ganti ONT, re-splicing, dan cek redaman.',
          btnClass: 'btn-mnt',
          badgeClass: 'badge-mnt',
          iconSvg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>',
          fields: [
            { name: 'teknisi', section: 'Data Teknisi', label: 'Nama Teknisi', type: 'text', required: true, placeholder: 'Nama teknisi' },
            { name: 'tanggal', label: 'Tanggal Maintenance', type: 'date', long: true, required: true },
            { name: 'jamMulai', label: 'Jam Mulai', type: 'time', plain: true },
            { name: 'jamSelesai', label: 'Jam Selesai', type: 'time', plain: true },
            { name: 'namaPelanggan', section: 'Data Pelanggan', label: 'Nama Pelanggan', type: 'text', required: true, placeholder: 'Nama pelanggan' },
            { name: 'idPelanggan', label: 'ID Pelanggan', type: 'text', placeholder: 'Nomor ID pelanggan' },
            { name: 'alamat', label: 'Alamat / Lokasi', type: 'textarea', placeholder: 'Ketik alamat / titik gangguan, atau tempel sharelok' },
            { name: 'layanan', label: 'Maintenance', type: 'text', chips: ['PPPoE'], placeholder: 'Jenis layanan, contoh: PPPoE' },
            { name: 'jenisKerusakan', section: 'Kerusakan', label: 'Jenis Kerusakan', type: 'checks', options: ['Kabel FO', 'Pigtail', 'Adaptor / Power Supply', 'Router / ONT', 'Adapter', 'Konektor / Fast Connector', 'Port ODP', 'Jalur Distribusi'] },
            { name: 'penyebabKerusakan', label: 'Detail Penyebab Kerusakan', type: 'checks', options: ['Kabel FO putus', 'Kabel FO tertekuk (Bending)', 'Kabel FO tertarik / tertimpa', 'Pigtail rusak', 'Konektor kotor / longgar', 'Adaptor mati / tegangan tidak normal', 'Router / ONT mati', 'Router / ONT hang', 'Port perangkat rusak', 'Redaman tinggi', 'Gangguan konfigurasi', 'Gangguan jalur distribusi', 'Faktor alam / cuaca', 'Faktor pelanggan'] },
            { name: 'detailPenyebab', label: 'Keterangan Penyebab', type: 'textarea', placeholder: 'Jelaskan penyebab kerusakan' },
            { name: 'redaman', section: 'Redaman', label: 'Redaman / Sinyal TX/RX', type: 'text', placeholder: 'Nilai redaman' },
            { name: 'tx', label: 'TX', type: 'text' },
            { name: 'rx', label: 'RX', type: 'text' },
            { name: 'masalah', section: 'Hasil', label: 'Masalah yang Ditemukan', type: 'textarea', placeholder: 'Masalah di lapangan' },
            { name: 'tindakan', label: 'Tindakan yang Dilakukan', type: 'textarea', placeholder: 'Tindakan perbaikan' },
            { name: 'material', label: 'Material', type: 'textarea', placeholder: 'Material yang dipakai' }
          ]
        },
        dist: {
          key: 'dist',
          label: 'Distribusi',
          subtitle: 'Tarik kabel, pasang ODP/ODC, splicing closure, dan validasi/labeling.',
          btnClass: 'btn-dist',
          badgeClass: 'badge-dist',
          iconSvg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" /></svg>',
          fields: [
            { name: 'teknisi', label: 'Nama Teknisi', type: 'text', required: true, placeholder: 'Nama teknisi' },
            { name: 'tanggal', label: 'Tanggal Pekerjaan', type: 'date', required: true },
            { name: 'jamMulai', label: 'Jam Mulai', type: 'time', plain: true },
            { name: 'jamSelesai', label: 'Jam Selesai', type: 'time', plain: true },
            { name: 'alamat', label: 'Lokasi Pekerjaan', type: 'textarea', required: true, placeholder: 'Ketik lokasi, atau tempel sharelok' },
            { name: 'jenisPekerjaan', label: 'Jenis Pekerjaan', type: 'text', value: 'DISTRIBUSI' },
            { name: 'pekerjaan', label: 'Pilihan Pekerjaan', type: 'checks', options: ['Pemeriksaan Jalur Distribusi', 'Perbaikan Kabel', 'Instalasi Perangkat Distribusi', 'Penggantian Perangkat'] },
            { name: 'deskripsi', label: 'Deskripsi Pekerjaan yang Dilakukan', type: 'textarea' },
            { name: 'masalah', label: 'Masalah yang Ditemukan (Jika Ada)', type: 'textarea' },
            { name: 'tindakanList', label: 'Tindakan yang Dilakukan', type: 'checks', options: ['Perbaikan Kabel', 'Penggantian Perangkat', 'Instalasi Baru', 'Pembersihan Jalur'] },
            { name: 'statusAkhir', label: 'Status Setelah Pekerjaan', type: 'checks', single: true, noOther: true, value: 'Jalur Distribusi Berfungsi Normal', options: ['Jalur Distribusi Berfungsi Normal', 'Masalah Belum Teratasi'] },
            { name: 'alasan', label: 'Alasan Jika Belum Teratasi', type: 'text' },
            { name: 'catatan', label: 'Catatan Tambahan', type: 'textarea' }
          ]
        },
        cctv: {
          key: 'cctv',
          label: 'CCTV / BAST',
          subtitle: 'Instalasi CCTV, konfigurasi, uji fungsi, dan berita acara serah terima. Kredensial hanya tersedia sementara di tab ini dan tidak disimpan.',
          btnClass: 'btn-cctv',
          badgeClass: 'badge-cctv',
          iconSvg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 10l5-3v10l-5-3M4 6h9a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2z" /></svg>',
          fields: buildCctvFields()
        }
      };

      const state = {
        reports: [],
        secrets: {},
        allowedCategory: null,
        selectedReportIds: new Set(),
        activeForm: 'home',
        editingId: null,
        photos: [],
        customFields: [],
        devFilter: 'all',
        devView: 'cards',
        devSearch: '',
        lbPhotos: [],
        lbIndex: 0,
        confirmCb: null,
        toastTimer: null,
        gpsFallbackTimer: null
      };

      const $ = (id) => document.getElementById(id);

      function escapeHtml(str) {
        return String(str ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function stripSecretFields(report) {
        const fields = FORMS[report?.category]?.fields || [];
        const secretNames = fields.filter((field) => field.secret).map((field) => field.name);
        if (!secretNames.length || !report?.data || typeof report.data !== 'object' || Array.isArray(report.data)) return report;
        const data = { ...report.data };
        secretNames.forEach((name) => { delete data[name]; });
        return { ...report, data };
      }

      function nowLocalDateTime() {
        const d = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }

      function formatDateTimeDisplay(val) {
        if (!val) return '-';
        try {
          const d = new Date(val);
          if (Number.isNaN(d.getTime())) return val;
          return d.toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          });
        } catch {
          return val;
        }
      }

      function fieldValue(f, raw) {
        if (!raw) return '';
        if (f.type === 'datetime') return formatDateTimeDisplay(raw);
        if (f.type === 'date') {
          if (!f.long) return raw.split('-').reverse().join('-');
          return new Date(`${raw}T00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();
        }
        if (f.type === 'time') return f.plain ? raw : `${raw.replace(':', '.')} WIB`;
        return raw;
      }

      function reportFieldRaw(report, field) {
        if (field.secret) return '';
        const data = report?.data || {};
        const current = data[field.name];
        if (current !== undefined && current !== '') return current;
        if (report?.category !== 'psb') return current || '';
        if (field.name === 'redamanOdp') return data.redaman || '';
        if (field.name === 'paketBerlangganan') {
          return (report.customFields || []).find((item) => item.label === 'Paket')?.value || '';
        }
        if (field.name === 'statusPemasangan') {
          return ({
            Selesai: 'Aktif / Normal',
            Pending: 'Belum Aktif',
            Monitoring: 'Monitoring'
          })[data.status] || data.status || '';
        }
        return '';
      }

      function formatWhatsAppPsb(report) {
        const fields = FORMS.psb.fields;
        const field = (name) => fields.find((item) => item.name === name);
        const v = (name, fallback = '') => {
          const raw = report.data?.[name] || fallback;
          const definition = field(name);
          return definition ? fieldValue(definition, raw) : String(raw || '');
        };
        const checklist = (name) => {
          const definition = field(name);
          const picked = String(report.data?.[name] || '').split('\n').filter(Boolean);
          const extra = picked
            .filter((item) => item.startsWith('Lainnya: '))
            .map((item) => item.slice(9));
          const unknown = picked.filter((item) =>
            !definition.options.includes(item) && item !== 'Lainnya' && !item.startsWith('Lainnya: ')
          );
          const lines = definition.options.map((option) =>
            `[${picked.includes(option) ? '✅' : ' '}] ${option}`
          );
          const other = [...extra, ...unknown].join(', ');
          const otherSelected = other || picked.includes('Lainnya');
          lines.push(`[${otherSelected ? '✅' : ' '}] Lainnya:${other ? ` ${other}` : ''}`);
          return lines;
        };
        const status = report.data?.statusPemasangan || ({
          Selesai: 'Aktif / Normal',
          Pending: 'Belum Aktif',
          Monitoring: 'Monitoring'
        })[report.data?.status] || '';
        const statusLines = field('statusPemasangan').options.map((option) =>
          `[${status === option ? '✅' : ' '}] ${option}`
        );
        const password = v('password');
        const title = psbReportTitle(report);
        const lines = [
          title,
          '',
          `Nama Teknisi: ${v('teknisi')}`,
          `Tanggal Pemasangan: ${v('tanggal')}`,
          `Jam Mulai: ${v('jamMulai')}`,
          `Jam Selesai: ${v('jamSelesai')}`,
          `Nama Pelanggan: ${v('namaPelanggan')}`,
          `ID Pelanggan: ${v('idPelanggan')}`,
          `Alamat / Lokasi: ${v('alamat')}`,
          `Paket Berlangganan: ${v('paketBerlangganan', (report.customFields || []).find((item) => item.label === 'Paket')?.value)}`,
          `POP Terkait: ${v('popTerkait')}`,
          `ODP: ${v('odp')}`,
          '',
          'DETAIL INSTALASI',
          `Panjang Tarikan Kabel FO: ${v('panjangTarikanKabel')}`,
          `Jenis Kabel: ${v('jenisKabel')}`,
          `Jalur Instalasi: ${v('jalurInstalasi')}`,
          '',
          'REDAMAN / SINYAL TX/RX',
          `Redaman ODP: ${v('redamanOdp', report.data?.redaman)}`,
          `Redaman di Router: ${v('redamanRouter')}`,
          '',
          'PERANGKAT YANG DIPASANG',
          ...checklist('perangkat'),
          '',
          'HASIL PEKERJAAN',
          `User Management: ${v('username')}`,
          `Password: ${state.showPassword || !password ? password : '(disembunyikan)'}`,
          `Download: ${v('speedtestDownload')}`,
          `Upload: ${v('speedtestUpload')}`,
          ...(!report.data?.speedtestDownload && !report.data?.speedtestUpload && report.data?.speedtest
            ? [`Hasil Speedtest (data lama): ${report.data.speedtest}`] : []),
          '',
          'STATUS PEMASANGAN',
          ...statusLines
        ];
        const p = parseCoordsFromText(report.gps);
        if (p && !/https?:\/\//.test(v('alamat'))) lines.push(`Lokasi: https://www.google.com/maps?q=${p.lat},${p.lng}`);
        (report.customFields || []).forEach((c) => lines.push(`${c.label || 'Info'}: ${c.value || '-'}`));
        return lines.join('\n');
      }

      function psbReportTitle(report) {
        const workType = String(report.data?.jenisPekerjaan || '').toUpperCase();
        return ['MIG', 'DISM'].includes(workType)
          ? `LAPORAN PEKERJAAN ${workType}`
          : 'LAPORAN PEMASANGAN BARU';
      }

      function formatWhatsAppMnt(report) {
        const fields = FORMS.mnt.fields;
        const field = (name) => fields.find((f) => f.name === name);
        const v = (name) => fieldValue(field(name), report.data?.[name] || '');
        const checklist = (name) => {
          const raw = report.data?.[name];
          const picked = Array.isArray(raw) ? raw : String(raw || '').split('\n');
          const other = picked.find((x) => x.startsWith('Lainnya: '));
          return [
            ...field(name).options.map((o) => `${picked.includes(o) ? '✅' : '☐'} ${o}`),
            other ? `✅ ${other}` : '☐ Lainnya:'
          ];
        };
        const bar = '━━━━━━━━━━━━━━━━━━';
        const p = parseCoordsFromText(report.gps);
        const lines = [
          'Laporan MAINTENANCE', '', bar, '',
          'Data Teknisi', '',
          `Nama Teknisi: ${v('teknisi')}`,
          `Tanggal Maintenance: ${v('tanggal')}`,
          `Jam Mulai: ${v('jamMulai')}`,
          `Jam Selesai: ${v('jamSelesai')}`, '',
          'Data Pelanggan', '',
          `Nama Pelanggan: ${v('namaPelanggan')}`,
          `ID Pelanggan: ${v('idPelanggan')}`,
          `Alamat / Lokasi: ${v('alamat')}`
        ];
        if (p && !/https?:\/\//.test(v('alamat'))) lines.push(`Sharelok: https://www.google.com/maps?q=${p.lat},${p.lng}`);
        lines.push(
          `Maintenance: ${v('layanan')}`, '', bar, '',
          'Jenis Kerusakan', '', ...checklist('jenisKerusakan'), '', bar, '',
          'Detail Penyebab Kerusakan', '', ...checklist('penyebabKerusakan'), '',
          `Detail Penyebab Kerusakan: ${v('detailPenyebab')}`, '',
          `Redaman / Sinyal TX/RX: ${v('redaman')}`,
          `TX: ${v('tx')}`,
          `RX: ${v('rx')}`, '', bar, '',
          `Masalah yang Ditemukan: ${v('masalah')}`, '',
          `Tindakan yang Dilakukan: ${v('tindakan')}`, '',
          `Material : ${v('material')}`
        );
        (report.customFields || []).forEach((c) => lines.push(`${c.label || 'Info'}: ${c.value || '-'}`));
        return lines.join('\n');
      }

      // Daftar centang: nilainya disimpan sebagai teks, satu pilihan per baris
      function buildChecks(f, value) {
        const box = document.createElement('div');
        box.className = 'checks';
        const store = document.createElement('textarea');
        store.id = `f_${f.name}`;
        store.className = 'hidden';
        store.value = String(value ?? '');
        const picked = store.value.split('\n').filter(Boolean);
        const other = document.createElement('input');
        other.type = 'text';
        other.className = 'input';
        other.placeholder = 'Lainnya (tulis di sini)';
        const otherValues = picked
          .filter((item) => item.startsWith('Lainnya: '))
          .map((item) => item.slice(9));
        const unrecognized = picked.filter((item) =>
          !f.options.includes(item) && item !== 'Lainnya' && !item.startsWith('Lainnya: ')
        );
        other.value = [...otherValues, ...unrecognized].join(', ');
        let otherCheck = null;
        let otherCheckLabel = null;
        if (f.otherCheckbox) {
          otherCheckLabel = document.createElement('label');
          otherCheck = document.createElement('input');
          otherCheck.type = 'checkbox';
          otherCheck.dataset.otherOption = 'true';
          otherCheck.checked = picked.includes('Lainnya') || otherValues.length > 0 || unrecognized.length > 0;
          otherCheckLabel.append(otherCheck, 'Lainnya');
        }
        const sync = () => {
          const list = [...box.querySelectorAll('input[type="checkbox"]:checked')]
            .filter((checkbox) => checkbox !== otherCheck)
            .map((checkbox) => checkbox.value);
          if (f.otherCheckbox) {
            if (otherCheck.checked) list.push(other.value.trim() ? `Lainnya: ${other.value.trim()}` : 'Lainnya');
          } else if (other.value.trim()) {
            list.push(`Lainnya: ${other.value.trim()}`);
          }
          store.value = list.join('\n');
        };
        f.options.forEach((opt) => {
          const label = document.createElement('label');
          const check = document.createElement('input');
          check.type = 'checkbox';
          check.value = opt;
          check.checked = picked.includes(opt);
          check.addEventListener('change', () => {
            if (f.single && check.checked) {
              box.querySelectorAll('input[type="checkbox"]').forEach((c) => { c.checked = c === check; });
            }
            sync();
          });
          label.append(check, opt);
          box.appendChild(label);
        });
        if (otherCheckLabel) box.appendChild(otherCheckLabel);
        other.addEventListener('input', () => {
          if (f.otherCheckbox && other.value.trim()) otherCheck.checked = true;
          sync();
        });
        if (otherCheck) {
          otherCheck.addEventListener('change', () => {
            if (!otherCheck.checked) other.value = '';
            sync();
          });
        }
        if (!f.noOther) box.append(other);
        box.append(store);
        return box;
      }

      function polaSvg(sequence, size) {
        const xy = (number) => [20 + ((number - 1) % 3) * 40, 20 + Math.floor((number - 1) / 3) * 40];
        const arrows = sequence.slice(1).map((number, index) => {
          const [x1, y1] = xy(sequence[index]);
          const [x2, y2] = xy(number);
          const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
          const length = Math.hypot(x2 - x1, y2 - y1);
          return `<g transform="translate(${x1} ${y1}) rotate(${angle})"><path d="M12 0H${length - 17}" stroke="#123f70" stroke-width="2.5" fill="none"/><path d="M${length - 12} 0l-8 -5v10z" fill="#123f70"/></g>`;
        }).join('');
        const dots = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => {
          const [x, y] = xy(number);
          const order = sequence.indexOf(number) + 1;
          return `<g data-n="${number}" role="button" tabindex="0" aria-label="Titik ${number}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="12" fill="${order ? '#123f70' : '#fff'}" stroke="#334155" stroke-width="1.5"/>${order ? `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${order}</text>` : ''}</g>`;
        }).join('');
        return `<svg viewBox="0 0 120 120" width="${size}" height="${size}">${arrows}${dots}</svg>`;
      }

      const parsePola = (value) => [...new Set((String(value || '').match(/[1-9]/g) || []).map(Number))];

      function buildPola(field, value) {
        const wrap = document.createElement('div');
        const store = document.createElement('input');
        store.type = 'hidden';
        store.id = `f_${field.name}`;
        const pad = document.createElement('div');
        const tools = document.createElement('div');
        tools.className = 'loc-tools';
        let sequence = parsePola(value);
        const draw = () => {
          store.value = sequence.join('-');
          pad.innerHTML = polaSvg(sequence, 200);
        };
        const pick = (event) => {
          const number = Number(event.target.closest('[data-n]')?.dataset.n);
          if (!number || sequence.includes(number)) return;
          sequence.push(number);
          draw();
        };
        pad.addEventListener('click', pick);
        pad.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          pick(event);
        });
        [['Hapus Titik Terakhir', () => sequence.pop()], ['Ulangi', () => { sequence = []; }]].forEach(([label, action]) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'btn btn-outline btn-sm';
          button.textContent = label;
          button.addEventListener('click', () => { action(); draw(); });
          tools.appendChild(button);
        });
        const hint = document.createElement('span');
        hint.className = 'field-hint';
        hint.textContent = 'Ketuk titik sesuai urutan pola. Kosongkan jika ingin ditandai manual di kertas.';
        draw();
        wrap.append(pad, tools, hint, store);
        return wrap;
      }

      // Laporan PSB versi lama dipindahkan ke kolom baru agar isinya tidak hilang
      function upgradeReport(r) {
        const d = r?.data;
        if (d && r.category === 'mnt' && 'tanggalJam' in d) return upgradeMaintenance(r);
        if (d && r.category === 'dist' && 'tanggalJam' in d) return upgradeDistribusi(r);
        if (!d || r.category !== 'psb' || !('tanggalJam' in d)) return r;
        const { tanggalJam, noOrder, noTelp, odpRedaman, snMaterial, ...rest } = d;
        const [tanggal = '', jam = ''] = String(tanggalJam).split('T');
        const extra = [['No. Order / Tiket', noOrder], ['No. Telepon / HP', noTelp]]
          .filter(([, value]) => value)
          .map(([label, value]) => ({ label, value }));
        return {
          ...r,
          data: { ...rest, tanggal, jamMulai: jam, odp: odpRedaman || '', perangkat: snMaterial || '' },
          customFields: [...(r.customFields || []), ...extra]
        };
      }

      function upgradeMaintenance(r) {
        const { tanggalJam, odpRedaman, penyebab, jenisMaintenance, noTiket, status, catatan, ...rest } = r.data;
        const [tanggal = '', jam = ''] = String(tanggalJam).split('T');
        const extra = [['Jenis Maintenance', jenisMaintenance], ['No. Tiket', noTiket], ['Status', status], ['Catatan', catatan]]
          .filter(([, value]) => value)
          .map(([label, value]) => ({ label, value }));
        return {
          ...r,
          data: { ...rest, tanggal, jamMulai: jam, redaman: odpRedaman || '', detailPenyebab: penyebab || '' },
          customFields: [...(r.customFields || []), ...extra]
        };
      }

      function upgradeDistribusi(r) {
        const { tanggalJam, area, jenisPekerjaan, idPerangkat, panjangCore, redamanOpm, material, status, ...rest } = r.data;
        const [tanggal = '', jam = ''] = String(tanggalJam).split('T');
        const extra = [['Pekerjaan', jenisPekerjaan], ['ID Perangkat', idPerangkat], ['Panjang / Core', panjangCore],
          ['Redaman OPM', redamanOpm], ['Material', material], ['Status', status]]
          .filter(([, value]) => value)
          .map(([label, value]) => ({ label, value }));
        return {
          ...r,
          data: { ...rest, tanggal, jamMulai: jam, alamat: area || '', jenisPekerjaan: 'DISTRIBUSI' },
          customFields: [...(r.customFields || []), ...extra]
        };
      }

      function formatWhatsAppDist(report) {
        const fields = FORMS.dist.fields;
        const field = (name) => fields.find((f) => f.name === name);
        const v = (name) => fieldValue(field(name), report.data?.[name] || '');
        // Setiap pilihan diberi jarak satu baris, sesuai format lapangan
        const checklist = (name) => {
          const raw = report.data?.[name];
          const picked = Array.isArray(raw) ? raw : String(raw || '').split('\n');
          const other = picked.find((x) => x.startsWith('Lainnya: '));
          const lines = field(name).options.map((o) =>
            `[${picked.includes(o) ? '✅' : ' '}] ${o}`
          );
          if (!field(name).noOther) {
            lines.push(other ? `[✅] ${other}` : '[ ] Lainnya:');
          }
          return lines.flatMap((line) => [line, '']);
        };
        const status = v('statusAkhir');
        const p = parseCoordsFromText(report.gps);
        const lines = [
          'Laporan Pekerjaan Jalur Distribusi – Bestari Network', '',
          `Nama Teknisi: ${v('teknisi')}`,
          `Tanggal Pekerjaan: ${v('tanggal')}`,
          `Jam Mulai: ${v('jamMulai')}`,
          `Jam Selesai: ${v('jamSelesai')}`,
          `Lokasi Pekerjaan: ${v('alamat')}`
        ];
        if (p && !/https?:\/\//.test(v('alamat'))) lines.push(`Sharelok: https://www.google.com/maps?q=${p.lat},${p.lng}`);
        lines.push(
          `Jenis Pekerjaan: ${v('jenisPekerjaan')}`, '',
          ...checklist('pekerjaan'), '',
          `Deskripsi Pekerjaan yang Dilakukan: ${v('deskripsi')}`, '',
          `Masalah yang Ditemukan (Jika Ada): ${v('masalah')}`, '',
          'Tindakan yang Dilakukan:', '',
          ...checklist('tindakanList'), '',
          'Status Setelah Pekerjaan:', '',
          `[${status === 'Jalur Distribusi Berfungsi Normal' ? '✅' : ' '}] Jalur Distribusi Berfungsi Normal`, '',
          `[${status === 'Masalah Belum Teratasi' ? '✅' : ' '}] Masalah Belum Teratasi (Alasan: ${v('alasan')})`, '', '',
          `Catatan Tambahan: ${v('catatan')}`
        );
        (report.customFields || []).forEach((c) => lines.push(`${c.label || 'Info'}: ${c.value || '-'}`));
        return lines.join('\n');
      }

      function generateId() {
        return 'RPT-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      }

      function formatBytes(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
      }

      function getReportLocation(report) {
        if (!report) return '';
        if (report.category === 'psb') return report.data?.alamat || '';
        if (report.category === 'mnt') return report.data?.alamat || '';
        if (report.category === 'dist') return report.data?.alamat || '';
        if (report.category === 'cctv') return report.data?.alamat || '';
        return '';
      }

      function getReportDisplayLabel(report) {
        const location = getReportLocation(report).trim();
        return location || report.id || '-';
      }

      function showToast(msg, type = 'info', duration = 2800) {
        const el = $('toast');
        el.textContent = msg;
        el.className = 'toast show' + (type === 'error' ? ' error' : type === 'success' ? ' success' : '');
        clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(() => el.classList.remove('show'), duration);
      }

      const LOCAL_STORAGE_KEY = 'laporan-pekerjaan-local-v1';
      const LOCAL_REPORT_BACKUP_KEY = 'laporan-pekerjaan-pre-cloud-backup-v1';
      const LOCAL_ACCOUNT_KEY = 'laporan-pekerjaan-account-v1';
      const LOCAL_SESSION_KEY = 'laporan-pekerjaan-session-v1';
      const AUTH_SESSION_KEY = 'laporan-supabase-session-v1';
      const SUPABASE_URL = 'https://wygxvmxemzxhodwfhohk.supabase.co';
      const SUPABASE_ANON_KEY = 'sb_publishable_KPRaZ8RTXM7Pfmn7_5AE6A_kJdId0l-';

      function getLocalReports() {
        if (state.user) return state.reports;
        try {
          const data = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
          return Array.isArray(data) ? data : [];
        } catch {
          return [];
        }
      }

      function readAuthSession() {
        try {
          const session = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null');
          return session && session.access_token && session.refresh_token ? session : null;
        } catch {
          return null;
        }
      }

      function saveAuthSession(session) {
        const saved = {
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          expires_at: session.expires_at || Math.floor(Date.now() / 1000) + Number(session.expires_in || 3600)
        };
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(saved));
        return saved;
      }

      function clearAuthSession() {
        localStorage.removeItem(AUTH_SESSION_KEY);
      }

      function clearLegacyLocalCredentials() {
        localStorage.removeItem(LOCAL_ACCOUNT_KEY);
        localStorage.removeItem(LOCAL_SESSION_KEY);
      }

      function supabaseErrorMessage(data, fallback) {
        return data?.msg || data?.message || data?.error_description || data?.error || fallback;
      }

      async function refreshAuthSession(session) {
        const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
          method: 'POST',
          headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: session.refresh_token })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.access_token || !data.refresh_token) {
          clearAuthSession();
          return null;
        }
        return saveAuthSession(data);
      }

      async function getValidAuthSession() {
        const session = readAuthSession();
        if (!session) return null;
        if (Number(session.expires_at) > Math.floor(Date.now() / 1000) + 60) return session;
        return refreshAuthSession(session);
      }

      async function authRequest(path, options = {}, session = null) {
        const headers = { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json', ...(options.headers || {}) };
        if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
        const response = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
          ...options,
          headers,
          body: options.body === undefined ? undefined : JSON.stringify(options.body)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const error = new Error(supabaseErrorMessage(data, `Autentikasi gagal (${response.status}).`));
          error.status = response.status;
          throw error;
        }
        return data;
      }

      async function cloudRequest(path, options = {}) {
        let session = await getValidAuthSession();
        if (!session) throw new Error('Sesi login berakhir. Silakan masuk kembali.');
        const send = async (activeSession) => {
          const headers = {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${activeSession.access_token}`,
            'Content-Type': 'application/json',
            ...(options.headers || {})
          };
          return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
            ...options,
            headers,
            body: options.body === undefined ? undefined : JSON.stringify(options.body)
          });
        };
        let response = await send(session);
        if (response.status === 401) {
          session = await refreshAuthSession(session);
          if (session) response = await send(session);
        }
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(supabaseErrorMessage(data, `Permintaan cloud gagal (${response.status}).`));
        return data;
      }

      async function cloudProfile(session) {
        const response = await fetch(
          `${SUPABASE_URL}/rest/v1/user_profiles?select=user_id,username,name,role,dashboard,active&user_id=eq.${encodeURIComponent(session.user.id)}&limit=1`,
          {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${session.access_token}`
            }
          }
        );
        const rows = await response.json().catch(() => []);
        if (!response.ok) {
          const error = new Error(supabaseErrorMessage(rows, `Profil gagal dimuat (${response.status}).`));
          error.status = response.status;
          throw error;
        }
        const profile = rows[0];
        if (!profile || !profile.active) {
          const error = new Error('Akun belum diaktifkan oleh admin.');
          error.status = 403;
          throw error;
        }
        return {
          id: profile.user_id,
          username: profile.username,
          name: profile.name,
          role: profile.role,
          dashboard: profile.dashboard,
          active: profile.active,
          mustChange: false
        };
      }

      async function supabaseLogin(username, password) {
        const normalized = String(username || '').trim().toLowerCase();
        if (!/^[a-z0-9._-]{3,30}$/.test(normalized)) throw new Error('Username atau kata sandi salah.');
        const session = await authRequest('token?grant_type=password', {
          method: 'POST',
          body: { email: `${normalized}@auth.laporan.invalid`, password }
        });
        const saved = saveAuthSession(session);
        try {
          const user = await cloudProfile({ ...saved, user: session.user });
          clearLegacyLocalCredentials();
          await migrateLegacyLocalReports(user);
          return user;
        } catch (error) {
          clearAuthSession();
          throw error;
        }
      }

      async function syncCloudState() {
        const session = await getValidAuthSession();
        if (!session) {
          updateCloudSyncStatus('Masuk untuk sinkronisasi');
          return false;
        }
        try {
          const current = await authRequest('user', { method: 'GET' }, session);
          const user = await cloudProfile({ ...session, user: current });
          await migrateLegacyLocalReports(user);
          clearLegacyLocalCredentials();
          if (!state.user || state.user.id !== user.id) applyUser(user);
          else await refreshReports();
          updateCloudSyncStatus('Sinkron cloud aktif');
          return true;
        } catch (error) {
          if (error.status === 401 || error.status === 403) clearAuthSession();
          updateCloudSyncStatus('Cloud belum terhubung');
          throw error;
        }
      }

      async function migrateLegacyLocalReports(user) {
        const marker = `laporan-cloud-migrated-v1:${user.id}`;
        if (localStorage.getItem(marker)) return;
        let legacyReports = [];
        try {
          let backup = localStorage.getItem(LOCAL_REPORT_BACKUP_KEY);
          if (backup === null) {
            backup = localStorage.getItem(LOCAL_STORAGE_KEY) || '[]';
            localStorage.setItem(LOCAL_REPORT_BACKUP_KEY, backup);
          }
          const parsed = JSON.parse(backup);
          if (Array.isArray(parsed)) legacyReports = parsed;
        } catch {
          throw new Error('Data laporan lokal lama tidak dapat dibaca; migrasi dihentikan.');
        }
        const allowed = legacyReports.filter((report) =>
          ['psb', 'mnt', 'dist', 'cctv'].includes(report.category) &&
          (user.role === 'admin' || report.category === user.dashboard || (user.dashboard === 'all' && report.category !== 'cctv'))
        );
        const rows = allowed.map((report) => {
          const id = report.id || generateId();
          const now = new Date().toISOString();
          const saved = stripSecretFields({
            ...report,
            id,
            createdAt: report.createdAt || now,
            updatedAt: report.updatedAt || now,
            owner: report.owner || user.name
          });
          return { id, category: saved.category, report: saved };
        });
        for (let offset = 0; offset < rows.length; offset += 5) {
          await cloudRequest('reports?on_conflict=id', {
            method: 'POST',
            headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
            body: rows.slice(offset, offset + 5)
          });
        }
        localStorage.setItem(marker, 'done');
        if (user.role === 'admin') {
          localStorage.removeItem(LOCAL_REPORT_BACKUP_KEY);
        } else {
          const pendingReports = legacyReports.filter((report) =>
            ['psb', 'mnt', 'dist', 'cctv'].includes(report.category) && report.category !== user.dashboard && !(user.dashboard === 'all' && report.category !== 'cctv')
          );
          if (pendingReports.length) {
            localStorage.setItem(LOCAL_REPORT_BACKUP_KEY, JSON.stringify(pendingReports));
          } else {
            localStorage.removeItem(LOCAL_REPORT_BACKUP_KEY);
          }
        }
      }

      function updateCloudSyncStatus(message) {
        const el = $('cloudSyncStatus');
        if (el) el.textContent = message;
      }

      function deduplicateLocalReports(reports) {
        const seen = new Set();
        return reports.filter((report) => {
          const sheet = (report.customFields || []).find((item) => item.label === 'Sheet')?.value || '';
          const excelNo = (report.customFields || []).find((item) => item.label === 'Nomor Excel')?.value || '';
          const key = sheet && excelNo
            ? `xlsx:${sheet}:${excelNo}`
            : `${report.category}:${report.createdAt || ''}:${report.data?.namaPelanggan || ''}:${report.data?.tanggal || ''}:${report.data?.alamat || ''}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      }

      async function manageCloudUsers(body) {
        const session = await getValidAuthSession();
        if (!session) throw new Error('Silakan masuk kembali.');
        const response = await fetch(`${SUPABASE_URL}/functions/v1/manage-users`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(supabaseErrorMessage(data, `Pengelolaan akun gagal (${response.status}).`));
        return data;
      }

      async function secureCloudApi(method, url, body) {
        if (url === 'me') {
          const session = await getValidAuthSession();
          if (!session) {
            const error = new Error('Silakan masuk.');
            error.status = 401;
            throw error;
          }
          try {
            const authUser = await authRequest('user', { method: 'GET' }, session);
            const user = await cloudProfile({ ...session, user: authUser });
            clearLegacyLocalCredentials();
            await migrateLegacyLocalReports(user);
            return user;
          } catch (error) {
            if (error.status === 401 || error.status === 403) clearAuthSession();
            throw error;
          }
        }
        if (url === 'login') {
          return supabaseLogin(body.username, body.password);
        }
        if (url === 'logout') {
          const session = await getValidAuthSession();
          if (session) {
            try { await authRequest('logout', { method: 'POST' }, session); } finally { clearAuthSession(); }
          } else {
            clearAuthSession();
          }
          return {};
        }
        if (url === 'password') {
          if (state.user?.role !== 'admin') throw new Error('Hanya admin yang dapat mengganti sandi.');
          if (!body.old || !body.new || body.new.length < 10 || body.new === body.old) {
            throw new Error('Sandi baru minimal 10 karakter dan harus berbeda.');
          }
          const renewedUser = await supabaseLogin(state.user.username, body.old);
          if (renewedUser.id !== state.user.id) throw new Error('Akun tidak cocok.');
          const session = await getValidAuthSession();
          await authRequest('user', { method: 'PUT', body: { password: body.new } }, session);
          return {};
        }
        if (url === 'users' && method === 'GET') return manageCloudUsers({ action: 'list' });
        if (url === 'users' && method === 'POST') {
          return manageCloudUsers({
            action: 'create',
            username: body.username,
            name: body.name,
            password: body.password,
            dashboard: body.dashboard
          });
        }
        if (url.startsWith('users/') && method === 'PUT') {
          return manageCloudUsers({ ...body, id: decodeURIComponent(url.slice('users/'.length)) });
        }
        if (url === 'reports' && method === 'GET') {
          // Supabase membatasi 1000 baris per permintaan, jadi diambil bertahap
          const rows = [];
          for (let offset = 0; ; offset += 1000) {
            const page = await cloudRequest(`reports?select=report&order=created_at.desc,id.desc&limit=1000&offset=${offset}`);
            rows.push(...page);
            if (page.length < 1000) break;
          }
          const reports = rows.map((row) => row.report)
            .filter((report) => report && typeof report === 'object')
            .map(stripSecretFields);
          state.reports = reports;
          try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(reports));
          } catch {
            // penyimpanan browser penuh, data tetap tampil dari cloud
          }
          return reports;
        }
        if (url === 'reports' && method === 'POST') {
          const now = new Date().toISOString();
          const saved = {
            ...stripSecretFields(body),
            id: body.id || generateId(),
            createdAt: body.createdAt || now,
            updatedAt: now,
            owner: state.user?.name || 'Pengguna'
          };
          await cloudRequest('reports', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: { id: saved.id, category: saved.category, report: saved }
          });
          return saved;
        }
        if (url === 'reports/batch' && method === 'POST') {
          const reports = Array.isArray(body.reports) ? body.reports : [];
          if (!reports.length) return [];
          const rows = reports.map((report) => {
            const id = report.id || generateId();
            const saved = { ...stripSecretFields(report), id, owner: state.user?.name || 'Pengguna' };
            return { id, category: saved.category, report: saved };
          });
          await cloudRequest('reports?on_conflict=id', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: rows
          });
          return rows.map((row) => row.report);
        }
        if (url.startsWith('reports/')) {
          const id = decodeURIComponent(url.slice('reports/'.length));
          const filter = `id=eq.${encodeURIComponent(id)}`;
          if (method === 'DELETE') {
            await cloudRequest(`reports?${filter}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
            return {};
          }
          if (method === 'PUT') {
            const rows = await cloudRequest(`reports?select=report&${filter}&limit=1`);
            if (!rows.length) throw new Error('Laporan tidak ditemukan atau akses ditolak.');
            const now = new Date().toISOString();
            const saved = {
              ...stripSecretFields(body),
              id,
              createdAt: rows[0].report.createdAt || now,
              updatedAt: now,
              owner: state.user?.name || 'Pengguna'
            };
            await cloudRequest(`reports?${filter}`, {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: { category: saved.category, report: saved, updated_at: now }
            });
            return saved;
          }
        }
        throw new Error('Permintaan tidak didukung.');
      }

      async function api(method, url, body) {
        return secureCloudApi(method, url, body || {});
      }

      const report_error = (err) => showToast(err.message, 'error', 4500);

      async function refreshReports() {
        state.reports = await api('GET', 'reports');
        updateCloudSyncStatus('Sinkron cloud aktif');
        updateHomeSummary();
        if (!$('devPanel').classList.contains('hidden')) renderDevPanel();
      }

      async function deleteReport(id) {
        try {
          if (!state.user || state.user.role !== 'admin') {
            throw new Error('Hanya admin yang boleh menghapus laporan.');
          }
          await api('DELETE', 'reports/' + encodeURIComponent(id));
          delete state.secrets[id];
          await refreshReports();
          showToast('Laporan dihapus.', 'success');
        } catch (err) { report_error(err); }
      }

      async function deleteSelectedReports() {
        const ids = [...state.selectedReportIds];
        if (!ids.length) {
          showToast('Pilih minimal satu laporan.', 'error');
          return;
        }
        openConfirm(
          'Hapus Laporan Terpilih',
          `Hapus ${ids.length} laporan yang dipilih? Tindakan ini tidak bisa dibatalkan.`,
          'Hapus Semua',
          async () => {
            try {
            await Promise.all(ids.map((id) => api('DELETE', 'reports/' + encodeURIComponent(id))));
              ids.forEach((id) => { delete state.secrets[id]; });
              state.selectedReportIds.clear();
              await refreshReports();
              updateBulkDeleteControls();
              showToast(`${ids.length} laporan berhasil dihapus.`, 'success');
            } catch (err) {
              report_error(err);
            }
          }
        );
      }

      function updateBulkDeleteControls() {
        if (!state.user || state.user.role !== 'admin') {
          $('bulkDeleteControls')?.classList.add('hidden');
          return;
        }
        $('bulkDeleteControls')?.classList.remove('hidden');
        const count = state.selectedReportIds.size;
        if ($('btnDeleteSelected')) {
          $('btnDeleteSelected').textContent = `Hapus Terpilih (${count})`;
          $('btnDeleteSelected').disabled = count === 0;
        }
      }

      function applyUser(user) {
        if (state.user && state.user.id !== user.id) {
          state.reports = [];
          state.secrets = {};
          navigateTo('home');
          $('devPanel').classList.add('hidden');
        }
        state.user = user;
        $('modalLogin').classList.add('hidden');
        $('whoami').textContent = `${user.name} (${user.role})`;
        document.querySelectorAll('[data-admin]').forEach((el) => el.classList.toggle('hidden', user.role !== 'admin'));
        applyDashboardAccess(user);
        updateBulkDeleteControls();
        if (user.mustChange) {
          $('btnClosePass').classList.add('hidden');
          $('modalPass').classList.remove('hidden');
        } else {
          refreshReports().catch(report_error);
        }
      }

      function applyDashboardAccess(user) {
        const isAdmin = user.role === 'admin';
        const dashboard = user.dashboard || 'psb';
        const categories = dashboard === 'all' ? ['psb', 'mnt', 'dist'] : [dashboard];
        [
          ['psb', 'navPsb', 'cardOpenPsb'],
          ['mnt', 'navMnt', 'cardOpenMnt'],
          ['dist', 'navDist', 'cardOpenDist'],
          ['cctv', 'navCctv', 'cardOpenCctv']
        ].forEach(([category, navId, cardId]) => {
          const nav = $(navId);
          const card = $(cardId);
          const allowed = !isAdmin && categories.includes(category);
          nav?.classList.toggle('hidden', !allowed);
          card?.classList.toggle('hidden', !allowed);
        });
        $('navDev')?.classList.toggle('hidden', isAdmin);
        $('navKpi')?.classList.toggle('hidden', isAdmin);
        $('navSettings')?.classList.toggle('hidden', isAdmin);
        const launcherGrid = $('technicianLauncher');
        const adminMenu = $('adminDashboardMenu');
        const intro = document.querySelector('.launcher-intro');
        const summary = $('technicianHomeSummary');
        if (isAdmin) {
          launcherGrid?.classList.add('hidden');
          adminMenu?.classList.remove('hidden');
          intro?.classList.add('hidden');
          summary?.classList.add('hidden');
          $('adminOpenKpi')?.addEventListener('click', () => {
            $('modalSettings').classList.add('hidden');
            $('modalKpi').classList.remove('hidden');
            if (!$('kpiPeriod').value) $('kpiPeriod').value = new Date().toISOString().slice(0, 7);
            renderKpi();
          });
          $('adminOpenArchive')?.addEventListener('click', () => {
            $('modalSettings').classList.add('hidden');
            $('modalKpi').classList.add('hidden');
            $('devPanel').classList.remove('hidden');
            renderDevPanel();
            refreshReports().catch(report_error);
          });
          $('adminOpenSettings')?.addEventListener('click', () => {
            $('modalKpi').classList.add('hidden');
            $('modalSettings').classList.remove('hidden');
          });
        } else {
          launcherGrid?.classList.remove('hidden');
          adminMenu?.classList.add('hidden');
          intro?.classList.remove('hidden');
          summary?.classList.remove('hidden');
        }
        if (!isAdmin) {
          state.allowedCategory = categories;
          state.devFilter = categories.length > 1 ? 'all' : categories[0];
          $('devFilterPills').querySelectorAll('.filter-pill').forEach((pill) => pill.classList.toggle('active', pill.dataset.filter === state.devFilter));
          if (state.activeForm !== 'home' && !categories.includes(state.activeForm)) {
            navigateTo('home');
          }
        } else {
          state.allowedCategory = null;
        }
      }

      async function renderUsers() {
        const users = await api('GET', 'users');
        const list = $('userList');
        list.innerHTML = '';
        users.filter((u) => u.role !== 'admin').forEach((u) => {
          const row = document.createElement('div');
          row.className = 'loc-tools';
          row.style.cssText = 'align-items:center;padding:6px 0;border-bottom:1px solid var(--border);';
          const name = document.createElement('span');
          name.style.flex = '1';
          name.textContent = `${u.name} (${u.username})${u.active ? '' : ' - nonaktif'}`;
          row.appendChild(name);
          if (u.role !== 'admin') {
            const dashboard = document.createElement('select');
            dashboard.className = 'input';
            dashboard.style.width = '190px';
            [['psb', 'PSB / MIG / DISM'], ['mnt', 'Maintenance'], ['dist', 'Distribusi'], ['cctv', 'CCTV / BAST'], ['all', 'PSB + Maintenance + Distribusi']].forEach(([value, label]) => {
              const option = document.createElement('option');
              option.value = value;
              option.textContent = label;
              dashboard.appendChild(option);
            });
            dashboard.value = u.dashboard || 'psb';
            dashboard.addEventListener('change', async () => {
              try {
                await api('PUT', 'users/' + u.id, { action: 'dashboard', dashboard: dashboard.value });
                u.dashboard = dashboard.value;
                showToast('Dashboard akun diperbarui.', 'success');
              } catch (err) { dashboard.value = u.dashboard || 'psb'; report_error(err); }
            });
            row.appendChild(dashboard);
          }
          [['Reset Sandi', 'reset'], [u.active ? 'Nonaktifkan' : 'Aktifkan', u.active ? 'disable' : 'enable']].forEach(([label, action]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn btn-outline btn-sm';
            b.textContent = label;
            b.addEventListener('click', async () => {
              try {
                let password = '';
                if (action === 'reset') {
                  password = window.prompt('Masukkan password baru teknisi (kosongkan untuk password acak):', '') || '';
                  if (password && password.length < 10) {
                    showToast('Password minimal 10 karakter.', 'error');
                    return;
                  }
                }
                showSecret(await api('PUT', 'users/' + u.id, { action, password }));
                await renderUsers();
              } catch (err) { report_error(err); }
            });
            row.appendChild(b);
          });
          list.appendChild(row);
        });
      }

      function showSecret(result) {
        const box = $('userSecret');
        box.classList.toggle('hidden', !result.password);
        if (result.password) box.textContent = `Sandi sementara ${result.username}: ${result.password} (hanya tampil sekali)`;
      }

      function copyToClipboard(text, successMsg = 'Format WA berhasil disalin!') {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          if (ok) {
            showToast(successMsg, 'success');
            return;
          }
        } catch {
          // lanjut ke Clipboard API jika tersedia
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text)
            .then(() => showToast(successMsg, 'success'))
            .catch(() => showToast('Gagal menyalin otomatis. Silakan blok & salin manual.', 'error'));
        } else {
          showToast('Clipboard diblokir di browser ini.', 'error');
        }
      }

      function openConfirm(title, message, okLabel, cb) {
        $('confirmTitle').textContent = title;
        $('confirmMessage').textContent = message;
        $('btnConfirmOk').textContent = okLabel || 'Ya, Lanjutkan';
        state.confirmCb = cb;
        $('modalConfirm').classList.remove('hidden');
      }

      function closeConfirm() {
        $('modalConfirm').classList.add('hidden');
        state.confirmCb = null;
      }

      /* =========================================================
         WIDGET GPS CANGGIH & RAMAH PREVIEW
         ========================================================= */
      function isInsideIframe() {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      }

      function parseCoordsFromText(rawText) {
        if (!rawText) return null;
        let text = String(rawText).trim();
        try { text = decodeURIComponent(text); } catch { /* biarkan apa adanya */ }
        const patterns = [
          /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
          /geo:(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
          /\/(?:search|place|dir)\/(-?\d+\.\d+),[\s+]*(-?\d+\.\d+)/,
          /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
          /[?&]q=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
          /[?&]ll=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
          /(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/
        ];
        for (const rx of patterns) {
          const m = text.match(rx);
          if (m) {
            const lat = parseFloat(m[1]);
            const lng = parseFloat(m[2]);
            if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
              return { lat, lng, formatted: `${lat.toFixed(6)}, ${lng.toFixed(6)}` };
            }
          }
        }
        return null;
      }

      function showGpsStatus(type, message, showSampleBtn = false) {
        const box = $('gpsStatusBox');
        box.className = `gps-status-box is-${type}`;
        box.innerHTML = '';

        const msgEl = document.createElement('div');
        msgEl.textContent = message;
        box.appendChild(msgEl);

        if (showSampleBtn) {
          const actions = document.createElement('div');
          actions.className = 'gps-status-actions';

          const btnSample = document.createElement('button');
          btnSample.type = 'button';
          btnSample.className = 'btn btn-outline btn-sm';
          btnSample.textContent = 'Isi Contoh (Uji Preview)';
          btnSample.addEventListener('click', () => {
            $('gpsInput').value = SAMPLE_COORDS;
            showGpsStatus('success', `Koordinat contoh diisi: ${SAMPLE_COORDS} (hanya untuk pengujian, bukan lokasi asli).`, false);
            showToast('Koordinat contoh diisi untuk pengujian.', 'success');
          });

          const note = document.createElement('span');
          note.className = 'gps-sample-note';
          note.textContent = '(hanya untuk pengujian, bukan lokasi asli)';

          actions.appendChild(btnSample);
          actions.appendChild(note);
          box.appendChild(actions);
        }

        box.classList.remove('hidden');
      }

      function hideGpsStatus() {
        const box = $('gpsStatusBox');
        box.classList.add('hidden');
        box.innerHTML = '';
      }

      function resetGpsButton() {
        const btn = $('btnCaptureGps');
        btn.disabled = false;
        btn.textContent = 'Ambil GPS';
        if (state.gpsFallbackTimer) {
          clearTimeout(state.gpsFallbackTimer);
          state.gpsFallbackTimer = null;
        }
      }

      /* =========================================================
         SHARELOK DI KOLOM ALAMAT
         ========================================================= */
      // Lebih ketat dari parseCoordsFromText supaya "Blok C 12, 5" tidak dianggap koordinat
      function findSharelok(text) {
        const link = (String(text).match(/(?:https?:\/\/|geo:)[^\s]+/i) || [])[0] || '';
        const pair = (String(text).match(/-?\d{1,2}\.\d{4,}\s*,\s*-?\d{1,3}\.\d{4,}/) || [])[0] || '';
        const isMap = /maps\.|goo\.gl|google\.[a-z.]+\/maps|^geo:/i.test(link);
        const coords = parseCoordsFromText(isMap ? link : pair);
        return { link: isMap ? link : '', coords };
      }

      function buildSharelokTools(textarea) {
        const wrap = document.createElement('div');
        const tools = document.createElement('div');
        tools.className = 'loc-tools';
        const note = document.createElement('span');
        note.className = 'field-hint';
        note.textContent = 'Sharelok: di WhatsApp buka lokasinya di Google Maps, salin link, lalu tempel di kolom ini.';

        const makeBtn = (label, fn) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn btn-outline btn-sm';
          b.textContent = label;
          b.addEventListener('click', fn);
          tools.appendChild(b);
        };

        const addLine = (line) => {
          textarea.value = (textarea.value.trim() ? textarea.value.trim() + '\n' : '') + line;
          textarea.dispatchEvent(new Event('input'));
        };

        textarea.addEventListener('input', () => {
          const found = findSharelok(textarea.value);
          if (found.coords) {
            $('gpsInput').value = found.coords.formatted;
            note.textContent = `Sharelok terbaca. Koordinat GPS diisi: ${found.coords.formatted}`;
          } else if (found.link) {
            note.textContent = 'Link sharelok disimpan. Link pendek tidak memuat koordinat, jadi Koordinat GPS tidak terisi otomatis.';
          }
        });

        makeBtn('Tempel Sharelok', async () => {
          try {
            const clip = (await navigator.clipboard.readText()).trim();
            const found = findSharelok(clip);
            if (!found.link && !found.coords) return showToast('Clipboard tidak berisi sharelok.', 'error');
            addLine(clip);
          } catch {
            textarea.focus();
            showToast('Browser menolak akses clipboard. Tekan lama di kolom alamat lalu pilih Tempel.', 'error', 4500);
          }
        });

        makeBtn('Pakai Lokasi Saya', () => {
          handleCaptureGPS(state.activeForm, (coords) => addLine(`https://www.google.com/maps?q=${coords.replace(' ', '')}`));
          note.textContent = 'Mengambil lokasi... jika gagal, lihat keterangan di bagian Koordinat GPS.';
        });

        makeBtn('Buka Maps', () => {
          const found = findSharelok(textarea.value);
          const query = textarea.value.trim();
          if (!query) return showToast('Alamat masih kosong.', 'error');
          const url = found.link && found.link.startsWith('http')
            ? found.link
            : `https://www.google.com/maps?q=${encodeURIComponent(found.coords ? found.coords.formatted : query)}`;
          window.open(url, '_blank', 'noopener,noreferrer');
        });

        wrap.appendChild(tools);
        wrap.appendChild(note);
        return wrap;
      }

      function handleCaptureGPS(formType, onSuccess) {
        const btn = $('btnCaptureGps');
        const input = $('gpsInput');
        if (!btn || !input) return;

        // Cegah klik berulang saat sedang proses
        if (btn.disabled) return;

        btn.disabled = true;
        btn.textContent = 'Mencari GPS...';
        showGpsStatus('loading', `Sedang mengambil lokasi GPS untuk form ${FORMS[formType]?.label || ''}...`, false);

        const inIframe = isInsideIframe();

        // Fallback timeout jaga-jaga jika browser tidak memanggil callback
        state.gpsFallbackTimer = setTimeout(() => {
          resetGpsButton();
          showGpsStatus(
            'warn',
            inIframe
              ? 'Akses GPS dibatasi oleh jendela Preview (sandbox/permissions policy browser). Untuk GPS otomatis di lapangan, unduh file HTML lalu buka lewat HTTPS atau localhost dengan izin lokasi aktif. Saat menguji di Preview, Anda bisa menempel koordinat manual atau link Google Maps di kolom di atas.'
              : 'Waktu pencarian GPS habis. Pastikan sinyal GPS aktif atau tempel koordinat secara manual.',
            inIframe
          );
        }, 11500);

        try {
          if (location.protocol === 'file:' || !window.isSecureContext) {
            resetGpsButton();
            showGpsStatus(
              'warn',
              'Halaman dibuka lewat protokol file:// atau konteks tidak aman (bukan HTTPS/localhost). Browser biasanya mewajibkan HTTPS atau localhost agar GPS otomatis bisa berjalan. Anda tetap bisa menempel koordinat manual atau link Google Maps.',
              true
            );
            return;
          }

          if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== 'function') {
            resetGpsButton();
            showGpsStatus(
              'error',
              'Browser ini tidak mendukung fitur Geolocation/GPS. Silakan ketik atau tempel koordinat manual / link Google Maps.',
              inIframe
            );
            return;
          }

          navigator.geolocation.getCurrentPosition(
            (pos) => {
              resetGpsButton();
              const lat = pos.coords.latitude.toFixed(6);
              const lng = pos.coords.longitude.toFixed(6);
              const acc = Math.round(pos.coords.accuracy || 0);
              input.value = `${lat}, ${lng}`;
              if (onSuccess) onSuccess(input.value);
              showGpsStatus('success', `GPS berhasil diambil: ${lat}, ${lng}${acc ? ` (akurasi ±${acc} m)` : ''}.`, false);
              showToast('Koordinat GPS berhasil diambil!', 'success');
            },
            (err) => {
              resetGpsButton();
              const rawMsg = String(err && err.message ? err.message : '').toLowerCase();
              const blockedByPolicy =
                rawMsg.includes('permissions policy') ||
                rawMsg.includes('disabled in this document') ||
                rawMsg.includes('sandbox') ||
                (err && err.code === 1 && inIframe);

              if (blockedByPolicy) {
                showGpsStatus(
                  'warn',
                  'Akses GPS dibatasi oleh jendela Preview (sandbox/permissions policy browser). Untuk GPS otomatis di lapangan, unduh file HTML lalu buka lewat HTTPS atau localhost dengan izin lokasi aktif. Saat menguji di Preview, Anda bisa menempel koordinat manual atau link Google Maps di kolom di atas.',
                  true
                );
                return;
              }

              if (err && err.code === 1) {
                showGpsStatus('error', 'Izin lokasi ditolak oleh browser. Aktifkan izin lokasi di pengaturan browser/perangkat, lalu coba lagi.', false);
              } else if (err && err.code === 2) {
                showGpsStatus('error', 'Posisi GPS tidak tersedia saat ini. Pastikan GPS/Lokasi perangkat aktif dan berada di area dengan sinyal.', false);
              } else if (err && err.code === 3) {
                showGpsStatus('warn', 'Waktu permintaan GPS habis (timeout). Coba pindah ke area terbuka atau tempel koordinat manual.', inIframe);
              } else {
                showGpsStatus('error', `Gagal mengambil GPS: ${err?.message || 'Kesalahan tidak diketahui.'}`, inIframe);
              }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
        } catch (syncErr) {
          resetGpsButton();
          const msg = String(syncErr?.message || '').toLowerCase();
          if (msg.includes('permissions policy') || msg.includes('security') || inIframe) {
            showGpsStatus(
              'warn',
              'Akses GPS dibatasi oleh jendela Preview (sandbox/permissions policy browser). Untuk GPS otomatis di lapangan, unduh file HTML lalu buka lewat HTTPS atau localhost dengan izin lokasi aktif. Saat menguji di Preview, Anda bisa menempel koordinat manual atau link Google Maps di kolom di atas.',
              true
            );
          } else {
            showGpsStatus('error', `Terjadi kendala saat mengakses GPS: ${syncErr?.message || syncErr}`, true);
          }
        }
      }

      /* =========================================================
         NAVIGASI & BERANDA
         ========================================================= */
      function updateHeaderNav(view) {
        $('navHome').classList.toggle('active-home', view === 'home');
        $('navPsb').classList.toggle('active-psb', view === 'psb');
        $('navMnt').classList.toggle('active-mnt', view === 'mnt');
        $('navDist').classList.toggle('active-dist', view === 'dist');
        $('navCctv').classList.toggle('active-cctv', view === 'cctv');
      }

      function updateHomeSummary() {
        const total = state.reports.length;
        const photos = state.reports.reduce((s, r) => s + (Array.isArray(r.photos) ? r.photos.length : 0), 0);
        $('homeTotalReports').textContent = `${total} laporan`;
        $('homeTotalPhotos').textContent = `${photos} foto`;
      }

      function navigateTo(view, existingReport = null) {
        if (state.allowedCategory && view !== 'home' && !state.allowedCategory.includes(view)) return;
        state.activeForm = view;
        updateHeaderNav(view);
        if (view === 'home') {
          state.editingId = null;
          $('viewForm').classList.add('hidden');
          $('viewHome').classList.remove('hidden');
          updateHomeSummary();
        } else {
          $('viewHome').classList.add('hidden');
          $('viewForm').classList.remove('hidden');
          renderForm(view, existingReport);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      /* =========================================================
         RENDER FORMULIR DINAMIS
         ========================================================= */
      function renderForm(category, existingReport) {
        const meta = FORMS[category];
        if (!meta) return;

        $('formBadgeIcon').className = `form-badge-icon ${category}`;
        $('formBadgeIcon').innerHTML = meta.iconSvg;
        $('formTitle').textContent = category === 'psb' ? 'Laporan Pemasangan Baru' : `Form ${meta.label}`;
        $('formSubtitle').textContent = meta.subtitle;

        const submitBtn = $('btnSubmitReport');
        submitBtn.className = `btn btn-submit ${meta.btnClass}`;
        submitBtn.textContent = existingReport ? 'Perbarui Laporan' : 'Simpan Laporan';

        if (existingReport) {
          state.editingId = existingReport.id;
          $('editBannerText').textContent = `Mode Edit: ${existingReport.id}`;
          $('editBanner').classList.remove('hidden');
        } else {
          state.editingId = null;
          $('editBanner').classList.add('hidden');
        }

        $('savedBanner').classList.add('hidden');
        const data = existingReport?.data || {};
        const container = $('dynamicFields');
        container.innerHTML = '';
        let group = null;

        meta.fields.forEach((f) => {
          if (f.section) {
            const head = document.createElement('h3');
            head.className = 'form-section';
            head.textContent = f.section;
            container.appendChild(head);
          }

          const row = document.createElement('div');
          row.className = 'field-row';

          const label = document.createElement('label');
          label.className = 'field-label';
          label.setAttribute('for', `f_${f.name}`);
          label.textContent = f.label + (f.required ? ' *' : '');
          row.appendChild(label);

          const fallback = f.type === 'datetime' ? nowLocalDateTime()
            : f.type === 'date' ? nowLocalDateTime().slice(0, 10) : (f.value || '');
          const previousValue = f.secret
            ? state.secrets[existingReport?.id]?.[f.name] || ''
            : reportFieldRaw(existingReport, f);
          const val = previousValue !== '' ? previousValue : fallback;

          if (f.type === 'pola') {
            row.appendChild(buildPola(f, val));
          } else if (f.type === 'checks') {
            row.appendChild(buildChecks(f, val));
          } else if (f.type === 'textarea') {
            const ta = document.createElement('textarea');
            ta.className = 'textarea';
            ta.id = `f_${f.name}`;
            ta.placeholder = f.placeholder || '';
            ta.value = val;
            if (f.required) ta.required = true;
            row.appendChild(ta);
            if (f.name === 'alamat') row.appendChild(buildSharelokTools(ta));
          } else if (f.type === 'datetime') {
            const wrap = document.createElement('div');
            wrap.className = 'input-with-btn';
            const inp = document.createElement('input');
            inp.type = 'datetime-local';
            inp.className = 'input';
            inp.id = `f_${f.name}`;
            inp.value = val;
            if (f.required) inp.required = true;
            const btnNow = document.createElement('button');
            btnNow.type = 'button';
            btnNow.className = 'btn btn-outline btn-sm';
            btnNow.textContent = 'Sekarang';
            btnNow.addEventListener('click', () => {
              inp.value = nowLocalDateTime();
              showToast('Tanggal & jam diperbarui ke saat ini.');
            });
            wrap.appendChild(inp);
            wrap.appendChild(btnNow);
            row.appendChild(wrap);
          } else {
            const inp = document.createElement('input');
            inp.type = f.secret ? 'password' : f.type;
            inp.className = 'input';
            inp.id = `f_${f.name}`;
            inp.placeholder = f.placeholder || '';
            inp.value = val;
            if (f.secret) inp.autocomplete = 'new-password';
            if (f.required) inp.required = true;
            row.appendChild(inp);

            if (Array.isArray(f.chips) && f.chips.length > 0) {
              const cg = document.createElement('div');
              cg.className = 'chip-group';
              const sync = () => {
                const cur = inp.value.trim().toLowerCase();
                cg.querySelectorAll('.chip').forEach((c) => {
                  c.classList.toggle('active', c.dataset.val.toLowerCase() === cur);
                });
              };
              f.chips.forEach((chipText) => {
                const c = document.createElement('button');
                c.type = 'button';
                c.className = 'chip';
                c.dataset.val = chipText;
                c.textContent = chipText;
                c.addEventListener('click', () => {
                  inp.value = chipText;
                  sync();
                });
                cg.appendChild(c);
              });
              inp.addEventListener('input', sync);
              sync();
              row.appendChild(cg);
            }
          }

          if (!f.group) {
            group = null;
            container.appendChild(row);
            return;
          }
          if (!group || group.dataset.name !== f.group) {
            group = document.createElement('details');
            group.className = 'field-group';
            group.dataset.name = f.group;
            group.open = f.group.endsWith(' 1');
            const summary = document.createElement('summary');
            summary.textContent = f.group;
            group.appendChild(summary);
            container.appendChild(group);
          }
          if (data[f.name]) group.open = true;
          group.appendChild(row);
        });

        // Reset GPS widget
        resetGpsButton();
        $('gpsInput').value = existingReport?.gps || '';
        hideGpsStatus();

        // Custom fields
        state.customFields = Array.isArray(existingReport?.customFields)
          ? existingReport.customFields.map((c) => ({ label: c.label || '', value: c.value || '' }))
          : [];
        renderCustomFields();

        // Photos
        state.photos = Array.isArray(existingReport?.photos)
          ? existingReport.photos.map((p) => ({ ...p }))
          : [];
        renderPhotos();
      }

      function renderCustomFields() {
        const list = $('customFieldsList');
        list.innerHTML = '';
        state.customFields.forEach((cf, idx) => {
          const item = document.createElement('div');
          item.className = 'custom-item';

          const inpL = document.createElement('input');
          inpL.type = 'text';
          inpL.className = 'input';
          inpL.placeholder = 'Label (mis. No. Tiang)';
          inpL.value = cf.label;
          inpL.addEventListener('input', (e) => { state.customFields[idx].label = e.target.value; });

          const inpV = document.createElement('input');
          inpV.type = 'text';
          inpV.className = 'input';
          inpV.placeholder = 'Nilai';
          inpV.value = cf.value;
          inpV.addEventListener('input', (e) => { state.customFields[idx].value = e.target.value; });

          const btnDel = document.createElement('button');
          btnDel.type = 'button';
          btnDel.className = 'btn btn-danger btn-sm';
          btnDel.textContent = 'Hapus';
          btnDel.addEventListener('click', () => {
            state.customFields.splice(idx, 1);
            renderCustomFields();
          });

          item.appendChild(inpL);
          item.appendChild(inpV);
          item.appendChild(btnDel);
          list.appendChild(item);
        });
      }

      /* =========================================================
         FOTO & KOMPRESI CANVAS
         ========================================================= */
      function compressImage(file) {
        return new Promise((resolve, reject) => {
          if (!file || !file.type.startsWith('image/')) {
            reject(new Error('Bukan file gambar'));
            return;
          }
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('Gagal membaca file'));
          reader.onload = (e) => {
            const img = new Image();
            img.onerror = () => reject(new Error('Gagal memuat gambar'));
            img.onload = () => {
              const maxW = 1280;
              let w = img.naturalWidth || img.width;
              let h = img.naturalHeight || img.height;
              if (h > 1920) { w = Math.round((w * 1920) / h); h = 1920; }
              if (w > maxW) {
                h = Math.round((h * maxW) / w);
                w = maxW;
              }
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              canvas.getContext('2d').drawImage(img, 0, 0, w, h);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
              resolve({
                id: 'IMG-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
                name: file.name || 'foto.jpg',
                caption: '',
                dataUrl,
                sizeBytes: Math.round((dataUrl.length * 3) / 4)
              });
            };
            img.src = e.target.result;
          };
          reader.readAsDataURL(file);
        });
      }

      async function addPhotos(fileList) {
        const free = 10 - state.photos.length;
        const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/')).slice(0, Math.max(0, free));
        if (files.length === 0) {
          showToast(free <= 0 ? 'Maksimal 10 foto per laporan.' : 'Pilih file gambar yang valid.', 'error');
          return;
        }
        let added = 0;
        for (const f of files) {
          try {
            const p = await compressImage(f);
            state.photos.push(p);
            added++;
          } catch {
            showToast(`Gagal mengompres ${f.name}`, 'error');
          }
        }
        if (added > 0) {
          renderPhotos();
          showToast(`${added} foto ditambahkan.`, 'success');
        }
      }

      function renderPhotos() {
        const grid = $('photoGrid');
        grid.innerHTML = '';
        const bytes = state.photos.reduce((a, p) => a + (p.sizeBytes || 0), 0);
        $('photoCountBadge').innerHTML = `${state.photos.length} foto &bull; ${Math.round(bytes / 1024)} KB`;

        state.photos.forEach((p, idx) => {
          const card = document.createElement('div');
          card.className = 'photo-card';

          const thumb = document.createElement('div');
          thumb.className = 'photo-thumb-wrap';
          thumb.innerHTML = `<img loading="lazy" src="${escapeHtml(p.dataUrl)}" alt="${escapeHtml(p.caption || p.name)}" /><span class="photo-size-tag">${Math.max(1, Math.round((p.sizeBytes || 0) / 1024))} KB</span>`;
          thumb.addEventListener('click', () => openLightbox(state.photos, idx));

          const meta = document.createElement('div');
          meta.className = 'photo-meta';

          const fn = document.createElement('div');
          fn.className = 'photo-filename';
          fn.textContent = p.name;

          const cap = document.createElement('input');
          cap.type = 'text';
          cap.className = 'photo-caption-input';
          cap.placeholder = 'Caption foto...';
          cap.value = p.caption || '';
          cap.addEventListener('input', (e) => { state.photos[idx].caption = e.target.value; });

          const btns = document.createElement('div');
          btns.className = 'photo-card-btns';

          const bView = document.createElement('button');
          bView.type = 'button';
          bView.className = 'btn btn-outline btn-sm';
          bView.textContent = 'Lihat';
          bView.addEventListener('click', () => openLightbox(state.photos, idx));

          const bDel = document.createElement('button');
          bDel.type = 'button';
          bDel.className = 'btn btn-danger btn-sm';
          bDel.textContent = 'Hapus';
          bDel.addEventListener('click', () => {
            state.photos.splice(idx, 1);
            renderPhotos();
          });

          btns.appendChild(bView);
          btns.appendChild(bDel);
          meta.appendChild(fn);
          meta.appendChild(cap);
          meta.appendChild(btns);
          card.appendChild(thumb);
          card.appendChild(meta);
          grid.appendChild(card);
        });
      }

      /* =========================================================
         COLLECT & FORMAT WHATSAPP
         ========================================================= */
      function collectForm() {
        const cat = state.activeForm;
        const meta = FORMS[cat];
        const data = {};
        meta.fields.forEach((f) => {
          if (f.type === 'checks') {
            const row = $(`f_${f.name}`)?.closest('.field-row');
            const box = row?.querySelector('.checks');
            if (box) {
              const otherCheck = box.querySelector('input[type="checkbox"][data-other-option="true"]');
              const selected = [...box.querySelectorAll('input[type="checkbox"]:checked')]
                .filter((check) => check !== otherCheck)
                .map((check) => check.value);
              const other = box.querySelector('input[type="text"]');
              if (otherCheck?.checked) selected.push(other?.value.trim() ? `Lainnya: ${other.value.trim()}` : 'Lainnya');
              else if (other && other.value.trim()) selected.push(`Lainnya: ${other.value.trim()}`);
              data[f.name] = selected.join('\n');
            } else {
              data[f.name] = $(`f_${f.name}`)?.value.trim() || '';
            }
            return;
          }
          const el = $(`f_${f.name}`);
          data[f.name] = el ? el.value.trim() : '';
        });
        const previousData = state.editingId
          ? state.reports.find((report) => report.id === state.editingId)?.data || {}
          : {};
        const customFields = state.customFields
          .map((c) => ({ label: (c.label || '').trim(), value: (c.value || '').trim() }))
          .filter((c) => c.label || c.value);
        return {
          category: cat,
          data: { ...previousData, ...data },
          gps: $('gpsInput').value.trim(),
          customFields,
          photos: state.photos.map((p) => ({ ...p }))
        };
      }

      function formatWhatsApp(report) {
        const meta = FORMS[report.category];
        if (!meta) return '';
        if (report.category === 'psb') return formatWhatsAppPsb(report);
        if (report.category === 'mnt') return formatWhatsAppMnt(report);
        if (report.category === 'dist') return formatWhatsAppDist(report);
        const lines = [
          `*LAPORAN ${meta.label.toUpperCase()}*`,
          `ID: ${report.id || 'DRAFT'}`,
          '------------------------'
        ];
        meta.fields.forEach((f) => {
          if (f.secret) return;
          const raw = report.data?.[f.name] || '';
          if (!raw) return;
          lines.push(`*${f.label}:* ${f.type === 'datetime' ? formatDateTimeDisplay(raw) : raw}`);
        });
        if (report.gps) {
          lines.push(`*Koordinat GPS:* ${report.gps}`);
          const parsed = parseCoordsFromText(report.gps);
          if (parsed) {
            lines.push(`*Google Maps:* https://www.google.com/maps?q=${parsed.lat},${parsed.lng}`);
          }
        }
        if (Array.isArray(report.customFields) && report.customFields.length > 0) {
          lines.push('------------------------');
          report.customFields.forEach((c) => {
            lines.push(`*${c.label || 'Info'}:* ${c.value || '-'}`);
          });
        }
        lines.push('------------------------');
        lines.push(`*Dokumentasi:* ${(report.photos || []).length} foto`);
        return lines.join('\n');
      }

      /* =========================================================
         PANEL DEVELOPER
         ========================================================= */
      function getFilteredReports() {
        const q = state.devSearch.trim().toLowerCase();
        return state.reports.filter((r) => {
          if (state.allowedCategory && !state.allowedCategory.includes(r.category)) return false;
          if (state.devFilter !== 'all' && r.category !== state.devFilter) return false;
          if (!q) return true;
          const hay = [
            r.id,
            getReportLocation(r),
            r.gps || '',
            FORMS[r.category]?.label || '',
            ...Object.values(r.data || {}),
            ...(r.customFields || []).flatMap((c) => [c.label, c.value]),
            ...(r.photos || []).map((p) => p.caption || p.name)
          ].join(' ').toLowerCase();
          return hay.includes(q);
        });
      }

      function renderDevPanel() {
        const total = state.reports.length;
        const psb = state.reports.filter((r) => r.category === 'psb').length;
        const mnt = state.reports.filter((r) => r.category === 'mnt').length;
        const dist = state.reports.filter((r) => r.category === 'dist').length;
        const cctv = state.reports.filter((r) => r.category === 'cctv').length;
        const photos = state.reports.reduce((s, r) => s + (Array.isArray(r.photos) ? r.photos.length : 0), 0);

        $('statTotal').textContent = total;
        $('statPsb').textContent = psb;
        $('statMnt').textContent = mnt;
        $('statDist').textContent = dist;
        $('statCctv').textContent = cctv;
        $('statPhotos').textContent = photos;

        const filtered = getFilteredReports();
        const container = $('devContent');
        container.innerHTML = '';

        if (filtered.length === 0) {
          container.innerHTML = '<div class="empty-state">Tidak ada laporan yang cocok dengan filter / pencarian.</div>';
          return;
        }

        // Tampilkan 50 laporan per halaman
        const pageKey = `${state.devFilter}|${state.devSearch}|${state.devView}`;
        if (state.pageKey !== pageKey) { state.pageKey = pageKey; state.devPage = 1; }
        const totalPages = Math.ceil(filtered.length / 50);
        state.devPage = Math.min(Math.max(state.devPage || 1, 1), totalPages);
        const visible = filtered.slice((state.devPage - 1) * 50, state.devPage * 50);

        if (state.devView === 'cards') {
          const list = document.createElement('div');
          list.className = 'report-list';
          visible.forEach((r) => {
            const meta = FORMS[r.category];
            if (!meta) return;

            const card = document.createElement('article');
            card.className = 'report-card';

            const header = document.createElement('div');
            header.className = 'report-card-header';
            header.innerHTML = `
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                ${state.user?.role === 'admin'
                  ? `<label style="display:flex;align-items:center;"><input type="checkbox" class="report-select-checkbox" data-report-id="${escapeHtml(r.id)}" ${state.selectedReportIds.has(r.id) ? 'checked' : ''} aria-label="Pilih laporan ${escapeHtml(r.id)}" /></label>`
                  : ''}
                <span class="badge ${meta.badgeClass}">${escapeHtml(meta.label)}</span>
                <span class="badge badge-neutral">${escapeHtml(getReportDisplayLabel(r))}</span>
                <span class="badge badge-neutral">${escapeHtml(r.owner || '')}</span>
                <span style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(formatDateTimeDisplay(r.createdAt))}</span>
              </div>
            `;

            const acts = document.createElement('div');
            acts.className = 'report-card-actions';

            const bWa = document.createElement('button');
            bWa.type = 'button';
            bWa.className = 'btn btn-soft btn-sm';
            bWa.textContent = 'Salin WA';
            bWa.addEventListener('click', () => copyToClipboard(formatWhatsApp(r)));

            const bEdit = document.createElement('button');
            bEdit.type = 'button';
            bEdit.className = 'btn btn-outline btn-sm';
            bEdit.textContent = 'Edit';
            bEdit.addEventListener('click', () => {
              $('devPanel').classList.add('hidden');
              navigateTo(r.category, r);
            });

            const bDel = document.createElement('button');
            bDel.type = 'button';
            bDel.className = 'btn btn-danger btn-sm';
            bDel.textContent = 'Hapus';
            bDel.addEventListener('click', () => {
              openConfirm('Hapus Laporan', `Yakin ingin menghapus laporan ${r.id}?`, 'Hapus', () => {
                deleteReport(r.id);
              });
            });

            const bPdf = document.createElement('button');
            bPdf.type = 'button';
            bPdf.className = 'btn btn-primary btn-sm';
            bPdf.textContent = 'PDF';
            bPdf.addEventListener('click', () => exportPdf(r));

            acts.appendChild(bPdf);
            acts.appendChild(bWa);
            acts.appendChild(bEdit);
            if (state.user.role === 'admin') acts.appendChild(bDel);
            header.appendChild(acts);
            card.appendChild(header);

            const kv = document.createElement('div');
            kv.className = 'kv-list';
            meta.fields.forEach((f) => {
              const raw = reportFieldRaw(r, f);
              if (!raw) return;
              const row = document.createElement('div');
              row.className = 'kv-row';
              row.innerHTML = `<div class="kv-key">${escapeHtml(f.label)}</div><div class="kv-val">${escapeHtml(fieldValue(f, raw))}</div>`;
              kv.appendChild(row);
            });
            if (r.gps) {
              const row = document.createElement('div');
              row.className = 'kv-row';
              row.innerHTML = `<div class="kv-key">Koordinat GPS</div><div class="kv-val">${escapeHtml(r.gps)}</div>`;
              kv.appendChild(row);
            }
            (r.customFields || []).forEach((c) => {
              const row = document.createElement('div');
              row.className = 'kv-row';
              row.innerHTML = `<div class="kv-key">${escapeHtml(c.label || 'Info')}</div><div class="kv-val">${escapeHtml(c.value || '-')}</div>`;
              kv.appendChild(row);
            });
            card.appendChild(kv);

            if (Array.isArray(r.photos) && r.photos.length > 0) {
              const pr = document.createElement('div');
              pr.className = 'report-photos-row';
              r.photos.forEach((p, idx) => {
                const th = document.createElement('div');
                th.className = 'report-photo-thumb';
                th.innerHTML = `<img loading="lazy" src="${escapeHtml(p.dataUrl)}" alt="${escapeHtml(p.caption || p.name)}" /><span>${escapeHtml(p.caption || p.name)}</span>`;
                th.addEventListener('click', () => openLightbox(r.photos, idx));
                pr.appendChild(th);
              });
              card.appendChild(pr);
            }

            list.appendChild(card);
          });
          container.appendChild(list);
        } else {
          ['psb', 'mnt', 'dist', 'cctv'].forEach((cat) => {
            const items = visible.filter((r) => r.category === cat);
            if (items.length === 0) return;
            const meta = FORMS[cat];

            const block = document.createElement('div');
            block.className = 'subtable-block';
            block.innerHTML = `<div class="subtable-title"><span class="badge ${meta.badgeClass}">${escapeHtml(meta.label)}</span> <span>(${items.length})</span></div>`;

            const wrap = document.createElement('div');
            wrap.className = 'table-wrap';
            const table = document.createElement('table');

            const thead = document.createElement('thead');
            thead.innerHTML = `<tr>${state.user?.role === 'admin' ? '<th class="no-print">Pilih</th>' : ''}<th>Lokasi / Alamat</th>${meta.fields.map((f) => `<th>${escapeHtml(f.label)}</th>`).join('')}<th>GPS</th><th>Foto</th><th class="no-print">Aksi</th></tr>`;
            table.appendChild(thead);

            const tbody = document.createElement('tbody');
            items.forEach((r) => {
              const tr = document.createElement('tr');
              tr.innerHTML = `${state.user?.role === 'admin' ? `<td class="no-print"><input type="checkbox" class="report-select-checkbox" data-report-id="${escapeHtml(r.id)}" ${state.selectedReportIds.has(r.id) ? 'checked' : ''} aria-label="Pilih laporan ${escapeHtml(r.id)}" /></td>` : ''}` +
                `<td><strong>${escapeHtml(getReportDisplayLabel(r))}</strong></td>` +
                meta.fields.map((f) => {
                  const raw = reportFieldRaw(r, f) || '-';
                  return `<td>${escapeHtml(fieldValue(f, raw))}</td>`;
                }).join('') +
                `<td>${escapeHtml(r.gps || '-')}</td><td>${(r.photos || []).length} foto</td>`;

              const tdAct = document.createElement('td');
              tdAct.className = 'no-print';
              tdAct.style.whiteSpace = 'nowrap';

              const bWa = document.createElement('button');
              bWa.type = 'button';
              bWa.className = 'btn btn-soft btn-sm';
              bWa.textContent = 'WA';
              bWa.style.marginRight = '4px';
              bWa.addEventListener('click', () => copyToClipboard(formatWhatsApp(r)));

              const bEdit = document.createElement('button');
              bEdit.type = 'button';
              bEdit.className = 'btn btn-outline btn-sm';
              bEdit.textContent = 'Edit';
              bEdit.style.marginRight = '4px';
              bEdit.addEventListener('click', () => {
                $('devPanel').classList.add('hidden');
                navigateTo(r.category, r);
              });

              const bDel = document.createElement('button');
              bDel.type = 'button';
              bDel.className = 'btn btn-danger btn-sm';
              bDel.textContent = 'Hapus';
              bDel.addEventListener('click', () => {
                openConfirm('Hapus Laporan', `Hapus laporan ${r.id}?`, 'Hapus', () => {
                deleteReport(r.id);
                });
              });

              const bPdf = document.createElement('button');
              bPdf.type = 'button';
              bPdf.className = 'btn btn-primary btn-sm';
              bPdf.textContent = 'PDF';
              bPdf.style.marginRight = '4px';
              bPdf.addEventListener('click', () => exportPdf(r));

              tdAct.appendChild(bPdf);
              tdAct.appendChild(bWa);
              tdAct.appendChild(bEdit);
              if (state.user.role === 'admin') tdAct.appendChild(bDel);
              tr.appendChild(tdAct);
              tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            wrap.appendChild(table);
            block.appendChild(wrap);
            container.appendChild(block);
          });
        }
        if (totalPages > 1) {
          const pager = document.createElement('div');
          pager.className = 'loc-tools no-print';
          pager.style.cssText = 'justify-content:center;align-items:center;margin-top:16px;';
          const button = (label, target) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn btn-outline btn-sm';
            b.textContent = label;
            b.disabled = target < 1 || target > totalPages;
            b.addEventListener('click', () => {
              state.devPage = target;
              renderDevPanel();
              $('devPanel').scrollTop = 0;
            });
            return b;
          };
          const info = document.createElement('span');
          info.textContent = `Halaman ${state.devPage} dari ${totalPages} (${filtered.length} laporan)`;
          pager.append(button('Sebelumnya', state.devPage - 1), info, button('Berikutnya', state.devPage + 1));
          container.appendChild(pager);
        }
        container.querySelectorAll('.report-select-checkbox').forEach((checkbox) => {
          checkbox.addEventListener('change', () => {
            const id = checkbox.dataset.reportId;
            if (checkbox.checked) state.selectedReportIds.add(id);
            else state.selectedReportIds.delete(id);
            updateBulkDeleteControls();
            if ($('selectAllReports')) {
              const ids = getFilteredReports().map((report) => report.id);
              $('selectAllReports').checked = ids.length > 0 && ids.every((reportId) => state.selectedReportIds.has(reportId));
              $('selectAllReports').indeterminate = !$('selectAllReports').checked && ids.some((reportId) => state.selectedReportIds.has(reportId));
            }
          });
        });
        updateBulkDeleteControls();
        if ($('selectAllReports')) {
          const ids = getFilteredReports().map((report) => report.id);
          $('selectAllReports').checked = ids.length > 0 && ids.every((reportId) => state.selectedReportIds.has(reportId));
          $('selectAllReports').indeterminate = !$('selectAllReports').checked && ids.some((reportId) => state.selectedReportIds.has(reportId));
        }
      }

      /* =========================================================
         EKSPOR / IMPOR
         ========================================================= */
      function downloadBlob(filename, content, mime) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }

      async function exportJson() {
        showToast('Menyiapkan file ekspor...');
        const toData = async (url) => {
          if (typeof url === 'string' && url.startsWith('data:')) return url;
          const res = await fetch(url);
          if (!res.ok) throw new Error('Foto gagal diambil.');
          const blob = await res.blob();
          return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
        };
        try {
          const reports = [];
          for (const r of state.reports) {
            const photos = [];
            for (const p of r.photos || []) photos.push({ ...p, dataUrl: await toData(p.dataUrl) });
            reports.push({ ...r, photos });
          }
          downloadBlob(`laporan-pekerjaan-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ reports }), 'application/json');
          showToast('JSON berhasil diekspor.', 'success');
        } catch (err) { report_error(err); }
      }

      function importJson(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
          let arr;
          try {
            const parsed = JSON.parse(e.target.result);
            arr = Array.isArray(parsed) ? parsed : parsed.reports;
            if (!Array.isArray(arr)) throw new Error();
          } catch {
            showToast('File JSON rusak atau tidak terbaca.', 'error');
            return;
          }
          let added = 0;
          for (const item of arr) {
            if (!item || !FORMS[item.category]) continue;
            try {
              await api('POST', 'reports', upgradeReport(item));
              added++;
            } catch { /* laporan yang tidak valid dilewati */ }
          }
          await refreshReports().catch(report_error);
          showToast(`${added} dari ${arr.length} laporan diimpor.`, added ? 'success' : 'error', 4500);
        };
        reader.readAsText(file);
      }

      // Satu sheet per divisi, satu kolom per isian formulir
      function buildSheet(category) {
        const fields = FORMS[category].fields.filter((f) => !f.secret);
        const reports = state.reports.filter((r) => r.category === category);
        const skip = ['Sheet', 'Nomor Excel'];
        const extras = [...new Set(reports.flatMap((r) => (r.customFields || []).map((c) => c.label || 'Info')))]
          .filter((label) => !skip.includes(label));
        const header = ['No', ...fields.map((f) => (f.group ? `${f.group} - ${f.label}` : f.label)), ...extras, 'Koordinat GPS', 'Jumlah Foto', 'Dibuat', 'Dibuat Oleh', 'ID Laporan'];
        const rows = reports.map((r, index) => [
          index + 1,
          ...fields.map((f) => {
            const raw = reportFieldRaw(r, f);
            if (!raw) return '';
            if (f.name === 'password' && !state.showPassword) return '(disembunyikan)';
            let value = String(fieldValue(f, raw));
            if (f.type === 'checks') value = value.split('\n').map((item) => item.replace(/^Lainnya(:\s*|$)/, '')).filter(Boolean).join(', ');
            return value.slice(0, 32000);
          }),
          ...extras.map((label) => (r.customFields || []).filter((c) => (c.label || 'Info') === label).map((c) => c.value).join(', ')),
          r.gps || '',
          (r.photos || []).length,
          formatDateTimeDisplay(r.createdAt),
          r.owner || '',
          r.id
        ]);
        const sheet = XLSX.utils.aoa_to_sheet([header, ...rows]);
        sheet['!cols'] = header.map((title, i) => ({ wch: i === 0 ? 5 : Math.min(40, Math.max(14, String(title).length + 2)) }));
        sheet['!autofilter'] = { ref: sheet['!ref'] };
        return { sheet, count: reports.length };
      }

      function downloadExcel(categories, name) {
        if (!window.XLSX) return showToast('Pembuat file Excel belum tersedia.', 'error');
        const book = XLSX.utils.book_new();
        let total = 0;
        categories.forEach((category) => {
          const { sheet, count } = buildSheet(category);
          if (!count) return;
          total += count;
          XLSX.utils.book_append_sheet(book, sheet, { psb: 'PSB', mnt: 'Maintenance', dist: 'Distribusi', cctv: 'CCTV' }[category]);
        });
        if (!total) return showToast('Belum ada laporan untuk divisi ini.', 'error');
        XLSX.writeFile(book, `laporan-${name}-${nowLocalDateTime().slice(0, 10)}.xlsx`);
        showToast(`${total} laporan diekspor ke Excel.`, 'success');
      }

      function exportCsv() {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay no-print';
        overlay.innerHTML = '<div class="modal-box"><div class="modal-header"><h3>Export Excel</h3><button type="button" class="btn btn-outline btn-sm">&times;</button></div><div class="modal-body"></div></div>';
        overlay.querySelector('.modal-header button').addEventListener('click', () => overlay.remove());
        const all = ['psb', 'mnt', 'dist', 'cctv'];
        [['PSB / MIG / DISM', ['psb'], 'psb'], ['Maintenance', ['mnt'], 'maintenance'], ['Distribusi', ['dist'], 'distribusi'], ['CCTV / BAST', ['cctv'], 'cctv'], ['Semua (1 file, sheet terpisah)', all, 'semua']].forEach(([label, categories, name]) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'btn btn-outline';
          const count = state.reports.filter((r) => categories.includes(r.category)).length;
          button.textContent = `${label} (${count})`;
          button.addEventListener('click', () => { overlay.remove(); downloadExcel(categories, name); });
          overlay.querySelector('.modal-body').appendChild(button);
        });
        document.body.appendChild(overlay);
      }

      function parseCsv(text) {
        const rows = [];
        let row = [];
        let value = '';
        let quoted = false;
        for (let i = 0; i < text.length; i++) {
          const char = text[i];
          if (char === '"' && quoted && text[i + 1] === '"') {
            value += '"';
            i++;
          } else if (char === '"') {
            quoted = !quoted;
          } else if (char === ',' && !quoted) {
            row.push(value);
            value = '';
          } else if ((char === '\n' || char === '\r') && !quoted) {
            if (char === '\r' && text[i + 1] === '\n') i++;
            row.push(value);
            if (row.some((item) => item !== '')) rows.push(row);
            row = [];
            value = '';
          } else {
            value += char;
          }
        }
        row.push(value);
        if (row.some((item) => item !== '')) rows.push(row);
        return rows;
      }

      async function importCsv(file) {
        if (!file) return;
        try {
          const text = await file.text();
          const rows = parseCsv(text.replace(/^\uFEFF/, '')).slice(1);
          let added = 0;
          const existing = getLocalReports();
          const existingIds = new Set(existing.map((report) => report.id));
          const existingKeys = new Set(existing.map((report) => {
            const sheet = (report.customFields || []).find((item) => item.label === 'Sheet')?.value || '';
            const excelNo = (report.customFields || []).find((item) => item.label === 'Nomor Excel')?.value || '';
            return sheet && excelNo
              ? `xlsx:${sheet}:${excelNo}`
              : `${report.category}:${report.createdAt || ''}:${report.data?.namaPelanggan || ''}:${report.data?.tanggal || ''}:${report.data?.alamat || ''}`;
          }));
          showToast(`Mengimpor 0/${rows.length} baris...`, 'info', 10000);
          for (const row of rows) {
            if (row.length < 2) continue;
            const category = FORMS[row[1]] ? row[1] : 'psb';
            let data = {};
            let customFields = [];
            try { data = row[4] ? JSON.parse(row[4]) : {}; } catch {}
            try { customFields = row[5] ? JSON.parse(row[5]) : []; } catch {}
            if (!data || typeof data !== 'object') data = {};
            if (!Array.isArray(customFields)) customFields = [];
            const item = {
              category,
              data,
              gps: row[3] && row[3] !== '-' ? row[3] : '',
              customFields,
              photos: []
            };
            const now = new Date().toISOString();
            const importKey = `csv:${row[0] || ''}:${data.namaPelanggan || ''}:${row[3] || ''}`;
            if (existingKeys.has(importKey)) {
              continue;
            }
            existingKeys.add(importKey);
            existing.unshift({
              ...item,
              id: generateId(),
              createdAt: now,
              updatedAt: now,
              owner: state.user?.name || 'Pengguna'
            });
            added++;
            if (added % 100 === 0) {
              showToast(`Mengimpor ${added}/${rows.length} baris...`, 'info', 10000);
              await new Promise((resolve) => setTimeout(resolve, 0));
            }
          }
          const newReports = deduplicateLocalReports(existing).filter((report) => !existingIds.has(report.id));
          if (newReports.length) await api('POST', 'reports/batch', { reports: newReports });
          await refreshReports();
          showToast(`${added} laporan Excel berhasil diimpor.`, added ? 'success' : 'error', 4500);
        } catch (err) {
          report_error(err);
        }
      }

      function normalizeExcelDate(value) {
        if (value instanceof Date) {
          const y = value.getFullYear();
          const m = String(value.getMonth() + 1).padStart(2, '0');
          const d = String(value.getDate()).padStart(2, '0');
          return `${y}-${m}-${d}`;
        }
        if (typeof value === 'number' && Number.isFinite(value)) {
          const date = XLSX.SSF.parse_date_code(value);
          if (date) return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
        }
        const text = String(value ?? '').trim();
        if (!text) return '';
        const compact = text.replace(/["']/g, '').replace(/\s+/g, ' ').trim();
        if (/^\d{4}-\d{1,2}-\d{1,2}/.test(compact)) {
          const match = compact.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
          if (match) return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
        }
        const commaDate = compact.match(/^(\d{1,2})[,.](\d{1,2})[,.](\d{2}|\d{4})/);
        if (commaDate) {
          let year = commaDate[3];
          if (year.length === 2) year = String(Number(year) >= 70 ? 1900 + Number(year) : 2000 + Number(year));
          const day = commaDate[1].padStart(2, '0');
          const month = commaDate[2].padStart(2, '0');
          return `${year}-${month}-${day}`;
        }
        const slash = compact.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})(?:\s.*)?$/);
        if (slash) {
          const day = slash[1].padStart(2, '0');
          const month = slash[2].padStart(2, '0');
          let year = slash[3];
          if (year.length === 2) year = String(Number(year) >= 70 ? 1900 + Number(year) : 2000 + Number(year));
          return `${year}-${month}-${day}`;
        }
        const dash = compact.match(/^(\d{1,2})-(\d{1,2})-(\d{2}|\d{4})/);
        if (dash) {
          let year = dash[3];
          if (year.length === 2) year = String(Number(year) >= 70 ? 1900 + Number(year) : 2000 + Number(year));
          let month = Number(dash[2]);
          let day = Number(dash[1]);
          if (month > 12 && month <= 20) month -= 10;
          if (month > 12) month = 1;
          if (day > 31) day = 1;
          return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }
        return '';
      }

      function normalizeExcelTime(value) {
        if (value instanceof Date) {
          return `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;
        }
        if (typeof value === 'number' && Number.isFinite(value)) {
          const totalMinutes = Math.round(value * 24 * 60);
          const hours = Math.floor(totalMinutes / 60) % 24;
          const minutes = totalMinutes % 60;
          return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
        }
        let text = String(value ?? '').trim();
        if (!text) return '';
        const datetimeTime = text.match(/\b(\d{1,2}):(\d{2})(?::\d{2})?\b/);
        if (datetimeTime) return `${datetimeTime[1].padStart(2, '0')}:${datetimeTime[2]}`;
        text = text.replace(/["']/g, '').replace(/\s+/g, '').replace(/,/g, ':');
        if (/^\d{1,2}-\d{1,2}$/.test(text)) return text.replace('-', ':');
        if (/^\d{1,2}\.\d{2}$/.test(text)) return text.replace('.', ':');
        const match = text.match(/^(\d{1,2})(?:[:.]?)(\d{2})(?:[:.]?\d{2})?$/);
        if (match) return `${match[1].padStart(2, '0')}:${match[2]}`;
        return text.slice(0, 5);
      }

      async function importExcel(file, forcedCategory = '') {
        if (!file) return;
        if (!window.XLSX) {
          showToast('Pembaca file Excel belum tersedia.', 'error');
          return;
        }
        const fileName = String(file.name || '').toLowerCase();
        const category = forcedCategory || (fileName.includes('distribusi') ? 'dist'
          : fileName.includes('pasang') || fileName.includes('psb') ? 'psb'
          : fileName.includes('maint') ? 'mnt' : '');
        try {
          showToast('Memuat file Excel...', 'info', 10000);
          const buffer = await file.arrayBuffer();
          const workbook = XLSX.read(buffer, { type: 'array', cellDates: true, raw: true });
          let added = 0;
          let skipped = 0;
          const existing = getLocalReports();
          const originalReports = new Map(existing.map((report) => [report.id, JSON.stringify(report)]));
          const existingKeys = new Set(existing.map((report) => {
            const sheet = (report.customFields || []).find((item) => item.label === 'Sheet')?.value || '';
            const excelNo = (report.customFields || []).find((item) => item.label === 'Nomor Excel')?.value || '';
            return sheet && excelNo
              ? `xlsx:${sheet}:${excelNo}`
              : `${report.category}:${report.createdAt || ''}:${report.data?.namaPelanggan || ''}:${report.data?.tanggal || ''}:${report.data?.alamat || ''}`;
          }));

          for (const sheetName of workbook.SheetNames) {
            const sheet = workbook.Sheets[sheetName];
            if (!sheet) continue;
            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });
            let headerIndex = -1;
            let columns = null;
            for (let i = 0; i < rows.length; i++) {
              const normalized = rows[i].map((value) => String(value ?? '').trim().toUpperCase());
              const tanggal = normalized.findIndex((value) => value === 'TANGGAL');
              const customerOrLocation = normalized.findIndex((value) =>
                value.includes('NAMA PELANGGAN') || value === 'PELANGGAN' ||
                value.includes('LOKASI') || value.includes('NAMA LINK')
              );
              if (tanggal >= 0 && customerOrLocation >= 0) {
                headerIndex = i;
                columns = normalized;
                break;
              }
            }
            if (headerIndex < 0) continue;

            const col = (aliases, exact = false) => {
              for (const alias of aliases) {
                let index = exact
                  ? columns.findIndex((value) => value === alias)
                  : columns.findIndex((value) => value.includes(alias));
                if (index >= 0) return index;
              }
              return -1;
            };
            const ciNo = col(['NO']);
            const ciDate = col(['TANGGAL']);
            const ciStart = col(['WAKTU MULAI', 'MULAI', 'WAKTU']);
            const ciEnd = col(['SELESAI', 'UPTIME']);
            const ciCustomer = col(['NAMA PELANGGAN', 'PELANGGAN']);
            const ciAddress = col(['ALAMAT', 'LOKASI / AREA', 'LOKASI']);
            const ciTechnician = col(['PETUGAS', 'TEKNISI']);
            const ciProblem = col(['KENDALA', 'MASALAH', 'JENIS KERUSAKAN']);
            const ciSolution = col(['SOLUSI', 'TINDAKAN PERBAIKAN', 'TINDAKAN']);
            const ciType = col(['PSB/MIG/DISM', 'PSB/MIG', 'JENIS PEKERJAAN']);
            const ciPacket = col(['PAKET']);
            const ciOdp = col(['ODP / AP', 'ODP/AP', 'ODP', 'LINK']);
            const ciAttenuation = col(['REDAMAN/SIGNAL', 'REDAMAN']);
            const ciLink = col(['NAMA LINK / JALUR DISTRIBUSI']);
            const ciCause = col(['DETAIL PENYEBAB']);
            const ciMaterial = col(['MATERIAL DIGUNAKAN', 'MATERIAL']);
            const ciAffected = col(['JUMLAH PELANGGAN']);
            const ciDowntime = col(['DOWNTIME (MULAI)', 'DOWNTIME']);
            const ciDuration = col(['DURASI DOWNTIME']);
            const ciBefore = col(['REDAMAN SEBELUM']);
            const ciAfter = col(['REDAMAN SESUDAH']);
            const ciStatus = col(['STATUS PEKERJAAN', 'STATUS']);
            const ciNotes = col(['CATATAN TAMBAHAN', 'CATATAN']);

            for (const row of rows.slice(headerIndex + 1)) {
              const get = (index) => index >= 0 ? row[index] : '';
              const no = String(get(ciNo) ?? '').trim();
              let customer = String(get(ciCustomer) ?? '').trim();
              if (!customer && category === 'dist') customer = String(get(ciAddress) ?? '').trim();
              const problem = String(get(ciProblem) ?? '').trim();
              const solution = String(get(ciSolution) ?? '').trim();
              if ((!customer && !problem && !solution) || /^[-\s]*$/.test(no) && !customer) continue;

              const tanggal = normalizeExcelDate(get(ciDate));
              let jamMulai = normalizeExcelTime(get(ciStart));
              let jamSelesai = normalizeExcelTime(get(ciEnd));
              if (category === 'dist' && ciDowntime >= 0) jamMulai = normalizeExcelTime(get(ciDowntime));
              const address = category === 'dist'
                ? String(get(ciAddress) ?? '').trim()
                : String(get(ciAddress) ?? '').trim();
              const technician = String(get(ciTechnician) ?? '').trim();
              if (!tanggal && !customer && !address && !technician) {
                skipped++;
                continue;
              }

              let data = {};
              let customFields = [{ label: 'Sheet', value: sheetName }];
              if (no) customFields.push({ label: 'Nomor Excel', value: no });

              if (category === 'psb') {
                const workType = String(get(ciType) ?? '').trim().toUpperCase();
                const normalizedType = workType.includes('MIG') ? 'MIG'
                  : workType.includes('DISM') || workType.includes('DSM') ? 'DISM'
                  : 'PSB';
                const packet = String(get(ciPacket) ?? '').trim();
                const odp = String(get(ciOdp) ?? '').trim();
                const attenuation = String(get(ciAttenuation) ?? '').trim();
                const rawStatus = String(get(ciStatus) ?? '').trim();
                const statusPemasangan = /belum|pending/i.test(rawStatus) ? 'Belum Aktif'
                  : /aktif|normal|selesai/i.test(rawStatus) ? 'Aktif / Normal'
                  : /monitor/i.test(rawStatus) ? 'Monitoring' : '';
                data = {
                  jenisPekerjaan: normalizedType,
                  teknisi: technician,
                  tanggal,
                  jamMulai,
                  jamSelesai,
                  namaPelanggan: customer,
                  alamat: address,
                  paketBerlangganan: packet,
                  odp,
                  redamanOdp: attenuation,
                  statusPemasangan
                };
              } else if (category === 'dist') {
                const cause = String(get(ciCause) ?? '').trim();
                const link = String(get(ciLink) ?? '').trim();
                const material = String(get(ciMaterial) ?? '').trim();
                const affected = String(get(ciAffected) ?? '').trim();
                const duration = String(get(ciDuration) ?? '').trim();
                const before = String(get(ciBefore) ?? '').trim();
                const after = String(get(ciAfter) ?? '').trim();
                const status = String(get(ciStatus) ?? '').trim();
                const notes = String(get(ciNotes) ?? '').trim();
                const combinedWork = `${problem} ${cause || ''} ${solution}`.toLowerCase();
                const pekerjaan = combinedWork.includes('cable') || combinedWork.includes('kabel') || combinedWork.includes('fo')
                  ? 'Perbaikan Kabel' : '';
                const statusAkhir = /^selesai|^link normal/i.test(status)
                  ? 'Jalur Distribusi Berfungsi Normal'
                  : status.includes('Belum') ? 'Masalah Belum Teratasi'
                  : 'Jalur Distribusi Berfungsi Normal';
                data = {
                  teknisi: technician,
                  tanggal,
                  jamMulai,
                  jamSelesai,
                  alamat: address,
                  jenisPekerjaan: 'DISTRIBUSI',
                  deskripsi: solution,
                  masalah: cause || problem,
                  alasan: notes,
                  catatan: notes,
                  pekerjaan: pekerjaan ? `${pekerjaan}\n` : '',
                  tindakanList: pekerjaan ? `${pekerjaan}\n` : '',
                  statusAkhir
                };
                if (link) customFields.push({ label: 'Nama Link / Jalur', value: link });
                if (problem) customFields.push({ label: 'Kendala', value: problem });
                if (cause) customFields.push({ label: 'Detail Penyebab', value: cause });
                if (material) customFields.push({ label: 'Material', value: material });
                if (affected) customFields.push({ label: 'Jumlah Pelanggan Terdampak', value: affected });
                if (duration) customFields.push({ label: 'Durasi Downtime', value: duration });
                if (before) customFields.push({ label: 'Redaman Sebelum', value: before });
                if (after) customFields.push({ label: 'Redaman Sesudah', value: after });
                if (status) customFields.push({ label: 'Status Pekerjaan', value: status });
              } else {
                data = {
                  teknisi: technician,
                  tanggal,
                  jamMulai,
                  jamSelesai,
                  namaPelanggan: customer,
                  alamat: address,
                  detailPenyebab: problem,
                  masalah: problem,
                  tindakan: solution,
                  layanan: 'PPPoE'
                };
              }
              const now = new Date().toISOString();
              const importKey = `xlsx:${category}:${sheetName}:${no || customer || address || added + 1}`;
              let existingIndex = -1;
              if (no) {
                existingIndex = existing.findIndex((report) => {
                  const sheet = (report.customFields || []).find((item) => item.label === 'Sheet')?.value || '';
                  const excelNo = (report.customFields || []).find((item) => item.label === 'Nomor Excel')?.value || '';
                  return report.category === category && sheet === sheetName && excelNo === no;
                });
              } else {
                existingIndex = existing.findIndex((report) =>
                  report.category === category &&
                  report.data?.tanggal === tanggal &&
                  String(report.data?.namaPelanggan || '') === customer &&
                  String(report.data?.alamat || '') === address
                );
              }
              if (existingIndex >= 0) {
                const old = existing[existingIndex];
                existing[existingIndex] = {
                  ...old,
                  category: category || 'mnt',
                  data,
                  gps: '',
                  customFields,
                  photos: old.photos || [],
                  updatedAt: now,
                  owner: state.user?.name || old.owner || 'Pengguna'
                };
              } else {
                existingKeys.add(importKey);
                existing.unshift({
                  category: category || 'mnt',
                  data,
                  gps: '',
                  customFields,
                  photos: [],
                  id: generateId(),
                  createdAt: now,
                  updatedAt: now,
                  owner: state.user?.name || 'Pengguna'
                });
              }
              added++;
              if (added % 100 === 0) {
                showToast(`Mengimpor ${added} laporan Excel...`, 'info', 10000);
                await new Promise((resolve) => setTimeout(resolve, 0));
              }
            }
          }

          const changedReports = existing.filter((report) => originalReports.get(report.id) !== JSON.stringify(report));
          if (changedReports.length) await api('POST', 'reports/batch', { reports: changedReports });
          await refreshReports();
          showToast(`${added} laporan Excel berhasil diimpor${skipped ? `, ${skipped} baris dilewati` : ''}.`, added ? 'success' : 'error', 4500);
        } catch (err) {
          report_error(err);
        }
      }

      // Tampilan yang sama untuk preview dan cetak massal
      function reportHtml(report) {
        let html = '<div style="position:relative;min-height:52px;border-bottom:1px solid #ddd;padding-bottom:10px;">';
        html += '<img src="logo.png" alt="" style="position:absolute;left:0;top:0;width:120px;" onerror="this.remove()" />';
        html += `<h1 style="font-size:19px;margin:0;padding:18px 125px 0;text-align:center;">${escapeHtml(pdfTitle(report))}</h1></div>`;
        html += `<p style="text-align:center;font-size:13px;margin:16px 0 20px;">ID: ${escapeHtml(report.id)} &nbsp;|&nbsp; Dibuat: ${escapeHtml(formatDateTimeDisplay(report.createdAt))}</p>`;
        html += '<table style="min-width:0;width:80%;margin:0 auto;font-size:13px;">';
        pdfRows(report).forEach(([label, value]) => {
          const cell = 'border:0;padding:5px 6px;';
          html += `<tr><td style="${cell}width:42%;font-weight:700;">${escapeHtml(label)}</td><td style="${cell}width:14px;">:</td><td style="${cell}white-space:pre-wrap;word-break:break-word;">${escapeHtml(value)}</td></tr>`;
        });
        html += '</table>';
        if ((report.photos || []).length) {
          html += '<div class="foto-halaman" style="break-before:page;">';
          html += `<h3 style="margin:0 0 12px;font-size:15px;">Foto Dokumentasi (${report.photos.length} foto)</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">`;
          report.photos.forEach((photo) => {
            html += `<div style="break-inside:avoid;"><img src="${escapeHtml(photo.dataUrl)}" style="width:100%;max-height:180px;object-fit:contain;border:1px solid #ddd;border-radius:6px;" /><div style="font-size:12px;margin-top:4px;">${escapeHtml(photo.caption || photo.name || 'Foto')}</div></div>`;
          });
          html += '</div></div>';
        }
        return html;
      }

      // Preview ditampilkan sebagai lembar kertas terpisah: laporan, lalu dokumentasi
      function splitPreviewPages() {
        const box = $('pdfPreviewContent');
        const photos = box.querySelector('.foto-halaman');
        const first = document.createElement('div');
        first.append(...[...box.childNodes].filter((node) => node !== photos));
        box.prepend(first);
        Object.assign(box.style, { background: 'transparent', boxShadow: 'none', padding: '0', minHeight: '0', flexShrink: '0' });
        [first, photos].filter(Boolean).forEach((page) => {
          Object.assign(page.style, { background: '#fff', padding: '18mm', minHeight: '297mm', marginBottom: '20px', boxShadow: '0 4px 18px rgba(15,23,42,.18)' });
        });
      }

      // Tunggu logo dan foto selesai dimuat sebelum dialog cetak muncul
      async function printWhenReady() {
        await Promise.all([...$('printReports').querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
        window.print();
      }

      // Yang dicetak: laporan yang dicentang; kalau tidak ada, hasil filter/pencarian
      function reportsToPrint() {
        const selected = state.reports.filter((report) => state.selectedReportIds.has(report.id));
        return selected.length ? selected : getFilteredReports();
      }

      function renderPrintReports(perPage) {
        const container = $('printReports');
        container.innerHTML = '';
        container.className = perPage ? 'print-pages' : 'print-combined';
        const reports = reportsToPrint();
        if (!reports.length) {
          showToast('Tidak ada laporan untuk dicetak.', 'error');
          return false;
        }
        if (reports.length > 100 && !window.confirm(`Anda akan mencetak ${reports.length} laporan. Ini bisa lama atau membuat browser macet. Lanjutkan?`)) return false;
        reports.forEach((report) => {
          if (!FORMS[report.category]) return;
          const block = document.createElement('article');
          block.className = 'print-report';
          block.style.cssText = 'font-family:Arial,sans-serif;color:#111;padding:8px 12px 24px;';
          block.innerHTML = reportHtml(report);
          container.appendChild(block);
        });
        return true;
      }

      /* =========================================================
         EXPORT PDF (dibuat langsung di browser, tanpa library)
         ========================================================= */
      // Lebar huruf Helvetica (ASCII 32-126) per 1000 unit
      const PDF_W = ('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 ' +
        '278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 ' +
        '278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584')
        .split(' ').map(Number);

      // Font standar PDF hanya mendukung huruf Latin; emoji dan simbol lain diganti
      function pdfClean(t) {
        return String(t ?? '')
          .replace(/→/g, '->').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
          .replace(/•/g, '-').replace(/\t/g, ' ').replace(/\r/g, '')
          .replace(/[^\n\x20-\x7E\xA0-\xFF]/gu, '?');
      }

      function pdfWidth(t, size, bold) {
        let w = 0;
        for (const ch of t) w += PDF_W[ch.charCodeAt(0) - 32] || 600;
        return (w * size / 1000) * (bold ? 1.08 : 1);
      }

      function pdfWrap(text, size, maxW, bold) {
        const out = [];
        pdfClean(text).split('\n').forEach((para) => {
          let line = '';
          para.split(' ').forEach((word) => {
            const test = line ? `${line} ${word}` : word;
            if (pdfWidth(test, size, bold) <= maxW) { line = test; return; }
            if (line) out.push(line);
            line = '';
            for (const ch of word) {
              if (pdfWidth(line + ch, size, bold) > maxW) { out.push(line); line = ''; }
              line += ch;
            }
          });
          out.push(line);
        });
        return out;
      }

      function loadJpeg(dataUrl) {
        return new Promise((resolve) => {
          const img = new Image();
          img.onerror = () => resolve(null);
          img.onload = () => {
            try {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0);
            resolve({ w: c.width, h: c.height, bin: atob(c.toDataURL('image/jpeg', 0.92).split(',')[1]) });
            } catch { resolve(null); }
          };
          img.src = dataUrl;
        });
      }

      // Judul dan baris isi dipakai bersama oleh PDF dan preview
      function pdfTitle(report) {
        if (report.category === 'psb') {
          const type = String(report.data?.jenisPekerjaan || '').toUpperCase();
          return `LAPORAN PEKERJAAN ${['MIG', 'DISM'].includes(type) ? type : 'PSB'}`;
        }
        if (report.category === 'dist') return 'LAPORAN PEKERJAAN DISTRIBUSI';
        return `LAPORAN ${FORMS[report.category].label.toUpperCase()}`;
      }

      function pdfRows(report) {
        const psbLabels = { teknisi: 'Nama Teknisi', alamat: 'Alamat Pemasangan', odp: 'Nama ODP', redamanOdp: 'Sinyal/Redaman tx/rx' };
        const rows = [];
        if (report.category === 'psb') rows.push(['Jenis Pekerjaan', String(report.data?.jenisPekerjaan || 'PSB').toUpperCase()]);
        FORMS[report.category].fields.forEach((f) => {
          if (f.secret) return;
          const raw = reportFieldRaw(report, f);
          if (!raw) return;
          // data lama: paket sudah tampil dari kolom tambahan "Paket"
          if (f.name === 'paketBerlangganan' && !report.data?.paketBerlangganan) return;
          let value = fieldValue(f, raw);
          // "Lainnya" hanya nama opsi: tampilkan isian teknisinya saja
          if (f.type === 'checks') {
            value = String(value).split('\n').map((item) => item.replace(/^Lainnya(:\s*|$)/, '')).filter(Boolean).join('\n');
            if (!value) return;
          }
          if (f.name === 'password' && !state.showPassword) value = '(disembunyikan)';
          if (f.type === 'time' && /^\d{1,2}:\d{2}$/.test(value)) value = `${value.replace(':', '.')} WIB`;
          rows.push([(report.category === 'psb' && psbLabels[f.name]) || f.label, String(value)]);
        });
        if (report.gps) {
          rows.push(['Koordinat GPS', report.gps]);
          const p = parseCoordsFromText(report.gps);
          if (p) rows.push(['Google Maps', `https://www.google.com/maps?q=${p.lat},${p.lng}`]);
        }
        (report.customFields || []).forEach((c) => rows.push([c.label || 'Info', c.value || '-']));
        return rows;
      }

      async function buildPdf(report) {
        const PW = 595, PH = 842, M = 40;
        const pages = [];
        const images = [];
        let page, y;
        const newPage = () => { page = { ops: [], links: [], imgs: [] }; pages.push(page); y = PH - M; };
        const need = (h) => { if (y - h < M) newPage(); };
        const esc = (t) => t.replace(/([\\()])/g, '\\$1');
        const write = (t, x, yy, size, bold) => {
          page.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${yy.toFixed(2)} Td (${esc(t)}) Tj ET`);
        };
        const rule = () => { page.ops.push(`0.8 G ${M} ${y.toFixed(2)} m ${PW - M} ${y.toFixed(2)} l S 0 G`); };

        newPage();
        const logo = await loadJpeg('logo.png'); // file logo di folder yang sama dengan index.html
        if (logo) {
          const w = 95, h = w * logo.h / logo.w;
          page.imgs.push(images.length);
          page.ops.push(`q ${w} 0 0 ${h.toFixed(2)} ${M - 15} ${(PH - 22 - h).toFixed(2)} cm /Im${images.length} Do Q`);
          images.push(logo);
        }
        const center = (text, size, bold) => {
          const t = pdfClean(text);
          write(t, ((PW - pdfWidth(t, size, bold)) / 2).toFixed(2), y, size, bold);
        };
        y = PH - 52;
        center(pdfTitle(report), 16, true);
        y -= 18;
        rule();
        y -= 22;
        center(`ID: ${report.id}  |  Dibuat: ${formatDateTimeDisplay(report.createdAt)}`, 10, false);
        y -= 20;

        const row = (label, value) => {
          const keys = pdfWrap(label, 10, 135, true);
          const vals = pdfWrap(value, 10, PW - M - 325, false);
          const n = Math.max(keys.length, vals.length);
          for (let i = 0; i < n; i++) {
            need(14);
            y -= 14;
            if (keys[i]) write(keys[i], 140, y, 10, true);
            if (i === 0) write(':', 298, y, 10, false);
            if (vals[i]) {
              write(vals[i], 325, y, 10, false);
              const url = (vals[i].match(/https?:\/\/\S+/) || [])[0];
              // Link dipasang hanya jika URL utuh dalam satu baris
              if (url && String(value).split(/\s+/).includes(url)) {
                page.links.push({ url, rect: [325, y - 2, PW - M, y + 10] });
              }
            }
          }
          y -= 8;
        };

        pdfRows(report).forEach(([label, value]) => row(label, value));

        const photos = [];
        for (const p of report.photos || []) {
          const jpg = await loadJpeg(p.dataUrl);
          if (jpg) photos.push({ ...jpg, caption: p.caption || p.name || 'Foto' });
        }
        if (photos.length) {
          const cw = (PW - 2 * M - 12) / 2, ch = 190;
          newPage(); // dokumentasi selalu mulai di halaman baru
          y -= 16;
          write(`DOKUMENTASI (${photos.length} foto)`, M, y, 13, true);
          y -= 8;
          rule();
          y -= 12;
          for (let i = 0; i < photos.length; i += 2) {
            need(ch + 20);
            photos.slice(i, i + 2).forEach((ph, col) => {
              const scale = Math.min(cw / ph.w, ch / ph.h);
              const w = ph.w * scale, h = ph.h * scale;
              const x = M + col * (cw + 12);
              const name = `Im${images.length}`;
              images.push(ph);
              page.imgs.push(images.length - 1);
              page.ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${(y - h).toFixed(2)} cm /${name} Do Q`);
              write(pdfWrap(ph.caption, 8, cw - 8, false)[0], x, y - ch - 11, 8, false);
            });
            y -= ch + 22;
          }
        }

        // Susun objek PDF
        const objs = [];
        const add = (body) => { objs.push(body); return objs.length; };
        add('<< /Type /Catalog /Pages 2 0 R >>');
        add('');
        add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
        add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
        const imgIds = images.map((im) => add(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bin.length} >>\nstream\n${im.bin}\nendstream`));
        const kids = pages.map((pg) => {
          const content = pg.ops.join('\n');
          const cid = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
          const annots = pg.links.map((l) => add(`<< /Type /Annot /Subtype /Link /Rect [${l.rect.join(' ')}] /Border [0 0 0] /A << /S /URI /URI (${esc(l.url)}) >> >>`));
          const xo = pg.imgs.map((i) => `/Im${i} ${imgIds[i]} 0 R`).join(' ');
          return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${xo} >> >> /Contents ${cid} 0 R /Annots [${annots.map((a) => `${a} 0 R`).join(' ')}] >>`);
        });
        objs[1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;

        let pdf = '%PDF-1.4\n';
        const offsets = objs.map((body, i) => {
          const at = pdf.length;
          pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
          return at;
        });
        const xref = pdf.length;
        pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` +
          offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('') +
          `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
        // Setiap karakter = 1 byte
        return Uint8Array.from(pdf, (c) => c.charCodeAt(0) & 255);
      }

      function renderKpi() {
        if (state.user?.role !== 'admin') return;
        const type = $('kpiPeriodType').value;
        const period = $('kpiPeriod').value;
        let reports = getLocalReports();
        if (type === 'month' && period) {
          reports = reports.filter((report) => {
            const date = report.data?.tanggal || report.createdAt || '';
            return String(date).startsWith(period);
          });
        } else if (type === 'year' && period) {
          const year = String(period).slice(0, 4);
          reports = reports.filter((report) => {
            const date = report.data?.tanggal || report.createdAt || '';
            return String(date).startsWith(year);
          });
        }

        const technicians = new Set();
        const counts = {};
        reports.forEach((report) => {
          const names = String(report.data?.teknisi || report.owner || '').split(/[,&]+/).map((name) => name.trim()).filter(Boolean);
          names.forEach((name) => technicians.add(name));
          names.forEach((name) => {
            counts[name] ||= { psb: 0, mnt: 0, dist: 0, total: 0 };
            if (counts[name][report.category] !== undefined) counts[name][report.category]++;
            counts[name].total++;
          });
        });

        const ranked = [...technicians].sort((a, b) => counts[b].total - counts[a].total);
        const categoryTotals = reports.reduce((totals, report) => {
          if (totals[report.category] !== undefined) totals[report.category]++;
          totals.total++;
          return totals;
        }, { psb: 0, mnt: 0, dist: 0, total: 0 });

        const topName = ranked[0] || '-';
        const topItem = ranked[0] ? counts[topName] : { psb: 0, mnt: 0, dist: 0, total: 0 };
        const maxCategory = Math.max(categoryTotals.psb, categoryTotals.mnt, categoryTotals.dist, 1);
        const bar = (label, value, color) => `
          <div style="margin:10px 0;">
            <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;"><strong>${escapeHtml(label)}</strong><span>${value}</span></div>
            <div style="height:10px;background:#e2e8f0;border-radius:999px;overflow:hidden;"><div style="width:${Math.round(value / maxCategory * 100)}%;height:100%;background:${color};border-radius:999px;"></div></div>
          </div>`;

        const monthly = {};
        reports.forEach((report) => {
          const date = String(report.data?.tanggal || report.createdAt || '');
          const key = /^\d{4}-\d{2}/.test(date) ? date.slice(0, 7) : '-';
          if (key === '-') return;
          monthly[key] ||= { psb: 0, mnt: 0, dist: 0 };
          if (monthly[key][report.category] !== undefined) monthly[key][report.category]++;
        });
        const monthKeys = Object.keys(monthly).sort();
        const monthMax = Math.max(...monthKeys.map((key) => monthly[key].psb + monthly[key].mnt + monthly[key].dist), 1);
        const trend = monthKeys.map((key) => {
          const item = monthly[key];
          const total = item.psb + item.mnt + item.dist;
          const height = Math.max(8, Math.round(total / monthMax * 130));
          return `<div title="${escapeHtml(key)}: ${total} laporan" style="height:150px;width:34px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:5px;">
            <span style="font-size:11px;font-weight:700;">${total}</span>
            <div style="height:${height}px;width:22px;background:linear-gradient(180deg,#2563eb,#60a5fa);border-radius:6px 6px 2px 2px;display:flex;overflow:hidden;flex-direction:column-reverse;">
              <div style="height:${Math.round(item.psb / total * height)}px;background:#2563eb;"></div>
              <div style="height:${Math.round(item.mnt / total * height)}px;background:#d97706;"></div>
              <div style="height:${Math.round(item.dist / total * height)}px;background:#0d9488;"></div>
            </div>
            <span style="font-size:10px;color:#64748b;">${escapeHtml(key.slice(5))}</span>
          </div>`;
        }).join('');

        const technicianCategory = $('kpiTechnicianCategory')?.value || 'all';
        const categoryReports = technicianCategory === 'all'
          ? reports
          : reports.filter((report) => report.category === technicianCategory);
        const technicianCategoryCounts = {};
        categoryReports.forEach((report) => {
          const names = String(report.data?.teknisi || report.owner || '')
            .split(/[,&]+/)
            .map((name) => name.trim())
            .filter(Boolean);
          names.forEach((name) => {
            technicianCategoryCounts[name] = (technicianCategoryCounts[name] || 0) + 1;
          });
        });
        const technicianCategoryRows = Object.entries(technicianCategoryCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 20);
        const technicianCategoryMax = Math.max(...technicianCategoryRows.map(([, value]) => value), 1);
        const technicianCategoryLabel = technicianCategory === 'psb'
          ? 'PSB'
          : technicianCategory === 'mnt'
            ? 'Maintenance'
            : technicianCategory === 'dist'
              ? 'Distribusi'
              : 'Semua Pekerjaan';
        const technicianCategoryColor = technicianCategory === 'psb'
          ? '#2563eb'
          : technicianCategory === 'mnt'
            ? '#d97706'
            : technicianCategory === 'dist'
              ? '#0d9488'
              : '#334155';
        const technicianCategoryChart = technicianCategoryRows.length
          ? technicianCategoryRows.map(([name, value]) => `
              <div style="margin:8px 0;">
                <div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;margin-bottom:4px;">
                  <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(name)}</strong>
                  <span>${value}</span>
                </div>
                <div style="height:9px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                  <div style="width:${Math.round(value / technicianCategoryMax * 100)}%;height:100%;background:${technicianCategoryColor};border-radius:999px;"></div>
                </div>
              </div>`).join('')
          : '<div class="empty-state">Tidak ada data teknisi untuk filter ini.</div>';

        const rows = ranked.map((name) => {
          const item = counts[name];
          const dominant = [['PSB', item.psb], ['Maintenance', item.mnt], ['Distribusi', item.dist]]
            .sort((a, b) => b[1] - a[1])[0];
          const max = Math.max(item.psb, item.mnt, item.dist, 1);
          return `<tr>
            <td><strong>${escapeHtml(name)}</strong></td>
            <td><span style="color:#2563eb;font-weight:700;">${item.psb}</span></td>
            <td><span style="color:#d97706;font-weight:700;">${item.mnt}</span></td>
            <td><span style="color:#0d9488;font-weight:700;">${item.dist}</span></td>
            <td><strong>${item.total}</strong></td>
            <td><span style="display:inline-block;padding:4px 8px;border-radius:999px;background:#f1f5f9;font-size:12px;">${escapeHtml(dominant[0])}</span></td>
          </tr>`;
        }).join('');

        $('kpiContent').innerHTML = `
          <div style="display:grid;grid-template-columns:repeat(4,minmax(140px,1fr));gap:10px;margin-bottom:14px;">
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:14px;"><small>Total Laporan</small><div style="font-size:26px;font-weight:800;">${categoryTotals.total}</div></div>
            <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:14px;"><small>PSB</small><div style="font-size:26px;font-weight:800;color:#2563eb;">${categoryTotals.psb}</div></div>
            <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:14px;"><small>Maintenance</small><div style="font-size:26px;font-weight:800;color:#d97706;">${categoryTotals.mnt}</div></div>
            <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:12px;padding:14px;"><small>Distribusi</small><div style="font-size:26px;font-weight:800;color:#0d9488;">${categoryTotals.dist}</div></div>
          </div>
          <div style="display:grid;grid-template-columns:minmax(220px,1fr) minmax(260px,1.4fr);gap:12px;margin-bottom:14px;">
            <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;">
              <h3 style="font-size:14px;margin-bottom:8px;">Laporan per Kategori</h3>
              ${bar('PSB', categoryTotals.psb, '#2563eb')}
              ${bar('Maintenance', categoryTotals.mnt, '#d97706')}
              ${bar('Distribusi', categoryTotals.dist, '#0d9488')}
            </div>
            <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;overflow-x:auto;">
              <h3 style="font-size:14px;margin-bottom:8px;">Tren Bulanan</h3>
              <div style="display:flex;gap:8px;align-items:flex-end;min-height:150px;">${trend || '<div class="empty-state" style="width:100%;">Tidak ada data tren.</div>'}</div>
            </div>
          </div>
          <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
              <h3 style="font-size:14px;">Grafik Teknisi - ${escapeHtml(technicianCategoryLabel)}</h3>
              <span style="font-size:12px;color:#64748b;">${categoryReports.length} laporan</span>
            </div>
            ${technicianCategoryChart}
          </div>
          ${ranked.length ? `<div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><h3 style="font-size:14px;">Performa Teknisi</h3><span style="font-size:12px;color:#64748b;">Teraktif: <strong>${escapeHtml(topName)}</strong> (${topItem.total})</span></div><div class="table-wrap"><table><thead><tr><th>Teknisi</th><th>PSB</th><th>Maintenance</th><th>Distribusi</th><th>Total</th><th>Dominan</th></tr></thead><tbody>${rows}</tbody></table></div></div>` : '<div class="empty-state">Tidak ada data pada periode yang dipilih.</div>'}`;
      }

      function printBast(report) {
        if (!Object.prototype.hasOwnProperty.call(state.secrets, report.id) &&
            !window.confirm('Kredensial tidak tersimpan dan tidak tersedia pada sesi ini. Tetap cetak BAST dengan lampiran kredensial kosong?')) return;

        const data = { ...(report.data || {}), ...(state.secrets[report.id] || {}) };
        const value = (key) => escapeHtml(data[key] || '');
        const blank = (key, length = 6) => data[key] ? `<u>${value(key)}</u>` : '_'.repeat(length);
        const box = (key, option) => String(data[key] || '').split('\n').includes(option) ? '&#9745;' : '&#9744;';
        const boxes = (key, options) => options.map((option) => `${box(key, option)} ${option}`).join(' &nbsp; ');
        const date = data.tanggal ? data.tanggal.split('-').reverse().join(' / ') : '_____ / _____ / 20____';
        const longDate = data.tanggal
          ? new Date(`${data.tanggal}T00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
          : '_____ ______________ 20____';
        const keyValueTable = (rows) => `<table class="kv">${rows.map(([key, cell]) => `<tr><th>${key}</th><td>${cell}</td></tr>`).join('')}</table>`;
        const gridTable = (headings, rows) => `<table><tr>${headings.map((heading) => `<th class="h">${heading}</th>`).join('')}</tr>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</table>`;
        const heading = (title, subtitle) => `<div class="kop"><div class="brand"><strong>BESTARI NETWORK</strong><span>Connecting Our Life &bull; bestarinetwork.com</span></div><div class="judul"><b>${title}</b><span>${subtitle}</span></div></div>`;
        const signature = (left, right) => `<p class="tempat">${value('lokasiTtd') || 'Lokasi'}, ${longDate}</p><div class="ttd"><div><b>${left}</b><i></i>Nama Jelas &amp; Tanda Tangan</div><div><b>${right}</b><i></i>Bestari Network</div></div>`;
        const extra = (report.customFields || []).map((field) => `<br>${escapeHtml(field.label || 'Info')}: ${escapeHtml(field.value || '-')}`).join('');
        const channels = (count) => Array.from({ length: count }, (_, index) => index + 1);

        let html = `<section class="lembar">${heading('FORMULIR INSTALASI, KONFIGURASI &amp; BAST CCTV', 'Berita Acara Serah Terima &amp; Dokumentasi Teknis Lapangan')}
          <table class="kv"><tr><th>No. Formulir / SPK</th><td>${data.noSpk ? value('noSpk') : 'BN/CCTV/_______/20____'}</td><th>Tanggal Instalasi</th><td>${date}</td></tr>
          <tr><th>Teknisi Bertugas</th><td>1. ${value('teknisi')}<br>2. ${value('teknisi2')}</td><th>No. HP / Jam Selesai</th><td>${blank('noHpTeknisi', 14)} / ${blank('jamSelesai')} WIB</td></tr></table>
          <h4>A. INFORMASI KLIEN / PELANGGAN</h4>
          ${keyValueTable([['Nama Klien / Instansi', value('namaPelanggan')], ['Alamat Pemasangan', value('alamat')], ['Nama PIC (Penanggung Jawab)', value('pic')], ['No. WA/HP', value('noPic')]])}
          <h4>B. INVENTARIS PERANGKAT UTAMA (DVR / NVR &amp; HDD)</h4>
          ${gridTable(['Perangkat', 'Merk &amp; Tipe / Model', 'Kapasitas', 'Serial Number (S/N)'], [['DVR / NVR', 'dvr', 'CH'], ['Hard Disk (HDD)', 'hdd', ''], ['Power Supply / PoE', 'psu', ''], ['UPS / Rack (Opsional)', 'ups', '']].map(([title, key, unit]) => [title, value(`${key}Merk`), `${value(`${key}Kap`)} ${unit}`, value(`${key}Sn`)]))}
          <h4>C. DAFTAR KAMERA &amp; PEMETAAN TITIK (CHANNEL MAPPING)</h4>
          ${gridTable(['CH', 'Jenis (In / Out)', 'Merk / Tipe &amp; Resolusi', 'Serial Number (S/N)', 'Lokasi / Titik Pemasangan'], channels(8).map((number) => [number, value(`cam${number}Jenis`), value(`cam${number}Merk`), value(`cam${number}Sn`), value(`cam${number}Lokasi`)]))}
          <h4>D. KREDENSIAL AKSES &amp; KEAMANAN (RAHASIA)</h4>
          <p>Rincian kredensial diserahkan kepada Pemilik / PIC pada lampiran terpisah.</p>
          <h4>E. KONFIGURASI JARINGAN &amp; SISTEM</h4>
          ${keyValueTable([['Metode &amp; IP Lokal DVR/NVR', `${boxes('metodeIp', ['DHCP', 'Static IP'])} | IP: ${blank('ip', 15)} | GW: ${blank('gateway', 15)}`],
            ['Subnet / Port Forwarding', `Subnet: ${blank('subnet', 15)} | HTTP: ${blank('portHttp')} Server: ${blank('portServer')} RTSP: ${blank('portRtsp')}`],
            ['Mode Perekaman &amp; Durasi', `${boxes('modeRekam', ['Continuous (24 Jam)', 'Motion Detection', 'Schedule'])} | Est. Simpan: &plusmn; ${blank('estSimpan')} Hari`],
            ['Waktu &amp; Fitur Tambahan', boxes('fitur', ['WIB / NTP Sesuai', 'Dual Light / Smart Hybrid', 'Two-Way Audio', 'Human Detection'])]])}
          <h4>F. INFRASTRUKTUR &amp; CATATAN TEKNIS LAPANGAN</h4>
          ${keyValueTable([['Material Kabel Terpakai', `Coaxial / LAN: &plusmn; ${blank('kabelLan')} m | Kabel Listrik: &plusmn; ${blank('kabelListrik')} m | Pipa Conduit: ${blank('conduit')} btg`], ['Catatan lapangan', value('catatan') + extra]])}
          <h4>G. CHECKLIST UJI FUNGSI (QUALITY CONTROL)</h4>
          ${gridTable(['No', 'Item Pemeriksaan', 'OK', 'Tidak', 'Catatan'], QC_ITEMS.map((item, index) => [index + 1, escapeHtml(item), box(`qc${index + 1}`, 'OK'), box(`qc${index + 1}`, 'Tidak'), value(`qc${index + 1}Note`)]))}
          <h4>H. PERNYATAAN SERAH TERIMA (BAST)</h4>
          <p>Dengan ini menyatakan bahwa pekerjaan instalasi dan konfigurasi perangkat CCTV oleh tim teknisi <b>Bestari Network</b> telah selesai dilaksanakan dengan baik, seluruh perangkat berfungsi normal sesuai hasil uji fungsi di atas, serta kredensial akses (username, password, dan verification code) telah diserahkan sepenuhnya kepada pihak Klien.</p>
          ${signature('Pihak Klien / Penerima,', 'Teknisi Pelaksana,')}</section>`;

        html += `<section class="lembar">${heading('LAMPIRAN KREDENSIAL AKSES &amp; KEAMANAN', 'Dokumen Rahasia Khusus Pemilik / PIC Sistem CCTV')}
          <p class="awas"><b>PERHATIAN - DOKUMEN RAHASIA:</b> Lembar ini memuat informasi akses penuh ke sistem CCTV Anda. Simpan di tempat yang aman dan jangan bagikan kata sandi atau kode verifikasi kepada pihak yang tidak berkepentingan. Kredensial tidak disimpan di aplikasi setelah sesi ini.</p>
          <h4>1. IDENTITAS SISTEM &amp; KLIEN</h4>
          ${keyValueTable([['Nama Klien / Instansi', value('namaPelanggan')], ['No. Formulir / SPK', `${value('noSpk')} | Tanggal Serah Terima: ${date}`], ['Merk / Tipe DVR / NVR', value('dvrMerk')], ['Serial Number (S/N)', value('dvrSn')]])}
          <h4>2. AKSES PERANGKAT LOKAL (DVR / NVR / MONITOR)</h4>
          ${keyValueTable([['Username Admin', value('userAdmin')], ['Password Admin', value('passAdmin')], ['Username Operator (Jika Ada)', value('userOp')], ['Password Operator (Jika Ada)', value('passOp')],
            ['Pola Kunci Layar (Pattern)', `<span class="pola">${polaSvg(parsePola(data.pola), 96)}</span> ${data.pola ? 'Angka = urutan, panah = arah pola.' : 'Beri nomor atau panah pada titik sesuai urutan pola.'}`], ['Email / No. HP Pemulihan', value('pemulihan')]])}
          <h4>3. AKSES APLIKASI MOBILE / CLOUD (ONLINE VIEW)</h4>
          ${keyValueTable([['Nama Aplikasi', `${boxes('namaApp', ['Hik-Connect', 'DMSS', 'XMEye', 'Lainnya'])}: ${value('appLain')}`], ['Akun (Email / No. HP)', value('akunApp')], ['Password Akun Aplikasi', value('passApp')], ['Verification / Encryption Code', value('kodeVerif')], ['IP Lokal DVR / NVR', `${value('ip')} | Port HTTP/Server: ${value('portHttp')} / ${value('portServer')}`]])}
          <h4>4. PERTANYAAN KEAMANAN</h4>
          ${keyValueTable([['Pertanyaan 1', value('tanya1')], ['Jawaban 1', value('jawab1')], ['Pertanyaan 2', value('tanya2')], ['Jawaban 2', value('jawab2')]])}
          <h4>5. DAFTAR PERANGKAT YANG MENDAPAT AKSES BERBAGI</h4>
          ${gridTable(['No', 'Nama Pengguna', 'Akun (Email / No. HP)', 'Hak Akses (Live / Playback)'], channels(3).map((number) => [number, value(`share${number}Nama`), value(`share${number}Akun`), value(`share${number}Hak`)]))}
          <h4>6. PANDUAN SINGKAT KEAMANAN UNTUK PEMILIK</h4>
          <ul><li>Ganti kata sandi secara berkala (minimal setiap 6 bulan sekali).</li><li>Untuk berbagi akses, gunakan fitur <b>Share Device</b> pada aplikasi dan jangan berikan kata sandi Admin utama.</li><li>Jika lupa kata sandi, gunakan email pemulihan atau jawaban pertanyaan keamanan. Bila masih terkendala, hubungi layanan teknis <b>Bestari Network</b>.</li></ul>
          ${signature('Diterima Oleh (Pemilik / PIC),', 'Diserahkan Oleh (Teknisi),')}</section>`;

        if ((report.photos || []).length) {
          html += `<section class="lembar">${heading('DOKUMENTASI FOTO', value('namaPelanggan'))}<div class="foto">${report.photos.map((photo) => `<figure><img src="${escapeHtml(photo.dataUrl)}" alt=""><figcaption>${escapeHtml(photo.caption || photo.name)}</figcaption></figure>`).join('')}</div></section>`;
        }

        const container = $('printReports');
        container.className = 'bast';
        container.innerHTML = html;
        window.addEventListener('afterprint', () => {
          container.innerHTML = '';
          container.className = '';
          delete state.secrets[report.id];
        }, { once: true });
        setTimeout(() => window.print(), 200);
      }

      async function exportPdf(report) {
        if (!report || !FORMS[report.category]) return;
        if (report.category === 'cctv') {
          printBast(report);
          return;
        }
        try {
          const bytes = await buildPdf(report);
          const blob = new Blob([bytes], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          state.pdfPreviewUrl = url;
          state.pdfPreviewName = `Laporan-${report.category.toUpperCase()}-${getReportDisplayLabel(report).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kerja'}-${report.id}.pdf`;
          $('pdfPreviewContent').innerHTML = reportHtml(report);
          splitPreviewPages();
          $('modalPdfPreview').classList.remove('hidden');
        } catch (err) {
          console.error(err);
          showToast('Gagal membuat PDF.', 'error');
        }
      }

      function showSavedBanner(report, message) {
        state.lastSaved = report;
        $('savedBannerText').textContent = `${message} (${report.id})`;
        $('savedBanner').classList.remove('hidden');
        $('savedBanner').scrollIntoView({ block: 'center' });
      }

      /* =========================================================
         LIGHTBOX
         ========================================================= */
      function openLightbox(photos, idx) {
        if (!Array.isArray(photos) || photos.length === 0) return;
        state.lbPhotos = photos;
        state.lbIndex = Math.max(0, Math.min(idx, photos.length - 1));
        updateLightbox();
        $('lightbox').classList.remove('hidden');
      }

      function updateLightbox() {
        const p = state.lbPhotos[state.lbIndex];
        if (!p) return;
        $('lbCounter').textContent = `${state.lbIndex + 1} / ${state.lbPhotos.length}`;
        $('lbImage').src = p.dataUrl;
        $('lbCaption').textContent = p.caption || p.name || 'Foto Dokumentasi';
        $('lbMeta').textContent = `${p.name || 'foto.jpg'} • ${Math.max(1, Math.round((p.sizeBytes || 0) / 1024))} KB`;
        $('btnLbPrev').classList.toggle('hidden', state.lbPhotos.length <= 1);
        $('btnLbNext').classList.toggle('hidden', state.lbPhotos.length <= 1);
      }

      /* =========================================================
         INIT & EVENT LISTENERS
         ========================================================= */
      function init() {
        updateHomeSummary();
        setInterval(() => {
          if (document.hidden) return;
          syncCloudState(false).then((ok) => {
            if (ok) {
              updateHomeSummary();
              if (!$('devPanel').classList.contains('hidden')) renderDevPanel();
            }
          }).catch((error) => updateCloudSyncStatus(error.message));
        }, 300000);

        // Navigasi
        $('btnBrandHome').addEventListener('click', () => navigateTo('home'));
        $('navHome').addEventListener('click', () => navigateTo('home'));
        $('navPsb').addEventListener('click', () => navigateTo('psb'));
        $('navMnt').addEventListener('click', () => navigateTo('mnt'));
        $('navDist').addEventListener('click', () => navigateTo('dist'));
        $('navCctv').addEventListener('click', () => navigateTo('cctv'));
        $('btnBackHome').addEventListener('click', () => navigateTo('home'));
        $('cardOpenPsb').addEventListener('click', () => navigateTo('psb'));
        $('cardOpenMnt').addEventListener('click', () => navigateTo('mnt'));
        $('cardOpenDist').addEventListener('click', () => navigateTo('dist'));
        $('cardOpenCctv').addEventListener('click', () => navigateTo('cctv'));
        $('adminOpenCctv').addEventListener('click', () => navigateTo('cctv'));

        // GPS widget listeners
        $('btnCaptureGps').addEventListener('click', () => {
          handleCaptureGPS(state.activeForm === 'home' ? 'psb' : state.activeForm);
        });

        $('btnCheckMaps').addEventListener('click', () => {
          const parsed = parseCoordsFromText($('gpsInput').value);
          if (!parsed) {
            showGpsStatus('warn', 'Masukkan koordinat valid terlebih dahulu (contoh: -6.597147, 106.806039) untuk membuka Google Maps.', true);
            showToast('Koordinat GPS belum valid.', 'error');
            return;
          }
          $('gpsInput').value = parsed.formatted;
          window.open(`https://www.google.com/maps?q=${parsed.lat},${parsed.lng}`, '_blank', 'noopener,noreferrer');
        });

        $('gpsInput').addEventListener('paste', (e) => {
          setTimeout(() => {
            const parsed = parseCoordsFromText(e.target.value);
            if (parsed) {
              e.target.value = parsed.formatted;
              showGpsStatus('success', `Koordinat dirapikan otomatis: ${parsed.formatted}.`, false);
              showToast('Koordinat diekstrak dari tempelan!', 'success');
            }
          }, 0);
        });

        $('gpsInput').addEventListener('blur', (e) => {
          const raw = e.target.value.trim();
          if (!raw) return;
          const parsed = parseCoordsFromText(raw);
          if (parsed && parsed.formatted !== raw) {
            e.target.value = parsed.formatted;
            showGpsStatus('success', `Koordinat dirapikan otomatis: ${parsed.formatted}.`, false);
          }
        });

        // Custom fields & photo listeners
        $('btnAddCustom').addEventListener('click', () => {
          state.customFields.push({ label: '', value: '' });
          renderCustomFields();
        });

        $('btnPickPhoto').addEventListener('click', () => $('inputPickPhoto').click());
        $('btnTakePhoto').addEventListener('click', () => $('inputTakePhoto').click());
        $('inputPickPhoto').addEventListener('change', (e) => { addPhotos(e.target.files); e.target.value = ''; });
        $('inputTakePhoto').addEventListener('change', (e) => { addPhotos(e.target.files); e.target.value = ''; });

        const dz = $('photoDropzone');
        ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('dragover'); }));
        ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('dragover'); }));
        dz.addEventListener('drop', (e) => addPhotos(e.dataTransfer.files));

        // Submit / Copy WA / Reset / Cancel Edit
        $('reportForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const form = $('reportForm');
          if (!form.checkValidity()) {
            form.reportValidity();
            showToast('Lengkapi kolom wajib terlebih dahulu.', 'error');
            return;
          }
          const button = $('btnSubmitReport');
          if (button.disabled) return;
          button.disabled = true;
          const collected = collectForm();
          const editing = state.editingId;
          const secretData = {};
          FORMS[collected.category].fields.filter((field) => field.secret).forEach((field) => {
            secretData[field.name] = collected.data[field.name] || '';
          });
          const safeCollected = stripSecretFields(collected);
          try {
            const saved = await api(editing ? 'PUT' : 'POST', editing ? 'reports/' + encodeURIComponent(editing) : 'reports', safeCollected);
            if (collected.category === 'cctv') state.secrets[saved.id] = secretData;
            renderForm(collected.category, null);
            showSavedBanner(saved, editing ? 'Laporan berhasil diperbarui' : 'Laporan berhasil disimpan');
            showToast('Laporan tersimpan di browser.', 'success');
            await refreshReports();
          } catch (err) {
            report_error(err);
          } finally {
            button.disabled = false;
          }
        });

        $('btnSavedPdf').addEventListener('click', () => exportPdf(state.lastSaved));
        $('btnSavedWa').addEventListener('click', () => copyToClipboard(formatWhatsApp(state.lastSaved)));

        $('btnCopyWa').addEventListener('click', () => {
          const draft = collectForm();
          const safeDraft = stripSecretFields(draft);
          copyToClipboard(formatWhatsApp({ ...safeDraft, id: state.editingId || 'DRAFT' }));
        });

        $('btnResetForm').addEventListener('click', () => {
          openConfirm('Reset Formulir', 'Kosongkan seluruh isian dan foto pada formulir ini?', 'Reset', () => {
            renderForm(state.activeForm, null);
            showToast('Formulir direset.');
          });
        });

        $('btnCancelEdit').addEventListener('click', () => {
          renderForm(state.activeForm, null);
          showToast('Mode edit dibatalkan.');
        });

        // Masuk, keluar, sandi, akun
        $('formLogin').addEventListener('submit', async (e) => {
          e.preventDefault();
          const button = e.currentTarget.querySelector('button[type="submit"]');
          if (button.disabled) return;
          button.disabled = true;
          button.textContent = 'Memproses...';
          const slow = setTimeout(() => showToast('Login lebih dari 20 detik. Cek koneksi internet, lalu muat ulang halaman.', 'error', 10000), 20000);
          try {
            const user = await api('POST', 'login', {
              username: $('loginUser').value,
              password: $('loginPass').value
            });
            $('loginPass').value = '';
            applyUser(user);
          } catch (err) {
            report_error(err);
          } finally {
            clearTimeout(slow);
            button.disabled = false;
            button.textContent = 'Masuk';
          }
        });
        const openArchive = () => {
          $('devPanel').classList.remove('hidden');
          renderDevPanel();
          refreshReports().catch(report_error);
        };
        $('navDev').addEventListener('click', openArchive);
        $('btnHomeOpenDev').addEventListener('click', openArchive);
        const openSettings = () => {
          if (!state.user) return;
          $('modalKpi').classList.add('hidden');
          $('modalSettings').classList.remove('hidden');
        };
        $('navSettings').addEventListener('click', openSettings);
        $('btnCloseSettings').addEventListener('click', () => $('modalSettings').classList.add('hidden'));
        $('btnSettingsLogout').addEventListener('click', async () => {
          state.secrets = {};
          try { await api('POST', 'logout'); } catch {}
          location.reload();
        });
        $('btnSettingsChangePass')?.addEventListener('click', () => {
          $('modalSettings').classList.add('hidden');
          if (state.user?.role === 'admin') {
            $('btnClosePass').classList.remove('hidden');
            $('modalPass').classList.remove('hidden');
          }
        });
        $('btnSettingsUsers')?.addEventListener('click', () => {
          $('modalSettings').classList.add('hidden');
          if (state.user?.role !== 'admin') return;
          $('userSecret').classList.add('hidden');
          $('modalUsers').classList.remove('hidden');
          renderUsers().catch(report_error);
        });
        $('btnSettingsCloseArchive').addEventListener('click', () => {
          $('modalSettings').classList.add('hidden');
          $('devPanel').classList.add('hidden');
        });
        $('btnClosePass').addEventListener('click', () => $('modalPass').classList.add('hidden'));
        $('formPass').addEventListener('submit', async (e) => {
          e.preventDefault();
          if ($('newPass').value !== $('newPass2').value) return showToast('Ulangan kata sandi tidak sama.', 'error');
          try {
            await api('POST', 'password', { old: $('oldPass').value, new: $('newPass').value });
            $('formPass').reset();
            $('modalPass').classList.add('hidden');
            showToast('Kata sandi diganti.', 'success');
            applyUser(await api('GET', 'me'));
          } catch (err) { report_error(err); }
        });
        $('btnCloseUsers').addEventListener('click', () => { $('userSecret').textContent = ''; $('modalUsers').classList.add('hidden'); });
        $('formUser').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            showSecret(await api('POST', 'users', {
              username: $('newUsername').value,
              name: $('newName').value,
              password: $('newUserPassword').value,
              dashboard: $('newUserDashboard').value
            }));
            $('formUser').reset();
            await renderUsers();
          } catch (err) { report_error(err); }
        });
        document.querySelectorAll('.chk-pass').forEach((box) => box.addEventListener('change', () => {
          state.showPassword = box.checked;
          document.querySelectorAll('.chk-pass').forEach((other) => { other.checked = box.checked; });
        }));
        api('GET', 'me').then(applyUser).catch((error) => {
          $('modalLogin').classList.remove('hidden');
          if (error.status === 401) updateCloudSyncStatus('Masuk untuk sinkronisasi');
          else report_error(error);
        });

        // Developer panel controls
        $('btnCloseDev').addEventListener('click', () => $('devPanel').classList.add('hidden'));
        $('selectAllReports')?.addEventListener('change', () => {
          const ids = getFilteredReports().map((report) => report.id);
          if ($('selectAllReports').checked) ids.forEach((id) => state.selectedReportIds.add(id));
          else ids.forEach((id) => state.selectedReportIds.delete(id));
          renderDevPanel();
        });
        $('btnDeleteSelected')?.addEventListener('click', deleteSelectedReports);
        $('btnExportCsv').addEventListener('click', exportCsv);
        $('btnImportCsv').addEventListener('click', () => $('inputImportCsv').click());
        $('inputImportCsv').addEventListener('change', (e) => {
          const file = e.target.files[0];
          const name = String(file?.name || '').toLowerCase();
          if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
            if (name.includes('distribusi')) importExcel(file, 'dist');
            else if (name.includes('pasang') || name.includes('psb')) importExcel(file, 'psb');
            else importExcel(file, 'mnt');
          }
          else importCsv(file);
          e.target.value = '';
        });
        $('btnPrintPdf').addEventListener('click', () => {
          $('printTitle').textContent = `Cetak / PDF (${reportsToPrint().length} laporan)`;
          $('modalPrint').classList.remove('hidden');
        });
        $('btnClosePrint').addEventListener('click', () => $('modalPrint').classList.add('hidden'));
        $('btnPrintPerPage').addEventListener('click', () => {
          $('modalPrint').classList.add('hidden');
          if (renderPrintReports(true)) printWhenReady();
        });
        $('btnPrintOneFile').addEventListener('click', () => {
          $('modalPrint').classList.add('hidden');
          if (renderPrintReports(false)) printWhenReady();
        });
        const closePdfPreview = () => {
          $('modalPdfPreview').classList.add('hidden');
          $('pdfPreviewContent').innerHTML = '';
          if (state.pdfPreviewUrl) {
            URL.revokeObjectURL(state.pdfPreviewUrl);
            state.pdfPreviewUrl = null;
          }
        };
        $('btnClosePdfPreview').addEventListener('click', closePdfPreview);
        $('btnClosePdfPreviewFooter').addEventListener('click', closePdfPreview);
        $('btnDownloadPdfPreview').addEventListener('click', () => {
          if (!state.pdfPreviewUrl) return;
          const link = document.createElement('a');
          link.href = state.pdfPreviewUrl;
          link.download = state.pdfPreviewName || 'laporan.pdf';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          showToast('PDF berhasil diunduh.', 'success');
        });
        const openKpi = () => {
          if (state.user?.role !== 'admin') return;
          $('modalKpi').classList.remove('hidden');
          if (!$('kpiPeriod').value) $('kpiPeriod').value = new Date().toISOString().slice(0, 7);
          renderKpi();
        };
        $('navKpi').addEventListener('click', openKpi);
        $('adminOpenKpi')?.addEventListener('click', openKpi);
        $('adminOpenArchive')?.addEventListener('click', openArchive);
        $('adminOpenSettings')?.addEventListener('click', openSettings);
        $('btnCloseKpi').addEventListener('click', () => $('modalKpi').classList.add('hidden'));
        $('kpiPeriodType').addEventListener('change', () => {
          const type = $('kpiPeriodType').value;
          $('kpiPeriod').type = type === 'year' ? 'number' : type === 'month' ? 'month' : 'hidden';
          if (type === 'year') $('kpiPeriod').value = String(new Date().getFullYear());
          if (type === 'month') $('kpiPeriod').value = new Date().toISOString().slice(0, 7);
          renderKpi();
        });
        $('kpiPeriod').addEventListener('input', renderKpi);
        $('kpiTechnicianCategory').addEventListener('change', renderKpi);

        // Filter, Search, View toggle
        $('devFilterPills').querySelectorAll('.filter-pill').forEach((p) => {
          p.addEventListener('click', () => {
            $('devFilterPills').querySelectorAll('.filter-pill').forEach((x) => x.classList.remove('active'));
            p.classList.add('active');
            state.devFilter = p.dataset.filter;
            renderDevPanel();
          });
        });
        $('devSearch').addEventListener('input', (e) => { state.devSearch = e.target.value; renderDevPanel(); });
        $('btnViewCards').addEventListener('click', () => {
          state.devView = 'cards';
          $('btnViewCards').classList.add('active');
          $('btnViewTable').classList.remove('active');
          renderDevPanel();
        });
        $('btnViewTable').addEventListener('click', () => {
          state.devView = 'table';
          $('btnViewTable').classList.add('active');
          $('btnViewCards').classList.remove('active');
          renderDevPanel();
        });

        // Confirm modal
        $('btnCloseConfirm').addEventListener('click', closeConfirm);
        $('btnConfirmCancel').addEventListener('click', closeConfirm);
        $('btnConfirmOk').addEventListener('click', () => {
          const cb = state.confirmCb;
          closeConfirm();
          if (typeof cb === 'function') cb();
        });

        // Lightbox
        $('btnCloseLightbox').addEventListener('click', () => $('lightbox').classList.add('hidden'));
        $('btnLbPrev').addEventListener('click', () => {
          state.lbIndex = (state.lbIndex - 1 + state.lbPhotos.length) % state.lbPhotos.length;
          updateLightbox();
        });
        $('btnLbNext').addEventListener('click', () => {
          state.lbIndex = (state.lbIndex + 1) % state.lbPhotos.length;
          updateLightbox();
        });

        document.addEventListener('keydown', (e) => {
          if (!$('lightbox').classList.contains('hidden')) {
            if (e.key === 'Escape') $('lightbox').classList.add('hidden');
            else if (e.key === 'ArrowLeft') $('btnLbPrev').click();
            else if (e.key === 'ArrowRight') $('btnLbNext').click();
          } else if (e.key === 'Escape') {
            if (!$('modalConfirm').classList.contains('hidden')) closeConfirm();
          }
        });
      }

      document.addEventListener('DOMContentLoaded', init);
    })();
