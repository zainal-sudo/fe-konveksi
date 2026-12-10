import api from "@/api/axios";

export interface PiutangRow {
  Nomor: string;
  Tanggal: string;
  JatuhTempo: string | null;
  CusKode: string;
  Customer: string;
  Telp: string;
  CabangKode: string;
  Cabang: string;
  Total: number;
  Piutang: number;
  SudahBayar: number;
  SisaPiutang: number;
  Overdue: number | null;
  Status: string;
}

export interface PiutangFilter {
  startDate: string;
  endDate: string;
  cabang?: string;
  hanyaBelumLunas?: boolean;
}

export const piutangApi = {
  getLaporan: async (params: PiutangFilter) => {
    const { data } = await api.get("/laporan/piutang", {
      params: {
        ...params,
        hanyaBelumLunas: params.hanyaBelumLunas ? "true" : "false",
      },
    });
    return data.data as PiutangRow[];
  },
};
