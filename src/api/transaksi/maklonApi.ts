import api from "@/api/axios";

export const maklonApi = {
  getBrowse: async (startDate: string, endDate: string) => {
    const { data } = await api.get("/transaksi/maklon", {
      params: { startDate, endDate },
    });
    return data.data;
  },
  getDetail: async (nomor: string) => {
    const { data } = await api.get(
      `/transaksi/maklon/detail/${encodeURIComponent(nomor)}`
    );
    return data.data;
  },
  delete: async (nomor: string) => {
    const { data } = await api.delete(
      `/transaksi/maklon/${encodeURIComponent(nomor)}`
    );
    return data;
  },
};
