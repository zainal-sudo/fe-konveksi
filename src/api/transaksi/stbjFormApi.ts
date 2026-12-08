import api from "@/api/axios";

export interface StbjDetail {
  brgKode: number;
  brgNama: string;
  barcode: string;
  jumlah: number;
  koli: number;
  tarifJahit: number;
  keterangan: string;
}

export interface StbjForm {
  isEdit: boolean;
  nomor: string;
  tanggal: string;
  gdgKode: string;
  gdgNama: string;
  gdgpKode: string;
  gdgpNama: string;
  jenis: "INTERNAL" | "EXTERNAL";
  supKode: string;
  supNama: string;
  rekKas: string;
  rekNama: string;
  totalJahit: number;
  memo: string;
  detail: StbjDetail[];
}

export const stbjFormApi = {
  getGudang: (search: string) =>
    api.get("/transaksi/stbj/form/gudang", { params: { search } }).then(r => r.data.data),

  getBarang: (search: string) =>
    api.get("/transaksi/stbj/form/barang", { params: { search } }).then(r => r.data.data),

  getSupplier: (search: string) =>
    api.get("/transaksi/stbj/form/supplier", { params: { search } }).then(r => r.data.data),

  getKasBank: (search: string) =>
    api.get("/transaksi/stbj/form/kas-bank", { params: { search } }).then(r => r.data.data),

  getDetailForm: (nomor: string) =>
    api.get(`/transaksi/stbj/form/form/${encodeURIComponent(nomor)}`).then(r => r.data.data),

  save: (payload: StbjForm) =>
    api.post("/transaksi/stbj/form/save", payload).then(r => r.data),
};
