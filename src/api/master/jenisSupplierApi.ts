import api from "@/api/axios";

export interface JenisSupplier {
  kode: number;
  nama: string;
}

export const jenisSupplierApi = {
  getAll: async (): Promise<JenisSupplier[]> => {
    const { data } = await api.get("/master/jenis-supplier");
    return data.data;
  },
  getById: async (kode: number): Promise<JenisSupplier> => {
    const { data } = await api.get(`/master/jenis-supplier/${kode}`);
    return data.data;
  },
  save: async (payload: {
    isEdit: boolean;
    kode?: number;
    nama: string;
  }) => {
    const { data } = await api.post("/master/jenis-supplier/save", payload);
    return data;
  },
  delete: async (kode: number) => {
    const { data } = await api.delete(`/master/jenis-supplier/${kode}`);
    return data;
  },
};
