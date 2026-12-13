<script setup lang="ts">
import { ref, computed, onMounted, onActivated, watch } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import BaseBrowse from "@/components/BaseBrowse.vue";
import AppActionButton from "@/components/AppActionButton.vue";
import { orderCustomApi } from "@/api/transaksi/orderCustomApi";
import { useFormSession } from "@/composables/useFormSession";
import { exportToExcel } from "@/utils/exportExcel";
import {
  IconClipboardList,
  IconPlus,
  IconPencil,
  IconTrash,
  IconFileSpreadsheet,
} from "@tabler/icons-vue";

const router = useRouter();
const toast = useToast();
const MENU_ID = "39";

const getLocal = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
const now = new Date();
const startDate = ref(getLocal(new Date(now.getFullYear(), now.getMonth(), 1)));
const endDate = ref(getLocal(now));

const items = ref<any[]>([]);
const isLoading = ref(false);
const selected = ref<any[]>([]);
const selectedItem = computed(() => selected.value[0] ?? null);

const headers = [
  { title: "NOMOR", key: "Nomor", width: "140px", align: "center" },
  { title: "TANGGAL", key: "Tanggal", width: "105px", align: "center" },
  { title: "CUSTOMER", key: "Customer", minWidth: "170px" },
  { title: "ITEM", key: "JumlahItem", width: "70px", align: "end" },
  { title: "TOTAL QTY", key: "TotalQty", width: "100px", align: "end" },
  { title: "TOTAL NILAI", key: "TotalNilai", width: "130px", align: "end" },
  { title: "TERJUAL", key: "SoldQty", width: "95px", align: "end" },
  { title: "STATUS", key: "Status", width: "110px", align: "center" },
  { title: "MEMO", key: "Memo", minWidth: "180px" },
  { title: "USER", key: "UserCreate", width: "100px" },
];

const loadData = async () => {
  isLoading.value = true;
  selected.value = [];
  try {
    items.value = await orderCustomApi.getBrowse(startDate.value, endDate.value);
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal memuat data order custom.");
  } finally {
    isLoading.value = false;
  }
};

watch([startDate, endDate], loadData);
onMounted(loadData);
onActivated(loadData);

const { clearFormData } = useFormSession("orderCustom");

const onBaru = () => {
  clearFormData();
  router.push({ name: "orderCustomCreate" });
};

const onUbah = () => {
  if (!selectedItem.value) return toast.warning("Pilih data terlebih dahulu.");
  if ((selectedItem.value.SoldQty || 0) > 0) {
    toast.error(
      `Order ${selectedItem.value.Nomor} sudah memiliki penjualan dan tidak dapat diubah.`
    );
    return;
  }
  router.push({ name: "orderCustomEdit", params: { nomor: selectedItem.value.Nomor } });
};

const onHapus = async () => {
  if (!selectedItem.value) return toast.warning("Pilih data terlebih dahulu.");
  if (!confirm(`Hapus order custom ${selectedItem.value.Nomor}?`)) return;
  try {
    await orderCustomApi.delete(selectedItem.value.Nomor);
    toast.success("Order custom berhasil dihapus.");
    await loadData();
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal menghapus order custom.");
  }
};

const doExport = async () => {
  if (items.value.length === 0) return toast.warning("Tidak ada data untuk diexport.");
  try {
    await exportToExcel({
      title: "Order Custom",
      filenamePrefix: "OrderCustom",
      sheetName: "Order Custom",
      columns: [
        { header: "Nomor", key: "Nomor", width: 20 },
        { header: "Tanggal", key: "Tanggal", width: 14, align: "center" },
        { header: "Customer", key: "Customer", width: 26 },
        { header: "Item", key: "JumlahItem", width: 10, align: "right" },
        { header: "Total Qty", key: "TotalQty", width: 12, align: "right" },
        { header: "Total Nilai", key: "TotalNilai", width: 16, align: "right" },
        { header: "Terjual", key: "SoldQty", width: 12, align: "right" },
        { header: "Status", key: "Status", width: 14, align: "center" },
        { header: "Memo", key: "Memo", width: 36 },
        { header: "User", key: "UserCreate", width: 16 },
      ],
      rows: items.value,
    });
  } catch {
    toast.error("Gagal melakukan export Excel.");
  }
};

// ── Expand: detail baris order + qty terjual ─────────────────────────
const expanded = ref<any[]>([]);
const detailMap = ref<Record<string, any>>({});
const detailLoading = ref<Record<string, boolean>>({});

const onUpdateExpanded = async (rows: any[]) => {
  expanded.value = rows;
  for (const entry of rows) {
    const nomor = typeof entry === "string" ? entry : entry?.Nomor;
    if (!nomor) continue;
    if (detailLoading.value[nomor] || detailMap.value[nomor] !== undefined) continue;
    detailLoading.value[nomor] = true;
    try {
      detailMap.value[nomor] = await orderCustomApi.getDetail(nomor);
    } catch {
      detailMap.value[nomor] = { header: null, detail: [] };
    } finally {
      detailLoading.value[nomor] = false;
    }
  }
};

const getDetail = (nomor: string) => detailMap.value[nomor]?.detail ?? [];

const fmt = (v: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(v || 0);
const fmtMoney = (v: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(v || 0);
</script>

<template>
  <BaseBrowse
    title="Order Custom"
    :icon="IconClipboardList"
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
      <AppActionButton label="Baru" kbd="F2" variant="primary" data-match="baru" :icon="IconPlus" @click="onBaru" />
      <AppActionButton
        label="Ubah"
        kbd="Enter"
        variant="outline"
        data-match="ubah"
        :icon="IconPencil"
        :disabled="!selectedItem || (selectedItem.SoldQty || 0) > 0"
        @click="onUbah"
      />
      <AppActionButton
        label="Hapus"
        kbd="F4"
        variant="error"
        data-match="hapus"
        :icon="IconTrash"
        :disabled="!selectedItem"
        @click="onHapus"
      />
      <AppActionButton
        label="Export"
        kbd="F8"
        variant="success"
        data-match="export"
        :icon="IconFileSpreadsheet"
        @click="doExport"
      />
    </template>

    <template #item.Nomor="{ item }">
      <span class="font-weight-medium">{{ item.Nomor }}</span>
    </template>
    <template #item.Tanggal="{ item }"><div class="tc">{{ item.Tanggal }}</div></template>
    <template #item.JumlahItem="{ item }"><div class="tr">{{ item.JumlahItem }}</div></template>
    <template #item.TotalQty="{ item }"><div class="tr">{{ fmt(item.TotalQty) }}</div></template>
    <template #item.TotalNilai="{ item }">
      <div class="tr">{{ fmtMoney(item.TotalNilai) }}</div>
    </template>
    <template #item.SoldQty="{ item }">
      <div class="tr" :class="{ 'val-green': item.SoldQty > 0 }">{{ fmt(item.SoldQty) }}</div>
    </template>
    <template #item.Status="{ item }">
      <span :class="['st-badge', `st-badge--${item.Status.toLowerCase()}`]">{{ item.Status }}</span>
    </template>

    <template #detail="{ item }">
      <div class="detail-wrap">
        <div v-if="detailLoading[item.Nomor]" class="state-box">
          <v-progress-circular indeterminate size="20" width="2" color="primary" />
          <span class="state-text">Mengambil detail..</span>
        </div>
        <div v-else-if="!getDetail(item.Nomor).length" class="empty-state">
          Tidak ada detail barang.
        </div>
        <table v-else class="detail-tbl">
          <thead>
            <tr>
              <th class="tc" style="width: 45px">No</th>
              <th>Barang</th>
              <th style="width: 80px" class="tc">Satuan</th>
              <th style="width: 100px" class="tr">Qty</th>
              <th style="width: 125px" class="tr">Harga</th>
              <th style="width: 130px" class="tr">Nilai</th>
              <th style="width: 100px" class="tr">Terjual</th>
              <th style="width: 90px" class="tr">Sisa</th>
              <th style="width: 105px" class="tc">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(d, i) in getDetail(item.Nomor)" :key="i">
              <td class="tc">{{ d.No }}</td>
              <td><strong>{{ d.BrgNama }}</strong> <span class="kode">{{ d.BrgKode }}</span></td>
              <td class="tc">{{ d.Satuan || "-" }}</td>
              <td class="tr">{{ fmt(d.QtyOrder) }}</td>
              <td class="tr">{{ fmtMoney(d.Harga) }}</td>
              <td class="tr">{{ fmtMoney(d.Nilai) }}</td>
              <td class="tr val-green">{{ fmt(d.QtySold) }}</td>
              <td class="tr">{{ fmt(d.Sisa) }}</td>
              <td class="tc">
                <span :class="['st-badge', `st-badge--${d.Status.toLowerCase()}`]">{{ d.Status }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </BaseBrowse>
</template>

<style scoped>
.filter-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.filter-lbl { font-size: 12px; font-weight: 600; color: #374151; white-space: nowrap; }
.filter-sep { font-size: 12px; color: #9ca3af; }
.date-inp { height: 32px; border: 1px solid #d1d5db; border-radius: 8px; padding: 0 8px; font-size: 12px; outline: none; width: 130px; }
.date-inp:focus { border-color: #1e40af; }

.tc { text-align: center; }
.tr { text-align: right; }
.val-green { color: #1b5e20; font-weight: 600; }

.st-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700; letter-spacing: 0.3px; }
.st-badge--belum { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }
.st-badge--sebagian { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
.st-badge--selesai { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }

.detail-wrap { padding: 10px 12px 16px; background: #f8f9fc; overflow-x: auto; }
.state-box { display: flex; align-items: center; justify-content: center; padding: 12px; }
.state-text { margin-left: 8px; color: #6b7280; }
.empty-state { color: #9e9e9e; font-style: italic; padding: 12px; font-size: 12.5px; }
.kode { color: #9ca3af; font-size: 11px; margin-left: 6px; }

.detail-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; background: #fff; border: 1px solid #e5e7eb; }
.detail-tbl thead th { background: #1e40af; color: #fff; font-size: 11.5px; font-weight: 700; padding: 8px 10px; text-align: left; white-space: nowrap; }
.detail-tbl thead th.tc { text-align: center; }
.detail-tbl thead th.tr { text-align: right; }
.detail-tbl tbody td { padding: 7px 10px; border-bottom: 1px solid #f1f5f9; }
.detail-tbl tbody tr:last-child td { border-bottom: none; }
</style>
