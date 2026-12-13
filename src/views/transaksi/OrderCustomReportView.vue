<script setup lang="ts">
import { ref, computed, onMounted, onActivated, watch } from "vue";
import { useToast } from "vue-toastification";
import PageLayout from "@/components/PageLayout.vue";
import { orderCustomApi, type OrderCustomReportRow, type OrderCustomReportSummary } from "@/api/transaksi/orderCustomApi";
import { exportToExcel } from "@/utils/exportExcel";
import { IconFileSpreadsheet, IconReportAnalytics, IconRefresh } from "@tabler/icons-vue";

const toast = useToast();
const MENU_ID = "40";

const getLocal = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
const now = new Date();
const startDate = ref(getLocal(new Date(now.getFullYear(), now.getMonth(), 1)));
const endDate = ref(getLocal(now));

const rows = ref<OrderCustomReportRow[]>([]);
const summary = ref<OrderCustomReportSummary>({
  jumlahOrder: 0,
  totalQty: 0,
  totalNilai: 0,
  belum: 0,
  sebagian: 0,
  selesai: 0,
});
const isLoading = ref(false);

const loadData = async () => {
  isLoading.value = true;
  try {
    const res = await orderCustomApi.getReport(startDate.value, endDate.value);
    summary.value = res.summary;
    rows.value = res.rows;
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal memuat laporan order custom.");
    rows.value = [];
  } finally {
    isLoading.value = false;
  }
};

watch([startDate, endDate], loadData);
onMounted(loadData);
onActivated(loadData);

const doExport = async () => {
  if (rows.value.length === 0) return toast.warning("Tidak ada data untuk diexport.");
  try {
    await exportToExcel({
      title: "Laporan Status Order Custom",
      filenamePrefix: "LaporanOrderCustom",
      sheetName: "Order Custom",
      columns: [
        { header: "Nomor", key: "Nomor", width: 18 },
        { header: "Tanggal", key: "Tanggal", width: 14, align: "center" },
        { header: "Customer", key: "Customer", width: 26 },
        { header: "No", key: "No", width: 6, align: "right" },
        { header: "Kode Barang", key: "BrgKode", width: 12, align: "right" },
        { header: "Barang", key: "BrgNama", width: 30 },
        { header: "Satuan", key: "Satuan", width: 10, align: "center" },
        { header: "Qty Order", key: "QtyOrder", width: 12, align: "right" },
        { header: "Harga", key: "Harga", width: 14, align: "right" },
        { header: "Nilai", key: "Nilai", width: 16, align: "right" },
        { header: "Terjual", key: "QtySold", width: 12, align: "right" },
        { header: "Sisa", key: "Sisa", width: 12, align: "right" },
        { header: "Status", key: "Status", width: 14, align: "center" },
      ],
      rows: rows.value,
    });
  } catch {
    toast.error("Gagal melakukan export Excel.");
  }
};

const fmt = (v: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(v || 0);
const fmtMoney = (v: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(v || 0);
</script>

<template>
  <PageLayout title="Laporan Status Order Custom" :icon="IconReportAnalytics" :menu-id="MENU_ID">
    <template #header-actions>
      <v-btn size="small" color="primary" variant="flat" :loading="isLoading" @click="loadData">
        <template #prepend><IconRefresh :size="14" /></template>
        Tampilkan
      </v-btn>
      <v-btn size="small" color="success" variant="flat" @click="doExport">
        <template #prepend><IconFileSpreadsheet :size="14" /></template>
        Export
      </v-btn>
    </template>

    <div class="report-wrap">
      <div class="filter-bar">
        <span class="filter-lbl">Periode</span>
        <input type="date" v-model="startDate" class="date-inp" />
        <span class="filter-sep">s/d</span>
        <input type="date" v-model="endDate" class="date-inp" />
      </div>

      <div class="summary-grid">
        <div class="sum-card">
          <span class="sum-label">Jumlah Order</span>
          <strong class="sum-value">{{ summary.jumlahOrder }}</strong>
        </div>
        <div class="sum-card">
          <span class="sum-label">Total Qty</span>
          <strong class="sum-value">{{ fmt(summary.totalQty) }}</strong>
        </div>
        <div class="sum-card">
          <span class="sum-label">Total Nilai</span>
          <strong class="sum-value">Rp {{ fmtMoney(summary.totalNilai) }}</strong>
        </div>
        <div class="sum-card sum-belum">
          <span class="sum-label">Belum</span>
          <strong class="sum-value">{{ summary.belum }}</strong>
        </div>
        <div class="sum-card sum-sebagian">
          <span class="sum-label">Sebagian</span>
          <strong class="sum-value">{{ summary.sebagian }}</strong>
        </div>
        <div class="sum-card sum-selesai">
          <span class="sum-label">Selesai</span>
          <strong class="sum-value">{{ summary.selesai }}</strong>
        </div>
      </div>

      <div class="table-wrap">
        <table class="report-table">
          <thead>
            <tr>
              <th style="width: 140px">NOMOR</th>
              <th style="width: 105px" class="tc">TANGGAL</th>
              <th style="min-width: 160px">CUSTOMER</th>
              <th style="width: 50px" class="tc">NO</th>
              <th style="min-width: 200px">BARANG</th>
              <th style="width: 80px" class="tc">SATUAN</th>
              <th style="width: 95px" class="tr">QTY ORDER</th>
              <th style="width: 115px" class="tr">HARGA</th>
              <th style="width: 125px" class="tr">NILAI</th>
              <th style="width: 90px" class="tr">TERJUAL</th>
              <th style="width: 80px" class="tr">SISA</th>
              <th style="width: 105px" class="tc">STATUS</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="`${r.Nomor}-${r.No}-${i}`">
              <td class="font-weight-medium">{{ r.Nomor }}</td>
              <td class="tc">{{ r.Tanggal }}</td>
              <td>{{ r.Customer }}</td>
              <td class="tc">{{ r.No }}</td>
              <td>
                <strong>{{ r.BrgNama }}</strong>
                <span class="kode">{{ r.BrgKode }}</span>
              </td>
              <td class="tc">{{ r.Satuan || "-" }}</td>
              <td class="tr">{{ fmt(r.QtyOrder) }}</td>
              <td class="tr">{{ fmtMoney(r.Harga) }}</td>
              <td class="tr">{{ fmtMoney(r.Nilai) }}</td>
              <td class="tr val-green">{{ fmt(r.QtySold) }}</td>
              <td class="tr" :class="{ 'val-red': r.Sisa > 0 }">{{ fmt(r.Sisa) }}</td>
              <td class="tc">
                <span :class="['st-badge', `st-badge--${r.Status.toLowerCase()}`]">{{ r.Status }}</span>
              </td>
            </tr>
            <tr v-if="rows.length === 0">
              <td colspan="12" class="empty-row">
                {{ isLoading ? "Memuat data..." : "Tidak ada data order custom pada periode ini." }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </PageLayout>
</template>

<style scoped>
.report-wrap { display: flex; flex-direction: column; gap: 10px; height: 100%; min-height: 0; }
.filter-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 8px 12px; background: #fff; border: 1px solid #c8c8e6; border-radius: 8px; }
.filter-lbl { font-size: 12px; font-weight: 600; color: #374151; }
.filter-sep { font-size: 12px; color: #9ca3af; }
.date-inp { height: 32px; border: 1px solid #d1d5db; border-radius: 8px; padding: 0 8px; font-size: 12px; outline: none; width: 135px; }
.date-inp:focus { border-color: #1e40af; }

.summary-grid { display: grid; grid-template-columns: repeat(6, minmax(120px, 1fr)); gap: 8px; }
.sum-card { background: #fff; border: 1px solid #dbe3f0; border-radius: 8px; padding: 8px 12px; display: flex; flex-direction: column; gap: 2px; }
.sum-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px; color: #6b7280; font-weight: 600; }
.sum-value { font-size: 16px; color: #1f2937; }
.sum-belum { border-left: 4px solid #ef4444; }
.sum-sebagian { border-left: 4px solid #f59e0b; }
.sum-selesai { border-left: 4px solid #22c55e; }

.table-wrap { flex: 1; min-height: 0; overflow: auto; background: #fff; border: 1px solid #c8c8e6; border-radius: 8px; }
.report-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.report-table thead th { position: sticky; top: 0; z-index: 1; background: #1e40af; color: #fff; padding: 8px 10px; font-size: 11.5px; font-weight: 700; text-align: left; white-space: nowrap; }
.report-table thead th.tc { text-align: center; }
.report-table thead th.tr { text-align: right; }
.report-table tbody td { padding: 7px 10px; border-bottom: 1px solid #eef2f7; }
.report-table tbody tr:hover td { background: #f8fafc; }
.tc { text-align: center; }
.tr { text-align: right; }
.val-green { color: #166534; font-weight: 600; }
.val-red { color: #b91c1c; font-weight: 600; }
.kode { color: #9ca3af; font-size: 11px; margin-left: 6px; }
.empty-row { text-align: center; color: #9ca3af; font-style: italic; padding: 22px !important; }

.st-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700; letter-spacing: 0.3px; }
.st-badge--belum { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }
.st-badge--sebagian { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
.st-badge--selesai { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }

@media (max-width: 1200px) {
  .summary-grid { grid-template-columns: repeat(3, minmax(120px, 1fr)); }
}
</style>
