import api from "@/api/axios";

export interface OrderCustomDetail {
  no?: number;
  brgKode: number | string;
  brgNama: string;
  satuan: string;
  qty: number;
  harga: number;
  keterangan: string;
}

export interface OrderCustomForm {
  isEdit: boolean;
  nomor: string;
  tanggal: string;
  custKode: string;
  custNama?: string | null;
  memo: string;
  detail: OrderCustomDetail[];
  hasPenjualan?: boolean;
  userCreate?: string | null;
  dateCreate?: string | null;
  userModified?: string | null;
  dateModified?: string | null;
}

export interface OrderCustomOption {
  nomor: string;
  tanggal: string;
  cusKode: string;
  cusNama: string;
  memo: string;
  totalQty: number;
  totalNilai: number;
  status: "BELUM" | "SEBAGIAN" | "SELESAI";
}

export const orderCustomFormApi = {
  getInitData: (tanggal: string) =>
    api
      .get("/transaksi/order-custom/form/init", { params: { tanggal: tanggal || undefined } })
      .then((r) => r.data.data),

  getBarang: (search: string) =>
    api
      .get("/transaksi/order-custom/form/barang", { params: { search } })
      .then((r) => r.data.data),

  getCustomer: (search: string) =>
    api
      .get("/transaksi/order-custom/form/customer", { params: { search } })
      .then((r) => r.data.data),

  getDetailForm: (nomor: string) =>
    api
      .get(`/transaksi/order-custom/form/form/${encodeURIComponent(nomor)}`)
      .then((r) => r.data.data),

  save: (payload: OrderCustomForm) =>
    api.post("/transaksi/order-custom/form/save", payload).then((r) => r.data),
};
