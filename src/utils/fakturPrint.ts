// Generator cetak Faktur Penjualan (Dot Matrix via QZ Tray).
// Dipakai bersama oleh penjualanBrowseView (cetak dari browse) dan
// penjualanFormView (Simpan & Cetak dari form) — supaya keluaran kertas
// selalu sama meski sumber datanya berbeda.

// ── Cetak Faktur Penjualan (Dot Matrix / QZ Tray) ───────────────────────
export const LINES_PER_PAGE = 33;
export const DATA_PER_PAGE = 14;
// header 10 baris + data + separator = paket 25 baris, sisanya diisi blank
// agar baris berikutnya tepat mulai halaman baru.
export const PAGE_FILL = LINES_PER_PAGE - (10 + DATA_PER_PAGE + 1);
// Lebar kertas dipersempit (130 → 110 karakter) supaya tidak jmpol.
export const totalW = 110;
export const colNo = 3, colKode = 11, colNama = 40, colSat = 7, colQty = 9, colDisc = 8, colHrg = 12, colTotal = 13;

// Paksa jadi string dulu: nilai seperti kode barang bisa datang dari DB
// sebagai NUMBER, dan `number.length` = undefined sehingga padding gagal
// (kolom jadi tidak sejajar dengan header).
export const padRight = (str: string | number, len: number): string => {
  const s = String(str ?? "");
  return s.length >= len ? s.substring(0, len) : s + " ".repeat(len - s.length);
};
export const padLeft = (str: string | number, len: number): string => {
  const s = String(str ?? "");
  return s.length >= len ? s.substring(0, len) : " ".repeat(len - s.length) + s;
};
export const fmtFloat = (v: number) => new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(v || 0);

export const formatHeaderLinesFaktur = (data: any): string[] => {
  return [
    padRight(data.perusahaan.nama, 69) + " " + padRight("FAKTUR PENJUALAN", 40),
    padRight(data.perusahaan.alamat + ", " + data.perusahaan.kota, totalW),
    padRight(data.perusahaan.notelp, totalW),
    "",
    padRight("Nomor      : " + data.nomor, 50) + " " + padRight("Customer : " + data.cus_nama, 50),
    padRight("Tanggal    : " + data.tanggal, 50) + " " + padRight(data.cus_alamat, 50),
    padRight("Memo       : " + data.memo, 50) + " " + padRight(data.cus_telp || "", 50),
    "-".repeat(totalW),
    padRight("No", colNo) + " " + padRight("Kode", colKode) + " " + padRight("Nama", colNama) + " " + padRight("Satuan", colSat) + " " + padLeft("Jumlah", colQty) + " " + padLeft("Disc(%)", colDisc) + " " + padLeft("Harga", colHrg) + " " + padLeft("Total", colTotal),
    "-".repeat(totalW),
  ];
};

// ── Blok pembayaran & total (dua kolom: pembayaran | total) ───────────
export interface PrintMoneyLine {
  label: string;
  value: number;
  note?: string;
}

export const MONEY_LABEL_W = 14;
export const MONEY_VALUE_W = 15;
export const MONEY_COL_W = MONEY_LABEL_W + 1 + MONEY_VALUE_W; // 30 karakter
// 4 kolom: pembayaran (kiri) | tanda tangan (tengah) | total (kanan)
// Kolom dilibrary totalW=110 supaya blok summary ikut menyempit.
export const PAY_COL_W = 30;
export const TOT_COL_W = 45;
export const SIG_COL_W = Math.floor((totalW - PAY_COL_W - TOT_COL_W) / 2); // 25 karakter

export const centerText = (text: string, width: number): string => {
  const gap = Math.max(0, Math.floor((width - text.length) / 2));
  return padRight(" ".repeat(gap) + text, width);
};

// Kolom kiri: pembayaran (sampai kembalian)
export const buildPaymentColumn = (data: any): PrintMoneyLine[] => {
  const bayar = Number(data.bayar || 0);
  const voucher = Number(data.voucher || 0);
  const card = Number(data.card || 0);
  const piutang = Number(data.piutang || 0);
  const kembali = Number(data.kembali || 0);

  const lines: PrintMoneyLine[] = [
    { label: "Tunai         :", value: bayar },
  ];
  if (voucher !== 0)
    lines.push({ label: "Voucher       :", value: voucher, note: data.noVoucher });
  if (card !== 0)
    lines.push({
      label: "Card          :",
      value: card,
      note: [data.noCard, data.bankCard].filter(Boolean).join(" - "),
    });
  if (piutang !== 0) lines.push({ label: "Piutang       :", value: piutang });
  const umPenjualan = Number(data.umPenjualan || 0);
  if (umPenjualan !== 0)
    lines.push({ label: "Uang Muka     :", value: umPenjualan, note: data.umNomor || "" });
  lines.push({ label: "Kembalian     :", value: kembali });
  // Catatan: "Kas di Laci" sengaja TIDAK dicetak lagi di faktur —
  // pembayaran cash ditampilkan langsung (Tunai/Kembalian) saja.
  return lines;
};

// Kolom kanan: diskon, total, ppn, ongkir, grand total
export const buildTotalColumn = (data: any): PrintMoneyLine[] => {
  const total = Number(data.total || 0); // sudah termasuk pajak
  const nilai = Number(data.nilai || total); // net sebelum pajak
  const taxamount = Number(data.taxamount || 0);
  const ongkir = Number(data.ongkir || 0);
  const discFaktur = Number(data.discFaktur || 0);
  const pembulatan = Number(data.pembulatan || 0);
  const grandTotal =
    data.totalTagihan !== undefined
      ? Number(data.totalTagihan || 0)
      : Number(data.grandTotal || total + ongkir) - pembulatan;

  const lines: PrintMoneyLine[] = [
    { label: "Disc Faktur   :", value: discFaktur },
    { label: "Total         :", value: nilai },
    { label: "Ppn           :", value: taxamount },
  ];
  if (ongkir !== 0) lines.push({ label: "Ongkir        :", value: ongkir });
  if (pembulatan !== 0)
    lines.push({ label: "Pembulatan    :", value: -pembulatan });
  lines.push({ label: "Grand Total   :", value: grandTotal });
  return lines;
};

// Baris ringkasan 4 kolom: pembayaran (kiri) | tanda tangan (tengah) | total (kanan)
export const buildSummaryRows = (data: any): string[] => {
  const payCol = buildPaymentColumn(data);
  const totCol = buildTotalColumn(data);
  const rows: string[] = [];

  // Judul kolom kiri: keterangan agunan dalam SATU baris (tanpa judul
  // "TOTAL" — langsung disusul baris Disc Faktur/Total/Ppn/Grand Total).
  rows.push(padRight("*Barang yang sudah di beli tidak dapat ditukar/dikembalikan", totalW));

  const moneyPart = (m: PrintMoneyLine | undefined): string => {
    if (!m) return padRight("", MONEY_COL_W);
    return (
      padRight(m.label, MONEY_LABEL_W) +
      " " +
      padLeft(fmtFloat(m.value), MONEY_VALUE_W)
    );
  };

  const maxRows = Math.max(payCol.length, totCol.length);
  for (let i = 0; i < maxRows; i++) {
    // Label tanda tangan sejajar dengan baris "Tunai" (baris uang pertama)
    let mid1 = "";
    let mid2 = "";
    if (i === 0) {
      mid1 = centerText("Penerima", SIG_COL_W);
      mid2 = centerText("Hormat Kami", SIG_COL_W);
    }
    rows.push(
      padRight(moneyPart(payCol[i]), PAY_COL_W) +
        padRight(mid1, SIG_COL_W) +
        padRight(mid2, SIG_COL_W) +
        padRight(moneyPart(totCol[i]), TOT_COL_W)
    );
  }

  // Nomor voucher / kartu (bila ada)
  const notes: string[] = [];
  if (data.noVoucher) notes.push("No. Voucher: " + data.noVoucher);
  if (data.noCard)
    notes.push(
      "No. Card: " +
        data.noCard +
        (data.bankCard ? " (" + data.bankCard + ")" : "")
    );
  if (notes.length) rows.push(notes.join("  |  "));

  // Ruang tanda tangan: (kosong) di bawah "Penerima", ( Kasir ) di bawah "Hormat Kami"
  rows.push(
    padRight("", PAY_COL_W) +
      padRight(centerText("(             )", SIG_COL_W), SIG_COL_W) +
      padRight(centerText("( Kasir )", SIG_COL_W), SIG_COL_W) +
      padRight("", TOT_COL_W)
  );

  // 2 baris kosong di bawah tanda tangan agar page-break pas saat cetak
  // beberapa lembar (total blok summary jadi pas dengan LINES_PER_PAGE).
  rows.push("");
  rows.push("");

  return rows;
};

export const formatDetailLineFaktur = (i: number, d: any): string => {
  const qty = Number(d.qty || d.Qty || 0);
  const harga = Number(d.harga || d.Harga || 0);
  const discpr = Number(d.discPr || d.DiscPr || 0);
  const sub = (100 - discpr) / 100 * harga * qty;
  const kode = d.barcode || d.brgKode || d.kode || "";
  const nama = d.brgNama || d.NamaBarang || d.nama || "";
  const satuan = d.satuan || d.Satuan || "";

  return (
    padRight(String(i), colNo) + " " +
    padRight(kode, colKode) + " " +
    padRight(nama.substring(0, colNama), colNama) + " " +
    padRight(satuan, colSat) + " " +
    padLeft(fmtFloat(qty), colQty) + " " +
    padLeft(fmtFloat(discpr), colDisc) + " " +
    padLeft(fmtFloat(harga), colHrg) + " " +
    padLeft(fmtFloat(sub), colTotal)
  );
};

export const generatePreviewFaktur = (data: any): string[] => {
  const lines: string[] = [];
  lines.push(...formatHeaderLinesFaktur(data));

  let i = 0;
  for (const d of data.detail) {
    i++;
    lines.push(formatDetailLineFaktur(i, d));
    if (i % DATA_PER_PAGE === 0 && i < data.detail.length) {
      lines.push("-".repeat(totalW));
      for (let a = 0; a < PAGE_FILL; a++) lines.push("");
      lines.push(...formatHeaderLinesFaktur(data));
    }
  }

  if (i % DATA_PER_PAGE !== 0) {
    for (let a = 0; a < DATA_PER_PAGE - (i % DATA_PER_PAGE); a++) lines.push("");
  }
  lines.push("-".repeat(totalW));
  lines.push(...buildSummaryRows(data));

  return lines;
};

export const generateEscPosFaktur = (data: any): string[] => {
  const NL = "\r\n";
  const ESC = "\x1B";
  const SI = "\x0F";
  const commands: string[] = [];

  commands.push(ESC + "@");
  commands.push(SI);
  commands.push(ESC + "2");
  commands.push(ESC + "C" + String.fromCharCode(LINES_PER_PAGE));
  commands.push(ESC + "d" + "\x00");

  for (const line of formatHeaderLinesFaktur(data)) {
    commands.push(line + NL);
  }

  let i = 0;
  for (const d of data.detail) {
    i++;
    commands.push(formatDetailLineFaktur(i, d) + NL);
    if (i % DATA_PER_PAGE === 0 && i < data.detail.length) {
      commands.push("-".repeat(totalW) + NL);
      for (let a = 0; a < PAGE_FILL; a++) {
        commands.push(NL);
      }
      for (const line of formatHeaderLinesFaktur(data)) {
        commands.push(line + NL);
      }
    }
  }

  if (i % DATA_PER_PAGE !== 0) {
    for (let a = 0; a < DATA_PER_PAGE - (i % DATA_PER_PAGE); a++) commands.push(NL);
  }
  commands.push("-".repeat(totalW) + NL);

  for (const row of buildSummaryRows(data)) {
    commands.push(row + NL);
  }

  return commands;
};

// ── Cetak Faktur Penjualan Fullpage (Kertas Letter 66 baris) ────────────
export const FULLPAGE_LINES_PER_PAGE = 66;
export const FULLPAGE_DATA_PER_PAGE = 40;
// header 10 baris + detail 40 baris + separator 1 baris = 51 baris;
// sisanya (15 baris) diisi blank pada halaman lanjutan agar halaman berikutnya
// tepat mulai di baris 1 kertas Letter berikutnya.
export const FULLPAGE_PAGE_FILL =
  FULLPAGE_LINES_PER_PAGE - (10 + FULLPAGE_DATA_PER_PAGE + 1);

const buildFullPageFakturLines = (data: any): string[] => {
  const lines: string[] = [];
  const headerLines = formatHeaderLinesFaktur(data);
  const details = Array.isArray(data.detail) ? data.detail : [];
  lines.push(...headerLines);

  let i = 0;
  for (const d of details) {
    i++;
    lines.push(formatDetailLineFaktur(i, d));
    if (i % FULLPAGE_DATA_PER_PAGE === 0 && i < details.length) {
      lines.push("-".repeat(totalW));
      for (let a = 0; a < FULLPAGE_PAGE_FILL; a++) lines.push("");
      lines.push(...headerLines);
    }
  }

  // Pad area detail agar selalu 40 baris sehingga footer berjarak rapi di bawah
  const rem = i % FULLPAGE_DATA_PER_PAGE;
  if (i === 0 || rem !== 0) {
    const padCount = i === 0 ? FULLPAGE_DATA_PER_PAGE : FULLPAGE_DATA_PER_PAGE - rem;
    for (let a = 0; a < padCount; a++) lines.push("");
  }

  lines.push("-".repeat(totalW));
  const summaryRows = buildSummaryRows(data);
  lines.push(...summaryRows);

  // Lengkapi sisa baris pada halaman terakhir agar total pas 66 baris (Letter)
  const usedOnLastPage =
    headerLines.length + FULLPAGE_DATA_PER_PAGE + 1 + summaryRows.length;
  const tailFill = Math.max(0, FULLPAGE_LINES_PER_PAGE - usedOnLastPage);
  for (let a = 0; a < tailFill; a++) lines.push("");

  return lines;
};

export const generatePreviewFakturFullPage = (data: any): string[] => {
  return buildFullPageFakturLines(data);
};

export const generateEscPosFakturFullPage = (data: any): string[] => {
  const NL = "\r\n";
  const ESC = "\x1B";
  const SI = "\x0F";
  const commands: string[] = [];

  commands.push(ESC + "@");
  commands.push(SI);
  commands.push(ESC + "2");
  commands.push(ESC + "C" + String.fromCharCode(FULLPAGE_LINES_PER_PAGE));
  commands.push(ESC + "d" + "\x00");

  for (const line of buildFullPageFakturLines(data)) {
    commands.push(line + NL);
  }

  return commands;
};
