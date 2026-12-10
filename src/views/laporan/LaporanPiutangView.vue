<script setup lang="ts">
import { ref, computed, watch, onMounted } from "vue";
import { useToast } from "vue-toastification";
import { isAuthExpiredError } from "@/api/axios";
import BaseBrowse from "@/components/BaseBrowse.vue";
import { IconList } from "@tabler/icons-vue";
import { piutangApi, type PiutangRow } from "@/api/laporan/piutangApi";
import { cabangApi, type Cabang } from "@/api/master/cabangApi";
import { useAuthStore } from "@/stores/authStore";
import { exportLaporanPiutang } from "@/utils/exportExcel";

const toast = useToast();
const authStore = useAuthStore();

const isPusat = computed(() => String(authStore.userCabang || "00") === "00");

// ── Filter (periode) ─────────────────────────────────────────────────
const STORAGE_KEY = "finance_filter_laporan_piutang";

const getLocal = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
};

const firstOfMonth = () => {
  const d = new Date();
  return getLocal(new Date(d.getFullYear(), d.getMonth(), 1));
};

const getSaved = () => {
  try {
    const s = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (s?.startDate && s?.endDate) return s;
  } catch {
    /* silent */
  }
  return null;
};

const saved = getSaved();
const startDate = ref(saved?.startDate ?? firstOfMonth());
const endDate = ref(saved?.endDate ?? getLocal(new Date()));
const cabang = ref(saved?.cabang ?? "ALL");
const hanyaBelumLunas = ref(saved?.hanyaBelumLunas ?? true);

const persist = () => {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        startDate: startDate.value,
        endDate: endDate.value,
        cabang: cabang.value,
        hanyaBelumLunas: hanyaBelumLunas.value,
      }),
    );
  } catch {
    /* silent */
  }
};

watch([startDate, endDate, cabang, hanyaBelumLunas], () => {
  persist();
  loadData();
});

// ── Data ─────────────────────────────────────────────────────────────
const items = ref<PiutangRow[]>([]);
const isLoading = ref(false);
const selected = ref<PiutangRow[]>([]);
const cabangOptions = ref<Cabang[]>([]);

const filterValues = computed(() => ({
  startDate: startDate.value,
  endDate: endDate.value,
  cabang: isPusat.value ? cabang.value : String(authStore.userCabang || ""),
  hanyaBelumLunas: hanyaBelumLunas.value,
}));

const cabangLabel = computed(() => {
  if (!isPusat.value)
    return (
      cabangOptions.value.find(
        (c) => c.kode === String(authStore.userCabang || ""),
      )?.nama || String(authStore.userCabang || "")
    );
  if (cabang.value === "ALL") return "Semua Cabang";
  return (
    cabangOptions.value.find((c) => c.kode === cabang.value)?.nama ||
    cabang.value
  );
});

// ── Summary footer ───────────────────────────────────────────────────
const summaryColumns = [
  { key: "Total", label: "Total Nota" },
  { key: "Piutang", label: "Piutang Awal" },
  { key: "SudahBayar", label: "Sudah Bayar" },
  { key: "SisaPiutang", label: "Sisa Piutang" },
];

// ── Headers ──────────────────────────────────────────────────────────
const headers = [
  { key: "Nomor", title: "Nomor", width: "150px" },
  { key: "Tanggal", title: "Tanggal", width: "95px", align: "center" as const },
  {
    key: "JatuhTempo",
    title: "Jatuh Tempo",
    width: "100px",
    align: "center" as const,
  },
  { key: "CusKode", title: "Kode Cus", width: "85px" },
  { key: "Customer", title: "Customer", width: "220px" },
  { key: "Cabang", title: "Cabang", width: "110px", align: "center" as const },
  { key: "Total", title: "Total Nota", width: "120px", align: "right" as const },
  { key: "Piutang", title: "Piutang Awal", width: "120px", align: "right" as const },
  { key: "SudahBayar", title: "Sudah Bayar", width: "120px", align: "right" as const },
  {
    key: "SisaPiutang",
    title: "Sisa Piutang",
    width: "130px",
    align: "right" as const,
  },
  {
    key: "Overdue",
    title: "Overdue (hr)",
    width: "80px",
    align: "center" as const,
  },
  { key: "Status", title: "Status", width: "130px", align: "center" as const },
];

// ── Load ─────────────────────────────────────────────────────────────
const loadData = async () => {
  if (!startDate.value || !endDate.value) return;
  isLoading.value = true;
  selected.value = [];
  try {
    items.value = await piutangApi.getLaporan({
      startDate: startDate.value,
      endDate: endDate.value,
      cabang: isPusat.value ? cabang.value : undefined,
      hanyaBelumLunas: hanyaBelumLunas.value,
    });
  } catch (e: any) {
    if (!isAuthExpiredError(e))
      toast.error(e.response?.data?.message ?? "Gagal memuat data.");
  } finally {
    isLoading.value = false;
  }
};

const loadCabang = async () => {
  if (!isPusat.value) return;
  try {
    cabangOptions.value = await cabangApi.getAll();
  } catch {
    /* silent - opsi cabang hanya pelengkap filter */
  }
};

onMounted(() => {
  loadCabang();
  loadData();
});

// ── Export ───────────────────────────────────────────────────────────
const doExport = async () => {
  if (!items.value.length)
    return toast.warning("Tidak ada data untuk diexport.");
  await exportLaporanPiutang(
    items.value,
    startDate.value,
    endDate.value,
    cabangLabel.value,
  );
};

// ── Formatting ───────────────────────────────────────────────────────
const fmt = (v: number) =>
  new Intl.NumberFormat("id-ID").format(Number(v || 0));

const fmtDate = (v: string | null) => {
  if (!v) return "-";
  const [y, m, d] = v.split("-");
  return `${d}-${m}-${y}`;
};

const statusClass = (s: string) => {
  switch (s) {
    case "Lunas":
      return "badge-lunas";
    case "Belum Jatuh Tempo":
      return "badge-belum";
    case "Jatuh Tempo":
      return "badge-jatuh";
    case "Overdue":
      return "badge-overdue";
    default:
      return "badge-tanpa";
  }
};

// Highlight baris yang sudah lewat / tepat jatuh tempo
const rowPropsFn = (data: any) => {
  const row: PiutangRow = data?.item?.raw ?? data?.item ?? data;
  if (row?.Status === "Overdue" || row?.Status === "Jatuh Tempo") {
    return { style: "color:#c62828; font-weight:600" };
  }
  return {};
};
</script>

<template>
  <BaseBrowse
    title="Laporan Piutang"
    :icon="IconList"
    menu-id="0"
    :headers="headers"
    :items="items"
    :is-loading="isLoading"
    :fixed-layout="false"
    item-value="Nomor"
    v-model:selected="selected"
    :row-props-fn="rowPropsFn"
    :filter-values="filterValues"
    summary-key="SisaPiutang"
    summary-label="Total Sisa Piutang"
    :summary-columns="summaryColumns"
    @refresh="loadData"
  >
    <!-- Filter -->
    <template #filter-left>
      <div class="filter-group">
        <span class="filter-lbl">Periode</span>
        <input v-model="startDate" type="date" class="date-inp" />
        <span class="filter-sep">s/d</span>
        <input v-model="endDate" type="date" class="date-inp" />
      </div>
      <div v-if="isPusat" class="filter-group">
        <span class="filter-lbl">Cabang</span>
        <select v-model="cabang" class="date-inp">
          <option value="ALL">Semua Cabang</option>
          <option v-for="c in cabangOptions" :key="c.kode" :value="c.kode">
            {{ c.kode }} - {{ c.nama }}
          </option>
        </select>
      </div>
      <label class="filter-check">
        <input v-model="hanyaBelumLunas" type="checkbox" />
        <span>Hanya belum lunas</span>
      </label>
    </template>

    <!-- Tombol aksi -->
    <template #extra-actions>
      <v-btn size="small" variant="tonal" color="success" @click="doExport">
        <template #prepend>
          <v-icon size="14">mdi-file-excel</v-icon>
        </template>
        Export
      </v-btn>
    </template>

    <!-- Custom cells -->
    <template #item.Tanggal="{ value }">{{ fmtDate(value) }}</template>
    <template #item.JatuhTempo="{ value }">{{ fmtDate(value) }}</template>
    <template #item.Total="{ value }">
      <span style="font-variant-numeric: tabular-nums">{{
        fmt(Number(value))
      }}</span>
    </template>
    <template #item.Piutang="{ value }">
      <span style="font-variant-numeric: tabular-nums">{{ fmt(Number(value)) }}</span>
    </template>
    <template #item.SudahBayar="{ value }">
      <span style="font-variant-numeric: tabular-nums; color: #1565c0">
        {{ fmt(Number(value)) }}
      </span>
    </template>
    <template #item.SisaPiutang="{ value }">
      <span class="sisa-cell">{{ fmt(Number(value)) }}</span>
    </template>
    <template #item.Overdue="{ value }">
      <span style="font-variant-numeric: tabular-nums">{{
        value === null || value === undefined ? "-" : value
      }}</span>
    </template>
    <template #item.Status="{ value }">
      <span :class="statusClass(value)">{{ value }}</span>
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
  white-space: nowrap;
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
  outline: none;
  width: 130px;
}
select.date-inp {
  width: 180px;
}
.date-inp:focus {
  border-color: #3b5998;
}
.filter-check {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #374151;
  white-space: nowrap;
  cursor: pointer;
}

.sisa-cell {
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  color: #3b5998;
}

.badge-lunas,
.badge-belum,
.badge-jatuh,
.badge-overdue,
.badge-tanpa {
  padding: 1px 8px;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}
.badge-lunas {
  background: #e8f5e9;
  color: #2e7d32;
}
.badge-belum {
  background: #e3f2fd;
  color: #1565c0;
}
.badge-jatuh {
  background: #fff3e0;
  color: #e65100;
}
.badge-overdue {
  background: #fce4ec;
  color: #c62828;
}
.badge-tanpa {
  background: #eceff1;
  color: #546e7a;
}
</style>
