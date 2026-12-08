<script setup lang="ts">
import { ref, watch, computed, onMounted, onActivated } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import BaseBrowse from "@/components/BaseBrowse.vue";
import { maklonApi } from "@/api/transaksi/maklonApi";
import { exportToExcel } from "@/utils/exportExcel";
import { IconPackage, IconFileSpreadsheet } from "@tabler/icons-vue";

const router = useRouter();
const toast = useToast();
const MENU_ID = "36";

const STORAGE_KEY = "inv_periode_maklon";
const getLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;

const getSavedPeriode = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (saved?.startDate && saved?.endDate) return saved;
  } catch {}
  const now = new Date();
  return {
    startDate: getLocal(new Date(now.getFullYear(), now.getMonth(), 1)),
    endDate: getLocal(now),
  };
};

const p = getSavedPeriode();
const startDate = ref(p.startDate);
const endDate = ref(p.endDate);

watch([startDate, endDate], ([s, e]) => {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ startDate: s, endDate: e })
    );
  } catch {}
  loadData();
});

const items = ref<any[]>([]);
const isLoading = ref(false);
const selected = ref<any[]>([]);
const selectedItem = computed(() => selected.value[0] ?? null);

const headers = [
  { title: "NOMOR MAKLON", key: "Nomor", width: "150px", align: "center" },
  { title: "TANGGAL", key: "Tanggal", width: "105px", align: "center" },
  { title: "SUPPLIER", key: "Supplier", minWidth: "180px" },
  { title: "GUDANG BAHAN", key: "GudangBahan", width: "140px" },
  { title: "GUDANG JADI", key: "GudangBj", width: "140px" },
  { title: "TOTAL BAHAN", key: "TotalBahan", width: "120px", align: "right" },
  { title: "SELISIH", key: "TotalSelisih", width: "120px", align: "right" },
  { title: "TOTAL JADI", key: "TotalJadi", width: "120px", align: "right" },
  { title: "DIBAYAR", key: "TotalBayar", width: "120px", align: "right" },
];

const fmtMoney = (v: number) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(v || 0);

const loadData = async () => {
  isLoading.value = true;
  selected.value = [];
  try {
    items.value = await maklonApi.getBrowse(startDate.value, endDate.value);
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal memuat data Maklon.");
  } finally {
    isLoading.value = false;
  }
};

const browseRef = ref<any>(null);

onActivated(() => {
  sessionStorage.removeItem(STORAGE_KEY);
  const p = getSavedPeriode();
  startDate.value = p.startDate;
  endDate.value = p.endDate;
  if (browseRef.value) browseRef.value.search = "";
  loadData();
});
onMounted(() => loadData());

const expanded = ref<any[]>([]);
const detailMap = ref<Record<string, { bahan: any[]; jadi: any[] }>>({});
const getDetail = (nomor: string) =>
  detailMap.value[nomor] ?? { bahan: [], jadi: [] };

const onUpdateExpanded = async (newExpanded: any[]) => {
  expanded.value = newExpanded;
  for (const item of newExpanded) {
    const nomor = item.Nomor;
    if (detailMap.value[nomor] !== undefined) continue;
    try {
      detailMap.value[nomor] = await maklonApi.getDetail(nomor);
    } catch {
      detailMap.value[nomor] = { bahan: [], jadi: [] };
    }
  }
};

const onBaru = () => router.push({ name: "maklonCreate" });
const onUbah = () => {
  if (!selectedItem.value) return toast.warning("Pilih data terlebih dahulu.");
  router.push({
    name: "maklonEdit",
    params: { nomor: selectedItem.value.Nomor },
  });
};

const onHapus = async () => {
  if (!selectedItem.value) return toast.warning("Pilih data terlebih dahulu.");
  if (!confirm(`Hapus Maklon ${selectedItem.value.Nomor}?`)) return;
  try {
    await maklonApi.delete(selectedItem.value.Nomor);
    toast.success("Maklon berhasil dihapus.");
    await loadData();
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal menghapus data.");
  }
};

const doExport = async () => {
  if (items.value.length === 0)
    return toast.warning("Tidak ada data untuk diexport.");
  await exportToExcel({
    title: "Maklon (Terima Jadi)",
    filenamePrefix: "MAKLON",
    sheetName: "Maklon",
    columns: [
      { header: "Nomor Maklon", key: "Nomor", width: 18 },
      { header: "Tanggal", key: "Tanggal", width: 14, align: "center" },
      { header: "Supplier", key: "Supplier", width: 25 },
      { header: "Gudang Bahan", key: "GudangBahan", width: 20 },
      { header: "Gudang Jadi", key: "GudangBj", width: 20 },
      { header: "Total Bahan", key: "TotalBahan", width: 14, align: "right" },
      { header: "Selisih", key: "TotalSelisih", width: 14, align: "right" },
      { header: "Total Jadi", key: "TotalJadi", width: 14, align: "right" },
      { header: "Dibayar", key: "TotalBayar", width: 14, align: "right" },
      { header: "Keterangan", key: "Memo", width: 30 },
    ],
    rows: items.value,
  });
};
</script>

<template>
  <BaseBrowse
    ref="browseRef"
    title="Maklon (Terima Jadi)"
    :icon="IconPackage"
    :menu-id="MENU_ID"
    :headers="headers"
    :items="items"
    :is-loading="isLoading"
    :show-expand="true"
    :expanded="expanded"
    id-key="Nomor"
    item-value="Nomor"
    @update:expanded="onUpdateExpanded"
    v-model:selected="selected"
    @refresh="loadData"
  >
    <template #filter-left>
      <div class="filter-group">
        <span class="filter-lbl">Periode</span>
        <input type="date" v-model="startDate" class="date-inp" />
        <span class="filter-sep">s/d</span>
        <input type="date" v-model="endDate" class="date-inp" />
      </div>
    </template>

    <template #extra-actions>
      <v-btn size="small" color="primary" variant="flat" @click="onBaru"
        >+ Baru</v-btn
      >
      <v-btn
        size="small"
        variant="outlined"
        :disabled="!selectedItem"
        @click="onUbah"
        >Ubah</v-btn
      >
      <v-btn
        size="small"
        color="error"
        variant="tonal"
        :disabled="!selectedItem"
        @click="onHapus"
        >Hapus</v-btn
      >
      <v-btn size="small" variant="tonal" color="success" @click="doExport">
        <template #prepend><IconFileSpreadsheet :size="13" /></template>
        Export
      </v-btn>
    </template>

    <template #item.Nomor="{ item }">
      <span class="font-weight-bold text-primary">{{ item.Nomor }}</span>
    </template>

    <template #item.TotalBahan="{ item }">
      <span class="mono-money">{{ fmtMoney(item.TotalBahan) }}</span>
    </template>
    <template #item.TotalSelisih="{ item }">
      <span class="mono-money">{{ fmtMoney(item.TotalSelisih) }}</span>
    </template>
    <template #item.TotalJadi="{ item }">
      <span class="mono-money">{{ fmtMoney(item.TotalJadi) }}</span>
    </template>
    <template #item.TotalBayar="{ item }">
      <span class="mono-money font-weight-bold">{{
        fmtMoney(item.TotalBayar)
      }}</span>
    </template>

    <template #detail="{ item }">
      <div class="detail-wrap">
        <div class="detail-title">BAHAN DISERAHKAN</div>
        <table class="detail-tbl mb-3">
          <thead>
            <tr>
              <th style="width: 120px">Barcode / Kode</th>
              <th style="min-width: 200px">Nama Barang</th>
              <th style="width: 75px" class="tr">Qty</th>
              <th style="width: 100px" class="tr">HPP Buku</th>
              <th style="width: 120px" class="tr">HPP Kesepakatan</th>
              <th style="width: 110px" class="tr">Nilai Buku</th>
              <th style="width: 120px" class="tr">Nilai Kesepakatan</th>
              <th style="width: 100px" class="tr">Selisih</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in getDetail(item.Nomor).bahan" :key="'b' + d.Barcode">
              <td><span class="mono">{{ d.Barcode }}</span></td>
              <td>{{ d.NamaBarang }}</td>
              <td class="tr font-weight-bold">{{ d.Qty }}</td>
              <td class="tr">{{ fmtMoney(d.Hpp) }}</td>
              <td class="tr">{{ fmtMoney(d.HppKesepakatan) }}</td>
              <td class="tr">{{ fmtMoney(d.NilaiBuku) }}</td>
              <td class="tr">{{ fmtMoney(d.NilaiKesepakatan) }}</td>
              <td class="tr">{{ fmtMoney(d.NilaiBuku - d.NilaiKesepakatan) }}</td>
            </tr>
            <tr v-if="getDetail(item.Nomor).bahan.length === 0">
              <td colspan="8" class="tc text-grey">-</td>
            </tr>
          </tbody>
        </table>

        <div class="detail-title">BARANG JADI DITERIMA</div>
        <table class="detail-tbl">
          <thead>
            <tr>
              <th style="width: 120px">Barcode / Kode</th>
              <th style="min-width: 200px">Nama Barang</th>
              <th style="width: 75px" class="tr">Qty</th>
              <th style="width: 100px" class="tr">Harga</th>
              <th style="width: 110px" class="tr">Nilai</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in getDetail(item.Nomor).jadi" :key="'j' + d.Barcode">
              <td><span class="mono">{{ d.Barcode }}</span></td>
              <td>{{ d.NamaBarang }}</td>
              <td class="tr font-weight-bold">{{ d.Qty }}</td>
              <td class="tr">{{ fmtMoney(d.Harga) }}</td>
              <td class="tr">{{ fmtMoney(d.Nilai) }}</td>
            </tr>
            <tr v-if="getDetail(item.Nomor).jadi.length === 0">
              <td colspan="5" class="tc text-grey">-</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </BaseBrowse>
</template>

<style scoped>
.filter-group {
  display: flex;
  align-items: center;
  gap: 6px;
}
.filter-lbl {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}
.filter-sep {
  font-size: 12px;
  color: #9ca3af;
}
.date-inp {
  height: 32px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 0 8px;
  font-size: 12px;
  width: 130px;
}
.mono {
  font-family: monospace;
  font-size: 10px;
  color: #6b7280;
}
.mono-money {
  font-variant-numeric: tabular-nums;
  font-size: 11px;
}
.detail-wrap {
  padding: 8px 12px;
}
.detail-title {
  font-size: 10px;
  font-weight: 700;
  color: #3b5998;
  margin-bottom: 4px;
  letter-spacing: 0.03em;
}
.detail-tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}
.detail-tbl th {
  background: #eef1f8;
  color: #374151;
  padding: 4px 6px;
  text-align: left;
  font-weight: 700;
  border-bottom: 1px solid #d7dce8;
}
.detail-tbl td {
  padding: 3px 6px;
  border-bottom: 1px solid #f1f2f5;
}
.mb-3 {
  margin-bottom: 12px;
}
.tr {
  text-align: right;
}
.tc {
  text-align: center;
}
</style>
