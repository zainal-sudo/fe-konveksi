import api from "@/api/axios";

export interface MaklonBahan {
  brgKode: number;
  brgNama: string;
  barcode: string;
  qty: number;
  hpp: number;
  hppKesepakatan: number;
  nilai: number;
  nilaiBuku: number;
  nilaiKesepakatan: number;
  keterangan: string;
}

export interface MaklonJadi {
  brgKode: number;
  brgNama: string;
  barcode: string;
  qty: number;
  harga: number;
  nilai: number;
  keterangan: string;
}

export interface MaklonForm {
  isEdit: boolean;
  nomor: string;
  tanggal: string;
  supKode: string;
  supNama: string;
  gdgBahan: string;
  gdgBahanNama: string;
  gdgBj: string;
  gdgBjNama: string;
  rekKas: string;
  rekNama: string;
  memo: string;
  totalBahan: number;
  totalBahanBuku: number;
  totalBahanKesepakatan: number;
  totalSelisih: number;
  totalJadi: number;
  totalBayar: number;
  bahan: MaklonBahan[];
  jadi: MaklonJadi[];
}

export const maklonFormApi = {
  getGudang: (search: string) =>
    api
      .get("/transaksi/maklon/form/gudang", { params: { search } })
      .then((r) => r.data.data),

  getBarang: (search: string) =>
    api
      .get("/transaksi/maklon/form/barang", { params: { search } })
      .then((r) => r.data.data),

  getSupplier: (search: string) =>
    api
      .get("/transaksi/maklon/form/supplier", { params: { search } })
      .then((r) => r.data.data),

  getKasBank: (search: string) =>
    api
      .get("/transaksi/maklon/form/kas-bank", { params: { search } })
      .then((r) => r.data.data),

  getHpp: (brgKode: number, gudang: string) =>
    api
      .get("/transaksi/maklon/form/hpp", { params: { brgKode, gudang } })
      .then((r) => r.data.data),

  getDetailForm: (nomor: string) =>
    api
      .get(`/transaksi/maklon/form/data/${encodeURIComponent(nomor)}`)
      .then((r) => r.data.data),

  save: (payload: MaklonForm) =>
    api.post("/transaksi/maklon/form/save", payload).then((r) => r.data),
};
