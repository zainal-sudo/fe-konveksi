import api from "@/api/axios";

export interface Kasir {
  kode: string;
  nama: string;
}

export const kasirApi = {
  getAll: async (): Promise<Kasir[]> => {
    const { data } = await api.get("/master/kasir");
    return data.data;
  },
  getById: async (kode: string): Promise<Kasir> => {
    const { data } = await api.get(`/master/kasir/${encodeURIComponent(kode)}`);
    return data.data;
  },
  save: async (payload: {
    isEdit: boolean;
    kode: string;
    nama: string;
  }) => {
    const { data } = await api.post("/master/kasir/save", payload);
    return data;
  },
  delete: async (kode: string) => {
    const { data } = await api.delete(
      `/master/kasir/${encodeURIComponent(kode)}`,
    );
    return data;
  },
};
