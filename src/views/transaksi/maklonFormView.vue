<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import BaseForm from "@/components/BaseForm.vue";
import { useTabsStore } from "@/stores/tabsStore";
import SearchModal from "@/components/SearchModal.vue";
import {
  IconPackage,
  IconSearch,
  IconTrash,
  IconPlus,
} from "@tabler/icons-vue";
import {
  maklonFormApi,
  type MaklonForm,
  type MaklonBahan,
} from "@/api/transaksi/maklonFormApi";

const route = useRoute();
const router = useRouter();
const toast = useToast();

const MENU_ID = "36";
const isEdit = computed(() => !!route.params.nomor);
const isLoading = ref(false);
const isSaving = ref(false);
const tabsStore = useTabsStore();
const showSaveDialog = ref(false);
const showCancelDialog = ref(false);
const showCloseDialog = ref(false);

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getDate()).padStart(2, "0")}`;
};

const emptyForm = (): MaklonForm => ({
  isEdit: false,
  nomor: "",
  tanggal: todayLocal(),
  supKode: "",
  supNama: "",
  gdgBahan: "",
  gdgBahanNama: "",
  gdgBj: "",
  gdgBjNama: "",
  rekKas: "",
  rekNama: "",
  memo: "",
  totalBahan: 0,
  totalBahanBuku: 0,
  totalBahanKesepakatan: 0,
  totalSelisih: 0,
  totalJadi: 0,
  totalBayar: 0,
  bahan: [],
  jadi: [],
});

const form = ref<MaklonForm>(emptyForm());

// ── Supplier Modal ────────────────────────────────────────────────────
const showSupplierModal = ref(false);
const supplierOptions = ref<any[]>([]);
const supplierLoading = ref(false);

const searchSupplier = async (q: string) => {
  supplierLoading.value = true;
  try {
    supplierOptions.value = await maklonFormApi.getSupplier(q || "");
  } catch {
    /* silent */
  } finally {
    supplierLoading.value = false;
  }
};

const openSupplierModal = () => {
  showSupplierModal.value = true;
  searchSupplier("");
};

const selectSupplier = (s: any) => {
  if (!s) return;
  form.value.supKode = s.kode || "";
  form.value.supNama = s.nama || "";
  showSupplierModal.value = false;
};

// ── Rekening Kas/Bank Modal ───────────────────────────────────────────
const showKasModal = ref(false);
const kasOptions = ref<any[]>([]);
const kasLoading = ref(false);

const searchKas = async (q: string) => {
  kasLoading.value = true;
  try {
    kasOptions.value = await maklonFormApi.getKasBank(q || "");
  } catch {
    /* silent */
  } finally {
    kasLoading.value = false;
  }
};

const openKasModal = () => {
  showKasModal.value = true;
  searchKas("");
};

const selectKas = (r: any) => {
  if (!r) return;
  form.value.rekKas = r.kode || "";
  form.value.rekNama = r.nama || "";
  showKasModal.value = false;
};

// ── Gudang Modal ──────────────────────────────────────────────────────
const showGudangModal = ref(false);
const gudangTarget = ref<"bahan" | "jadi">("bahan");
const gudangOptions = ref<any[]>([]);
const gudangLoading = ref(false);

const searchGudang = async (q: string) => {
  gudangLoading.value = true;
  try {
    gudangOptions.value = await maklonFormApi.getGudang(q || "");
  } catch {
    /* silent */
  } finally {
    gudangLoading.value = false;
  }
};

const openGudangModal = (target: "bahan" | "jadi") => {
  gudangTarget.value = target;
  showGudangModal.value = true;
  searchGudang("");
};

const selectGudang = async (g: any) => {
  if (!g) return;
  if (gudangTarget.value === "bahan") {
    form.value.gdgBahan = g.kode;
    form.value.gdgBahanNama = g.nama;
    showGudangModal.value = false;
    await refreshBahanHpp();
  } else {
    form.value.gdgBj = g.kode;
    form.value.gdgBjNama = g.nama;
    showGudangModal.value = false;
  }
};

// ── Barang Modal (bahan / barang jadi) ────────────────────────────────
const showBarangModal = ref(false);
const barangTarget = ref<"bahan" | "jadi">("bahan");
const barangOptions = ref<any[]>([]);
const barangLoading = ref(false);

const searchBarang = async (q: string) => {
  barangLoading.value = true;
  try {
    barangOptions.value = await maklonFormApi.getBarang(q || "");
  } catch {
    /* silent */
  } finally {
    barangLoading.value = false;
  }
};

const openBarangModal = (target: "bahan" | "jadi") => {
  barangTarget.value = target;
  showBarangModal.value = true;
  searchBarang("");
};

const selectBarang = async (b: any) => {
  if (!b) return;
  if (barangTarget.value === "bahan") {
    const exist = form.value.bahan.find((d) => d.brgKode === b.kode);
    if (exist) {
      toast.warning("Bahan sudah ada di daftar.");
      return;
    }
    const row: MaklonBahan = {
      brgKode: b.kode,
      brgNama: b.nama,
      barcode: b.barcode || b.kode,
      qty: 1,
      hpp: 0,
      hppKesepakatan: 0,
      nilai: 0,
      nilaiBuku: 0,
      nilaiKesepakatan: 0,
      keterangan: "",
    };
    form.value.bahan.push(row);
    await fetchHpp(row);
  } else {
    const exist = form.value.jadi.find((d) => d.brgKode === b.kode);
    if (exist) {
      toast.warning("Barang jadi sudah ada di daftar.");
      return;
    }
    form.value.jadi.push({
      brgKode: b.kode,
      brgNama: b.nama,
      barcode: b.barcode || b.kode,
      qty: 1,
      harga: 0,
      nilai: 0,
      keterangan: "",
    });
  }
  showBarangModal.value = false;
};

const removeBahan = (index: number) => {
  form.value.bahan.splice(index, 1);
};
const removeJadi = (index: number) => {
  form.value.jadi.splice(index, 1);
};

// ── HPP bahan (mengikuti avg cost gudang bahan) ───────────────────────
const fetchHpp = async (row: MaklonBahan) => {
  if (!form.value.gdgBahan || !row.brgKode) return;
  try {
    const res = await maklonFormApi.getHpp(row.brgKode, form.value.gdgBahan);
    const oldBuku = Number(row.hpp) || 0;
    const newBuku = Number(res?.hpp) || 0;
    row.hpp = newBuku;
    // Isi otomatis kesepakatan hanya jika belum pernah diubah manual.
    if (!row.hppKesepakatan || row.hppKesepakatan === oldBuku) {
      row.hppKesepakatan = newBuku;
    }
    row.nilaiBuku = (Number(row.qty) || 0) * row.hpp;
    row.nilaiKesepakatan =
      (Number(row.qty) || 0) * (Number(row.hppKesepakatan) || 0);
  } catch {
    /* silent */
  }
};

const refreshBahanHpp = async () => {
  for (const row of form.value.bahan) {
    await fetchHpp(row);
  }
};

// ── Computed totals ───────────────────────────────────────────────────
const totalBahanBuku = computed(() =>
  form.value.bahan.reduce(
    (s, d) => s + (Number(d.qty) || 0) * (Number(d.hpp) || 0),
    0
  )
);
const totalBahanKesepakatan = computed(() =>
  form.value.bahan.reduce(
    (s, d) => s + (Number(d.qty) || 0) * (Number(d.hppKesepakatan) || 0),
    0
  )
);
const totalSelisih = computed(
  () => totalBahanBuku.value - totalBahanKesepakatan.value
);
const totalBahan = computed(() => totalBahanKesepakatan.value);
const totalJadi = computed(() =>
  form.value.jadi.reduce(
    (s, d) => s + (Number(d.qty) || 0) * (Number(d.harga) || 0),
    0
  )
);
const totalBayar = computed(() => totalJadi.value - totalBahanKesepakatan.value);

// ── Load data edit ────────────────────────────────────────────────────
const loadData = async () => {
  const nomor = route.params.nomor as string;
  if (!nomor) {
    form.value = emptyForm();
    return;
  }
  isLoading.value = true;
  try {
    form.value.isEdit = true;
    const res = await maklonFormApi.getDetailForm(decodeURIComponent(nomor));
    Object.assign(form.value, res);
    form.value.bahan = (res.bahan || []).map((d: any) => ({
      ...d,
      qty: Number(d.qty) || 0,
      hpp: Number(d.hpp) || 0,
      hppKesepakatan: Number(d.hppKesepakatan ?? d.hpp) || 0,
      nilaiBuku: Number(d.nilaiBuku) || 0,
      nilaiKesepakatan: Number(d.nilaiKesepakatan ?? d.nilai) || 0,
      nilai: Number(d.nilai) || 0,
    }));
    form.value.jadi = (res.jadi || []).map((d: any) => ({
      ...d,
      qty: Number(d.qty) || 0,
      harga: Number(d.harga) || 0,
      nilai: Number(d.nilai) || 0,
    }));
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal mengambil data Maklon.");
    router.push({ name: "maklonBrowse" });
  } finally {
    isLoading.value = false;
  }
};

watch(
  () => route.params.nomor,
  () => {
    loadData();
  }
);

// ── Validasi & Simpan ─────────────────────────────────────────────────
const validateSave = async () => {
  if (!form.value.tanggal) {
    toast.warning("Tanggal wajib diisi.");
    return;
  }
  if (!form.value.supKode) {
    toast.warning("Pilih supplier terlebih dahulu.");
    return;
  }
  if (!form.value.gdgBahan) {
    toast.warning("Pilih gudang bahan terlebih dahulu.");
    return;
  }
  if (!form.value.gdgBj) {
    toast.warning("Pilih gudang barang jadi terlebih dahulu.");
    return;
  }
  if (!form.value.rekKas) {
    toast.warning("Pilih rekening kas/bank pembayaran.");
    return;
  }
  if (form.value.bahan.length === 0) {
    toast.warning("Minimal masukkan satu bahan yang diserahkan.");
    return;
  }
  if (form.value.jadi.length === 0) {
    toast.warning("Minimal masukkan satu barang jadi yang diterima.");
    return;
  }

  for (const d of form.value.bahan) {
    if ((Number(d.qty) || 0) <= 0) {
      toast.warning(`Qty bahan "${d.brgNama}" harus lebih dari 0.`);
      return;
    }
    if ((Number(d.hppKesepakatan) || 0) <= 0) {
      toast.warning(`HPP kesepakatan bahan "${d.brgNama}" harus lebih dari 0.`);
      return;
    }
  }
  for (const d of form.value.jadi) {
    if ((Number(d.qty) || 0) <= 0) {
      toast.warning(`Qty barang jadi "${d.brgNama}" harus lebih dari 0.`);
      return;
    }
    if ((Number(d.harga) || 0) <= 0) {
      toast.warning(`Harga barang jadi "${d.brgNama}" harus lebih dari 0.`);
      return;
    }
  }

  await refreshBahanHpp();
  const bahanKosong = form.value.bahan.find((d) => (Number(d.hpp) || 0) <= 0);
  if (bahanKosong) {
    toast.warning(
      `HPP bahan "${bahanKosong.brgNama}" tidak ditemukan. Periksa avg cost / harga beli.`
    );
    return;
  }

  if (totalBayar.value < 0) {
    toast.warning("Nilai bahan melebihi tagihan barang jadi.");
    return;
  }

  showSaveDialog.value = true;
};

const confirmSave = async () => {
  if (isSaving.value) return;
  isSaving.value = true;
  try {
    form.value.totalBahan = totalBahan.value;
    form.value.totalBahanBuku = totalBahanBuku.value;
    form.value.totalBahanKesepakatan = totalBahanKesepakatan.value;
    form.value.totalSelisih = totalSelisih.value;
    form.value.totalJadi = totalJadi.value;
    form.value.totalBayar = totalBayar.value;
    const res = await maklonFormApi.save(form.value);
    toast.success(`Maklon ${res.data?.nomor || ""} berhasil disimpan.`);
    showSaveDialog.value = false;
    const targetPath = route.path;
    router.push({ name: "maklonBrowse" });
    await nextTick();
    tabsStore.closeTab(targetPath);
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal menyimpan Maklon.");
  } finally {
    isSaving.value = false;
  }
};

const confirmCancel = () => {
  showCancelDialog.value = false;
  router.push({ name: "maklonBrowse" });
};

const confirmClose = async () => {
  showCloseDialog.value = false;
  const targetPath = route.path;
  router.push({ name: "maklonBrowse" });
  await nextTick();
  tabsStore.closeTab(targetPath);
};

onMounted(() => loadData());

const fmtQty = (v: number) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(v || 0);

const fmtMoney = (v: number) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(v || 0);
</script>

<template>
  <BaseForm
    :title="isEdit ? 'Ubah Maklon (Terima Jadi)' : 'Maklon Baru (Terima Jadi)'"
    :icon="IconPackage"
    :menu-id="MENU_ID"
    :is-loading="isLoading"
    :is-saving="isSaving"
    :is-edit-mode="isEdit"
    v-model:show-save-dialog="showSaveDialog"
    v-model:show-cancel-dialog="showCancelDialog"
    v-model:show-close-dialog="showCloseDialog"
    @validate-save="validateSave"
    @confirm-save="confirmSave"
    @confirm-cancel="confirmCancel"
    @confirm-close="confirmClose"
  >
    <!-- ── Header ──────────────────────────────────────────────────── -->
    <div class="form-header-grid">
      <div class="header-fields">
        <div class="grid-fields">
          <div class="f-row">
            <label class="f-lbl">No. Maklon</label>
            <input
              type="text"
              v-model="form.nomor"
              class="f-inp readonly-bg"
              placeholder="[ OTOMATIS ]"
              readonly
            />
          </div>

          <div class="f-row">
            <label class="f-lbl">Tanggal</label>
            <input type="date" v-model="form.tanggal" class="f-inp" />
          </div>

          <div class="f-row full-col">
            <label class="f-lbl">Supplier</label>
            <div class="search-group">
              <input
                type="text"
                :value="form.supKode"
                class="f-inp readonly-bg"
                style="width: 90px; flex: none"
                readonly
                placeholder="Kode"
              />
              <input
                type="text"
                :value="form.supNama"
                class="f-inp readonly-bg"
                readonly
                placeholder="Pilih supplier maklon..."
              />
              <button
                class="btn-srch btn-blue"
                type="button"
                @click="openSupplierModal"
              >
                <IconSearch :size="14" />
              </button>
            </div>
          </div>

          <div class="f-row full-col">
            <label class="f-lbl">Bayar Via</label>
            <div class="search-group">
              <input
                type="text"
                :value="form.rekKas"
                class="f-inp readonly-bg"
                style="width: 90px; flex: none"
                readonly
                placeholder="Kode"
              />
              <input
                type="text"
                :value="form.rekNama"
                class="f-inp readonly-bg"
                readonly
                placeholder="Pilih rekening kas/bank..."
              />
              <button class="btn-srch btn-blue" type="button" @click="openKasModal">
                <IconSearch :size="14" />
              </button>
            </div>
          </div>

          <div class="f-row full-col">
            <label class="f-lbl">Gudang Bahan</label>
            <div class="search-group">
              <input
                type="text"
                :value="form.gdgBahan"
                class="f-inp readonly-bg"
                style="width: 90px; flex: none"
                readonly
                placeholder="Kode"
              />
              <input
                type="text"
                :value="form.gdgBahanNama"
                class="f-inp readonly-bg"
                readonly
                placeholder="Pilih gudang asal bahan..."
              />
              <button
                class="btn-srch btn-blue"
                type="button"
                @click="openGudangModal('bahan')"
              >
                <IconSearch :size="14" />
              </button>
            </div>
          </div>

          <div class="f-row full-col">
            <label class="f-lbl">Gudang Jadi</label>
            <div class="search-group">
              <input
                type="text"
                :value="form.gdgBj"
                class="f-inp readonly-bg"
                style="width: 90px; flex: none"
                readonly
                placeholder="Kode"
              />
              <input
                type="text"
                :value="form.gdgBjNama"
                class="f-inp readonly-bg"
                readonly
                placeholder="Pilih gudang barang jadi..."
              />
              <button
                class="btn-srch btn-blue"
                type="button"
                @click="openGudangModal('jadi')"
              >
                <IconSearch :size="14" />
              </button>
            </div>
          </div>
        </div>

        <div class="f-row align-start mt-1">
          <label class="f-lbl mt-1">Keterangan</label>
          <textarea
            v-model="form.memo"
            class="f-txa"
            rows="2"
            placeholder="Catatan maklon..."
          ></textarea>
        </div>
      </div>

      <div class="header-summary">
        <div class="summary-box">
          <div class="summary-lbl">NILAI BARANG JADI</div>
          <div class="summary-val">{{ fmtMoney(totalJadi) }}</div>
          <div class="summary-line">
            <span>Bahan (nilai buku)</span>
            <span>{{ fmtMoney(totalBahanBuku) }}</span>
          </div>
          <div class="summary-line">
            <span>Offset kesepakatan</span>
            <span>{{ fmtMoney(totalBahanKesepakatan) }}</span>
          </div>
          <div class="summary-line">
            <span>Selisih Biaya Produksi</span>
            <span>{{ fmtMoney(totalSelisih) }}</span>
          </div>
          <div class="summary-line strong">
            <span>Dibayar Kas/Bank</span>
            <span>{{ fmtMoney(totalBayar) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Tabel Bahan ─────────────────────────────────────────────── -->
    <div class="detail-section mt-4">
      <div class="section-title mb-2 flex justify-between align-center">
        <span>Bahan Diserahkan ke Supplier</span>
        <v-btn
          size="small"
          color="primary"
          variant="flat"
          @click="openBarangModal('bahan')"
        >
          <template #prepend><IconPlus :size="14" /></template>
          Tambah Bahan
        </v-btn>
      </div>

      <div class="tbl-wrap">
        <table class="dtl-tbl">
          <thead>
            <tr>
              <th class="tc" style="width: 36px">NO</th>
              <th style="width: 120px">BARCODE</th>
              <th>NAMA BAHAN</th>
              <th style="width: 85px" class="tr">QTY �oZ</th>
              <th style="width: 105px" class="tr">HPP BUKU</th>
              <th style="width: 130px" class="tr">HPP KESEPAKATAN �oZ</th>
              <th style="width: 120px" class="tr">NILAI BUKU</th>
              <th style="width: 130px" class="tr">NILAI KESEPAKATAN</th>
              <th style="width: 105px" class="tr">SELISIH</th>
              <th style="width: 160px">KETERANGAN</th>
              <th class="tc" style="width: 40px">AKSI</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="form.bahan.length === 0">
              <td colspan="11" class="tc pa-6 text-grey italic">
                Belum ada bahan diserahkan. Klik "+ Tambah Bahan".
              </td>
            </tr>
            <tr v-for="(row, idx) in form.bahan" :key="'b' + idx">
              <td class="tc text-grey-darken-1 font-weight-bold">
                {{ idx + 1 }}
              </td>
              <td><span class="mono">{{ row.barcode }}</span></td>
              <td>
                <span class="font-weight-bold text-grey-darken-4">{{
                  row.brgNama
                }}</span>
              </td>
              <td>
                <input
                  type="number"
                  v-model.number="row.qty"
                  class="cell-inp tr qty-inp"
                  min="0"
                />
              </td>
              <td class="tr">
                <span class="num">{{ fmtMoney(row.hpp) }}</span>
              </td>
              <td>
                <input
                  type="number"
                  v-model.number="row.hppKesepakatan"
                  class="cell-inp tr"
                  min="0"
                  step="any"
                />
              </td>
              <td class="tr">
                <span class="num">{{
                  fmtMoney((Number(row.qty) || 0) * (Number(row.hpp) || 0))
                }}</span>
              </td>
              <td class="tr">
                <span class="num font-weight-bold">{{
                  fmtMoney(
                    (Number(row.qty) || 0) *
                      (Number(row.hppKesepakatan) || 0)
                  )
                }}</span>
              </td>
              <td class="tr">
                <span class="num">{{
                  fmtMoney(
                    (Number(row.qty) || 0) *
                      ((Number(row.hpp) || 0) -
                        (Number(row.hppKesepakatan) || 0))
                  )
                }}</span>
              </td>
              <td>
                <input
                  type="text"
                  v-model="row.keterangan"
                  class="cell-inp"
                  placeholder="Ket. bahan..."
                />
              </td>
              <td class="tc">
                <button
                  class="btn-del"
                  type="button"
                  @click="removeBahan(idx)"
                  title="Hapus baris"
                >
                  <IconTrash :size="14" />
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot v-if="form.bahan.length > 0">
            <tr class="tfoot-row">
              <td colspan="6" class="tr pr-2 text-caption text-grey">
                TOTAL BAHAN
              </td>
              <td class="tr font-weight-bold text-orange-darken-3 pr-2">
                {{ fmtMoney(totalBahanBuku) }}
              </td>
              <td class="tr font-weight-bold text-orange-darken-3 pr-2">
                {{ fmtMoney(totalBahanKesepakatan) }}
              </td>
              <td class="tr font-weight-bold text-orange-darken-3 pr-2">
                {{ fmtMoney(totalSelisih) }}
              </td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- ── Tabel Barang Jadi ───────────────────────────────────────── -->
    <div class="detail-section mt-4">
      <div class="section-title mb-2 flex justify-between align-center">
        <span>Barang Jadi Diterima</span>
        <v-btn
          size="small"
          color="primary"
          variant="flat"
          @click="openBarangModal('jadi')"
        >
          <template #prepend><IconPlus :size="14" /></template>
          Tambah Barang Jadi
        </v-btn>
      </div>

      <div class="tbl-wrap">
        <table class="dtl-tbl">
          <thead>
            <tr>
              <th class="tc" style="width: 36px">NO</th>
              <th style="width: 130px">BARCODE</th>
              <th>NAMA BARANG JADI</th>
              <th style="width: 95px" class="tr">QTY ✎</th>
              <th style="width: 130px" class="tr">HARGA / UNIT ✎</th>
              <th style="width: 120px" class="tr">NILAI</th>
              <th style="width: 180px">KETERANGAN ✎</th>
              <th class="tc" style="width: 40px">AKSI</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="form.jadi.length === 0">
              <td colspan="8" class="tc pa-6 text-grey italic">
                Belum ada barang jadi diterima. Klik "+ Tambah Barang Jadi".
              </td>
            </tr>
            <tr v-for="(row, idx) in form.jadi" :key="'j' + idx">
              <td class="tc text-grey-darken-1 font-weight-bold">
                {{ idx + 1 }}
              </td>
              <td><span class="mono">{{ row.barcode }}</span></td>
              <td>
                <span class="font-weight-bold text-grey-darken-4">{{
                  row.brgNama
                }}</span>
              </td>
              <td>
                <input
                  type="number"
                  v-model.number="row.qty"
                  class="cell-inp tr qty-inp"
                  min="0"
                />
              </td>
              <td>
                <input
                  type="number"
                  v-model.number="row.harga"
                  class="cell-inp tr qty-inp"
                  min="0"
                  placeholder="0"
                />
              </td>
              <td class="tr">
                <span class="num font-weight-bold">{{
                  fmtMoney((Number(row.qty) || 0) * (Number(row.harga) || 0))
                }}</span>
              </td>
              <td>
                <input
                  type="text"
                  v-model="row.keterangan"
                  class="cell-inp"
                  placeholder="Ket. barang jadi..."
                />
              </td>
              <td class="tc">
                <button
                  class="btn-del"
                  type="button"
                  @click="removeJadi(idx)"
                  title="Hapus baris"
                >
                  <IconTrash :size="14" />
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot v-if="form.jadi.length > 0">
            <tr class="tfoot-row">
              <td colspan="5" class="tr pr-2 text-caption text-grey">
                TOTAL BARANG JADI
              </td>
              <td class="tr font-weight-bold text-green-darken-4 pr-2">
                {{ fmtMoney(totalJadi) }}
              </td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- ── Dialog Simpan ───────────────────────────────────────────── -->
    <v-dialog v-model="showSaveDialog" max-width="360">
      <v-card rounded="lg">
        <v-card-title
          class="text-subtitle-1 font-weight-bold pa-3 bg-blue-darken-3 text-white"
        >
          Konfirmasi Simpan
        </v-card-title>
        <v-card-text class="pa-4 text-body-2">
          Simpan Maklon untuk supplier
          <strong>{{ form.supNama }}</strong
          >?<br />
          <span class="text-caption text-grey">
            Barang jadi: {{ fmtMoney(totalJadi) }} | Bahan buku:
            {{ fmtMoney(totalBahanBuku) }} | Offset:
            {{ fmtMoney(totalBahanKesepakatan) }} | Selisih:
            {{ fmtMoney(totalSelisih) }} | Dibayar:
            {{ fmtMoney(totalBayar) }}
          </span>
        </v-card-text>
        <v-card-actions class="pa-2 bg-grey-lighten-4 justify-end">
          <v-btn size="small" variant="outlined" @click="showSaveDialog = false"
            >Batal</v-btn
          >
          <v-btn
            size="small"
            color="primary"
            variant="flat"
            class="px-4"
            :loading="isSaving"
            @click="confirmSave"
            >Ya, Simpan</v-btn
          >
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── Dialog Batal ────────────────────────────────────────────── -->
    <v-dialog v-model="showCancelDialog" max-width="320">
      <v-card rounded="lg">
        <v-card-title
          class="text-subtitle-1 font-weight-bold pa-3 bg-red-darken-4 text-white"
        >
          Batalkan
        </v-card-title>
        <v-card-text class="pa-4 text-body-2">
          Keluar dari halaman ini? Perubahan yang belum disimpan akan hilang.
        </v-card-text>
        <v-card-actions class="pa-2 bg-grey-lighten-4 justify-end">
          <v-btn
            size="small"
            variant="outlined"
            @click="showCancelDialog = false"
            >Kembali</v-btn
          >
          <v-btn
            size="small"
            color="error"
            variant="flat"
            @click="confirmCancel"
            >Ya, Keluar</v-btn
          >
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── SearchModal Supplier ────────────────────────────────────── -->
    <SearchModal
      v-model="showSupplierModal"
      title="Pilih Supplier Maklon"
      :columns="[
        { key: 'kode', title: 'KODE', width: '100px' },
        { key: 'nama', title: 'NAMA SUPPLIER' },
      ]"
      :items="supplierOptions"
      :loading="supplierLoading"
      :server-search="true"
      search-placeholder="Cari kode atau nama supplier..."
      :search-keys="['kode', 'nama']"
      @select="selectSupplier"
      @search="searchSupplier"
    />

    <!-- ── SearchModal Rekening Kas/Bank ───────────────────────────── -->
    <SearchModal
      v-model="showKasModal"
      title="Pilih Rekening Kas/Bank"
      :columns="[
        { key: 'kode', title: 'KODE', width: '110px' },
        { key: 'nama', title: 'NAMA REKENING' },
      ]"
      :items="kasOptions"
      :loading="kasLoading"
      :server-search="true"
      search-placeholder="Cari kode atau nama rekening..."
      :search-keys="['kode', 'nama']"
      @select="selectKas"
      @search="searchKas"
    />

    <!-- ── SearchModal Gudang ──────────────────────────────────────── -->
    <SearchModal
      v-model="showGudangModal"
      :title="
        gudangTarget === 'bahan' ? 'Pilih Gudang Bahan' : 'Pilih Gudang Barang Jadi'
      "
      :columns="[
        { key: 'kode', title: 'KODE', width: '90px' },
        { key: 'nama', title: 'NAMA GUDANG' },
      ]"
      :items="gudangOptions"
      :loading="gudangLoading"
      :server-search="true"
      search-placeholder="Cari kode atau nama gudang..."
      :search-keys="['kode', 'nama']"
      @select="selectGudang"
      @search="searchGudang"
    />

    <!-- ── SearchModal Barang ──────────────────────────────────────── -->
    <SearchModal
      v-model="showBarangModal"
      :title="
        barangTarget === 'bahan' ? 'Pilih Bahan' : 'Pilih Barang Jadi'
      "
      :columns="[
        { key: 'kode', title: 'KODE / BARCODE', width: '130px' },
        { key: 'nama', title: 'NAMA BARANG' },
      ]"
      :items="barangOptions"
      :loading="barangLoading"
      :server-search="true"
      search-placeholder="Cari kode atau nama barang..."
      :search-keys="['kode', 'nama']"
      @select="selectBarang"
      @search="searchBarang"
    />
  </BaseForm>
</template>

<style scoped>
.form-header-grid {
  display: grid;
  grid-template-columns: 1fr 290px;
  gap: 20px;
  align-items: start;
}
@media (max-width: 960px) {
  .form-header-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
.header-fields {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.grid-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 16px;
}
.full-col {
  grid-column: 1 / -1;
}
@media (max-width: 600px) {
  .grid-fields {
    grid-template-columns: 1fr;
  }
}

.f-row {
  display: flex;
  align-items: center;
}
.align-start {
  align-items: flex-start !important;
}
.f-lbl {
  width: 110px;
  font-size: 11px;
  font-weight: 600;
  color: #4b5563;
  flex-shrink: 0;
}
.f-inp,
.f-txa {
  flex: 1;
  height: 28px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  padding: 0 8px;
  font-size: 11px;
  outline: none;
}
.f-txa {
  height: auto;
  padding: 4px 8px;
}
.f-inp:focus,
.f-txa:focus {
  border-color: #1976d2;
}
.readonly-bg {
  background: #f3f4f6;
  color: #6b7280;
}

.search-group {
  display: flex;
  flex: 1;
  gap: 4px;
}
.btn-srch {
  height: 28px;
  width: 32px;
  color: white;
  border: none;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.btn-blue {
  background: #3b5998;
}

.header-summary {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 12px;
}
.summary-box {
  background: #3b5998;
  color: white;
  padding: 12px;
  border-radius: 4px;
}
.summary-lbl {
  font-size: 10px;
  font-weight: 600;
  opacity: 0.85;
  text-align: right;
}
.summary-val {
  font-size: 24px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.summary-line {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  margin-top: 4px;
  opacity: 0.9;
}
.summary-line.strong {
  font-size: 11px;
  font-weight: 800;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.35);
  opacity: 1;
}

.section-title {
  font-size: 11px;
  font-weight: 700;
  color: #3b5998;
  text-transform: uppercase;
}
.tbl-wrap {
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  overflow: auto;
}
.dtl-tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}
.dtl-tbl thead tr {
  background: #3b5998;
}
.dtl-tbl th {
  color: white;
  font-weight: 700;
  padding: 6px;
  white-space: nowrap;
}
.dtl-tbl td {
  padding: 3px 4px;
  border-bottom: 1px solid #f0f0f0;
  vertical-align: middle;
}
.dtl-tbl tbody tr:hover td {
  background: rgba(21, 101, 192, 0.03);
}
.dtl-tbl tfoot .tfoot-row td {
  background: #f5f5f5;
  border-top: 2px solid #e0e0e0;
  padding: 5px 4px;
}

.mono {
  font-family: monospace;
  font-size: 10px;
  color: #6b7280;
}
.num {
  font-variant-numeric: tabular-nums;
}
.cell-inp {
  width: 100%;
  height: 24px;
  border: 1px solid #d1d5db;
  border-radius: 3px;
  padding: 0 4px;
  font-size: 11px;
  outline: none;
}
.cell-inp:focus {
  border-color: #3b5998;
}
.qty-inp {
  background: #e8e8f5;
  border-color: #a5a5d6;
  font-weight: 700;
  color: #3b5998;
}

.btn-del {
  background: none;
  border: none;
  color: #ef5350;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
}
.btn-del:hover {
  background: #ffebee;
}

.flex {
  display: flex;
}
.justify-between {
  justify-content: space-between;
}
.align-center {
  align-items: center;
}
.tc {
  text-align: center;
}
.tr {
  text-align: right;
}
.pr-2 {
  padding-right: 8px;
}
.mt-1 {
  margin-top: 4px;
}
.mt-4 {
  margin-top: 16px;
}
.mb-2 {
  margin-bottom: 8px;
}
.italic {
  font-style: italic;
}
.pa-4 {
  padding: 16px;
}
.pa-6 {
  padding: 24px;
}
</style>
