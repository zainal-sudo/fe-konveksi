import api from "@/api/axios";

export interface OrderCustomBrowseRow {
  Nomor: string;
  Tanggal: string;
  CusKode: string;
  Customer: string;
  Memo: string;
  JumlahItem: number;
  TotalQty: number;
  TotalNilai: number;
  SoldQty: number;
  Status: "BELUM" | "SEBAGIAN" | "SELESAI";
  UserCreate: string | null;
  UserModified: string | null;
  DateCreate: string | null;
  DateModified: string | null;
}

export interface OrderCustomLine {
  No: number;
  BrgKode: number;
  BrgNama: string;
  Satuan: string;
  QtyOrder: number;
  Harga: number;
  Nilai: number;
  QtySold: number;
  Sisa: number;
  Status: "BELUM" | "SEBAGIAN" | "SELESAI";
}

export interface OrderCustomReportSummary {
  jumlahOrder: number;
  totalQty: number;
  totalNilai: number;
  belum: number;
  sebagian: number;
  selesai: number;
}

export interface OrderCustomReportRow extends OrderCustomLine {
  Nomor: string;
  Tanggal: string;
  CusKode: string;
  Customer: string;
}

export const orderCustomApi = {
  getBrowse: async (startDate: string, endDate: string): Promise<OrderCustomBrowseRow[]> => {
    const { data } = await api.get("/transaksi/order-custom", {
      params: { startDate, endDate },
    });
    return data.data;
  },
  getDetail: async (nomor: string) => {
    const { data } = await api.get(
      `/transaksi/order-custom/detail/${encodeURIComponent(nomor)}`
    );
    return data.data as { header: OrderCustomBrowseRow; detail: OrderCustomLine[] };
  },
  getReport: async (
    startDate: string,
    endDate: string
  ): Promise<{ summary: OrderCustomReportSummary; rows: OrderCustomReportRow[] }> => {
    const { data } = await api.get("/transaksi/order-custom/report", {
      params: { startDate, endDate },
    });
    return data.data;
  },
  delete: async (nomor: string) => {
    const { data } = await api.delete(
      `/transaksi/order-custom/${encodeURIComponent(nomor)}`
    );
    return data;
  },
};
