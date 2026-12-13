<script setup lang="ts">
import { ref, computed, onMounted, onActivated, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import BaseForm from "@/components/BaseForm.vue";
import SearchModal from "@/components/SearchModal.vue";
import { useTabsStore } from "@/stores/tabsStore";
import { useFormSession } from "@/composables/useFormSession";
import { useBrowseNavigation } from "@/composables/useBrowseNavigation";
import {
  IconClipboardList,
  IconSearch,
  IconPlus,
  IconTrash,
} from "@tabler/icons-vue";
import {
  orderCustomFormApi,
  type OrderCustomForm,
  type OrderCustomDetail,
} from "@/api/transaksi/orderCustomFormApi";

const route = useRoute();
const router = useRouter();
const toast = useToast();
const tabsStore = useTabsStore();
const { saveFormData, loadFormData, clearFormData } = useFormSession<OrderCustomForm>("orderCustom");
const { goBrowseCloseCurrent } = useBrowseNavigation();

const MENU_ID = "39";
const today = new Date().toISOString().slice(0, 10);
const isEdit = computed(() => !!route.params.nomor);
const isLoading = ref(false);
const isSaving = ref(false);
const showSaveDialog = ref(false);
const showCancelDialog = ref(false);
const showCloseDialog = ref(false);
const suppressDraftSave = ref(false);

const emptyForm = (): OrderCustomForm => ({
  isEdit: false,
  nomor: "",
  tanggal: today,
  custKode: "",
  custNama: "",
  memo: "",
  detail: [],
  hasPenjualan: false,
});

const form = ref<OrderCustomForm>(emptyForm());
const isLocked = computed(() => isEdit.value && !!form.value.hasPenjualan);

// ── Opsi pencarian ────────────────────────────────────────────────────
const barangOptions = ref<any[]>([]);
const customerOptions = ref<any[]>([]);
const barangLoading = ref(false);
const customerLoading = ref(false);
const showBarangModal = ref(false);
const showCustomerModal = ref(false);

const loadSearchOptions = async () => {
  try {
    const [b, c] = await Promise.all([
      orderCustomFormApi.getBarang(""),
      orderCustomFormApi.getCustomer(""),
    ]);
    barangOptions.value = b || [];
    customerOptions.value = c || [];
  } catch {
    /* silent */
  }
};

const searchBarang = async (q: string) => {
  barangLoading.value = true;
  try {
    barangOptions.value = await orderCustomFormApi.getBarang(q || "");
  } catch {
    /* silent */
  } finally {
    barangLoading.value = false;
  }
};

const searchCustomer = async (q: string) => {
  customerLoading.value = true;
  try {
    customerOptions.value = await orderCustomFormApi.getCustomer(q || "");
  } catch {
    /* silent */
  } finally {
    customerLoading.value = false;
  }
};

const selectCustomer = (cus: any) => {
  if (!cus) return;
  form.value.custKode = cus.kode ?? cus.Kode ?? "";
  form.value.custNama = cus.nama ?? cus.Nama ?? "";
  showCustomerModal.value = false;
};

const clearCustomer = () => {
  form.value.custKode = "";
  form.value.custNama = "";
};

const pushBarang = (brg: any): "added" | "duplicate" | "invalid" => {
  if (!brg) return "invalid";
  if (isLocked.value) return "invalid";
  const kode = Number(brg.kode ?? brg.Kode);
  if (!kode) return "invalid";
  if (form.value.detail.some((d) => Number(d.brgKode) === kode)) return "duplicate";
  const row: OrderCustomDetail = {
    brgKode: kode,
    brgNama: brg.nama ?? brg.Nama ?? "",
    satuan: brg.satuan ?? brg.Satuan ?? "",
    qty: 1,
    harga: 0,
    keterangan: "",
  };
  form.value.detail.push(row);
  return "added";
};

const addBarang = (brg: any) => {
  const res = pushBarang(brg);
  if (res === "duplicate") {
    toast.warning("Barang sudah ada di daftar. Ubah qty pada baris yang sudah ada.");
    return;
  }
  if (res === "added") showBarangModal.value = false;
};

const addBarangMultiple = (list: any[]) => {
  if (isLocked.value) return;
  let added = 0;
  let duplicate = 0;
  for (const brg of list || []) {
    const res = pushBarang(brg);
    if (res === "added") added++;
    else if (res === "duplicate") duplicate++;
  }
  showBarangModal.value = false;
  if (added > 0) toast.success(`${added} barang ditambahkan.`);
  if (duplicate > 0)
    toast.warning(`${duplicate} barang dilewati karena sudah ada di daftar.`);
};

const removeRow = (index: number) => {
  if (isLocked.value) return;
  form.value.detail.splice(index, 1);
};

const rowNilai = (d: OrderCustomDetail) => (Number(d.qty) || 0) * (Number(d.harga) || 0);
const totalQty = computed(() => form.value.detail.reduce((s, d) => s + (Number(d.qty) || 0), 0));
const totalNilai = computed(() =>
  form.value.detail.reduce((s, d) => s + (Number(d.qty) || 0) * (Number(d.harga) || 0), 0)
);

// ── Nomor otomatis (preview; nomor final tetap dibuat backend saat simpan) ──
const muatNomorOtomatis = async () => {
  if (isEdit.value) return;
  try {
    const init = await orderCustomFormApi.getInitData(form.value.tanggal);
    form.value.nomor = init?.nomorOtomatis || "";
  } catch {
    form.value.nomor = "";
  }
};

const loadData = async () => {
  const nomor = route.params.nomor as string;
  if (!nomor) {
    const draft = loadFormData();
    if (draft) {
      Object.assign(form.value, draft);
      if (!Array.isArray(form.value.detail)) form.value.detail = [];
      await muatNomorOtomatis();
    } else {
      form.value = emptyForm();
      await muatNomorOtomatis();
    }
    return;
  }

  isLoading.value = true;
  try {
    form.value.isEdit = true;
    const res = await orderCustomFormApi.getDetailForm(decodeURIComponent(nomor));
    Object.assign(form.value, res);
    form.value.hasPenjualan = !!res.hasPenjualan;
    form.value.detail = (res.detail || []).map((d: any) => ({
      no: d.no,
      brgKode: Number(d.brgKode),
      brgNama: d.brgNama || "",
      satuan: d.satuan || "",
      qty: Number(d.qty) || 0,
      harga: Number(d.harga) || 0,
      keterangan: d.keterangan || "",
    }));
    if (form.value.hasPenjualan) {
      toast.warning("Order custom ini sudah dipakai di penjualan dan tidak dapat diubah.");
    }
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal mengambil data order custom.");
    goBrowseCloseCurrent("orderCustomBrowse");
  } finally {
    isLoading.value = false;
  }
};

const validateSave = (): boolean => {
  if (isLocked.value) {
    toast.warning("Order custom ini sudah dipakai di penjualan, tidak bisa disimpan.");
    return false;
  }
  if (!form.value.tanggal) {
    toast.warning("Tanggal order custom harus diisi.");
    return false;
  }
  if (form.value.detail.length === 0) {
    toast.warning("Minimal masukkan satu barang.");
    return false;
  }
  const seen = new Set<number>();
  for (const d of form.value.detail) {
    const kode = Number(d.brgKode);
    if (!kode) {
      toast.warning("Ada baris yang belum memilih barang.");
      return false;
    }
    if (seen.has(kode)) {
      toast.warning(`Barang ${d.brgNama || kode} muncul lebih dari satu baris.`);
      return false;
    }
    seen.add(kode);
    if ((Number(d.qty) || 0) <= 0) {
      toast.warning(`Qty "${d.brgNama}" harus lebih dari 0.`);
      return false;
    }
    if ((Number(d.harga) || 0) < 0) {
      toast.warning(`Harga "${d.brgNama}" tidak boleh minus.`);
      return false;
    }
  }
  return true;
};

const onValidateSave = () => {
  if (!validateSave()) return;
  showSaveDialog.value = true;
};

const confirmSave = async () => {
  if (isSaving.value) return;
  isSaving.value = true;
  try {
    const res = await orderCustomFormApi.save(form.value);
    toast.success(`Order custom ${res?.nomor || form.value.nomor} berhasil disimpan.`);
    showSaveDialog.value = false;
    suppressDraftSave.value = true;
    clearFormData();
    form.value = emptyForm();
    goBrowseCloseCurrent("orderCustomBrowse");
  } catch (e: any) {
    toast.error(e.response?.data?.message || "Gagal menyimpan order custom.");
  } finally {
    isSaving.value = false;
    suppressDraftSave.value = false;
  }
};

const confirmCancel = () => {
  showCancelDialog.value = false;
  goBrowseCloseCurrent("orderCustomBrowse");
};

const confirmClose = () => {
  showCloseDialog.value = false;
  goBrowseCloseCurrent("orderCustomBrowse");
};

const registerTabClose = () => {
  const myTab = tabsStore.tabs.find((t) => t.id === tabsStore.activeTabId);
  if (myTab) {
    myTab.onClose = () => {
      if (!isEdit.value) clearFormData();
    };
  }
};

onMounted(async () => {
  registerTabClose();
  await loadData();
  loadSearchOptions();
});

let justMounted = true;
onActivated(async () => {
  if (justMounted) {
    justMounted = false;
    return;
  }
  registerTabClose();
  await loadData();
  loadSearchOptions();
});

watch(
  form,
  (val) => {
    if (suppressDraftSave.value) return;
    if (!isEdit.value) saveFormData(val);
  },
  { deep: true }
);

watch(
  () => form.value.tanggal,
  () => {
    if (!isEdit.value) muatNomorOtomatis();
  }
);

watch(
  () => route.params.nomor,
  () => loadData()
);

const fmt = (v: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(v || 0);
const fmtMoney = (v: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(v || 0);
</script>

<template>
  <BaseForm
    :title="isEdit ? 'Ubah Order Custom' : 'Tambah Order Custom'"
    :icon="IconClipboardList"
    :menu-id="MENU_ID"
    :is-loading="isLoading"
    :is-saving="isSaving"
    :is-edit-mode="isEdit"
    v-model:show-save-dialog="showSaveDialog"
    v-model:show-cancel-dialog="showCancelDialog"
    v-model:show-close-dialog="showCloseDialog"
    @validate-save="onValidateSave"
    @confirm-save="confirmSave"
    @confirm-cancel="confirmCancel"
    @confirm-close="confirmClose"
  >
    <div class="oc-page">
      <div class="oc-section">
        <div class="oc-header-grid">
          <div class="f-row">
            <label class="f-lbl">No. Order</label>
            <input type="text" v-model="form.nomor" class="f-inp" readonly placeholder="[ OTOMATIS ]" />
          </div>
          <div class="f-row">
            <label class="f-lbl required">Tanggal <span class="red">*</span></label>
            <input type="date" v-model="form.tanggal" class="f-inp" :disabled="isLocked" />
          </div>
          <div class="f-row">
            <label class="f-lbl">Customer</label>
            <div class="search-group">
              <input type="text" :value="form.custKode" class="f-inp w-30" readonly placeholder="Kode" />
              <input type="text" :value="form.custNama || ''" class="f-inp w-70" readonly placeholder="(Opsional)" />
              <button class="btn-search" type="button" :disabled="isLocked" @click="showCustomerModal = true">
                <IconSearch :size="14" />
              </button>
              <button v-if="form.custKode && !isLocked" class="btn-search btn-clear" type="button" @click="clearCustomer">✕</button>
            </div>
          </div>
        </div>

        <div v-if="isLocked" class="locked-banner">
          Order custom ini sudah dipakai di penjualan. Data tidak dapat diubah.
        </div>

        <div class="f-row mt-1">
          <label class="f-lbl">Memo</label>
          <textarea
            v-model="form.memo"
            class="f-inp f-txa"
            rows="2"
            maxlength="255"
            :readonly="isLocked"
            placeholder="Catatan order (opsional)..."
          ></textarea>
        </div>
      </div>

      <div class="oc-section">
        <div class="detail-head">
          <div class="section-title">Detail Barang</div>
          <v-btn
            size="x-small"
            color="green-darken-3"
            class="font-weight-bold text-white"
            :disabled="isLocked"
            @click="showBarangModal = true"
          >
            <IconPlus :size="12" class="mr-1" /> Tambah Barang
          </v-btn>
        </div>

        <div class="table-wrap">
          <table class="detail-table">
            <thead>
              <tr>
                <th class="tc" style="width: 40px">NO</th>
                <th style="min-width: 210px">NAMA BARANG</th>
                <th style="width: 80px" class="tc">SATUAN</th>
                <th style="width: 90px" class="tr">QTY</th>
                <th style="width: 140px" class="tr">HARGA</th>
                <th style="width: 140px" class="tr">NILAI</th>
                <th style="min-width: 160px">KETERANGAN</th>
                <th class="tc" style="width: 50px">AKSI</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, idx) in form.detail" :key="idx">
                <td class="tc">{{ idx + 1 }}</td>
                <td>
                  <div class="barang-cell">
                    <button
                      class="barang-pick"
                      type="button"
                      :disabled="isLocked"
                      title="Ganti barang"
                      @click="showBarangModal = true"
                    >
                      <IconSearch :size="12" />
                    </button>
                    <div>
                      <div class="barang-nama">{{ row.brgNama }}</div>
                      <div class="barang-kode">Kode: {{ row.brgKode }}</div>
                    </div>
                  </div>
                </td>
                <td class="tc">{{ row.satuan || "-" }}</td>
                <td>
                  <input
                    type="number"
                    v-model.number="row.qty"
                    min="0"
                    step="any"
                    class="cell-inp tr"
                    :disabled="isLocked"
                  />
                </td>
                <td>
                  <div class="currency-wrap">
                    <span class="currency-prefix">Rp</span>
                    <input
                      type="number"
                      v-model.number="row.harga"
                      min="0"
                      step="any"
                      class="cell-inp tr"
                      :disabled="isLocked"
                    />
                  </div>
                </td>
                <td class="tr font-weight-bold">{{ fmtMoney(rowNilai(row)) }}</td>
                <td>
                  <input
                    type="text"
                    v-model="row.keterangan"
                    class="cell-inp"
                    maxlength="150"
                    :readonly="isLocked"
                    placeholder="Opsional..."
                  />
                </td>
                <td class="tc">
                  <button class="cell-btn-delete" type="button" :disabled="isLocked" @click="removeRow(idx)">
                    <IconTrash :size="13" />
                  </button>
                </td>
              </tr>
              <tr v-if="form.detail.length === 0">
                <td colspan="8" class="tc empty-row">
                  Belum ada barang. Klik tombol "Tambah Barang".
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="total-bar">
          <div class="total-item">
            <span>Total Item</span>
            <strong>{{ form.detail.length }}</strong>
          </div>
          <div class="total-item">
            <span>Total Qty</span>
            <strong>{{ fmt(totalQty) }}</strong>
          </div>
          <div class="total-item total-grand">
            <span>Total Nilai</span>
            <strong>Rp {{ fmtMoney(totalNilai) }}</strong>
          </div>
        </div>
      </div>
    </div>

    <SearchModal
      v-model="showBarangModal"
      title="Pilih Barang"
      :columns="[
        { key: 'kode', title: 'KODE', width: '110px' },
        { key: 'nama', title: 'NAMA BARANG' },
        { key: 'satuan', title: 'SATUAN', width: '80px', align: 'center' },
      ]"
      :items="barangOptions"
      :loading="barangLoading"
      :server-search="true"
      :multiselect="true"
      item-key="kode"
      search-placeholder="Cari kode atau nama barang..."
      :search-keys="['kode', 'nama']"
      @select="addBarang"
      @select-multiple="addBarangMultiple"
      @search="searchBarang"
    />

    <SearchModal
      v-model="showCustomerModal"
      title="Pilih Customer"
      :columns="[
        { key: 'kode', title: 'KODE', width: '100px' },
        { key: 'nama', title: 'NAMA CUSTOMER' },
      ]"
      :items="customerOptions"
      :loading="customerLoading"
      :server-search="true"
      search-placeholder="Cari kode atau nama customer..."
      :search-keys="['kode', 'nama']"
      @select="selectCustomer"
      @search="searchCustomer"
    />
  </BaseForm>
</template>

<style scoped>
.oc-page { padding: 12px; display: flex; flex-direction: column; gap: 12px; }
.oc-section {
  background: #fff;
  border: 1px solid #c8c8e6;
  border-radius: 8px;
  padding: 14px 16px;
  box-shadow: 0 1px 4px rgba(46, 46, 125, 0.08);
}
.oc-header-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 18px; }
.f-row { display: grid; grid-template-columns: 130px minmax(0, 1fr); align-items: center; gap: 8px; }
.f-lbl { font-size: 12px; font-weight: 600; color: #374151; text-align: left; }
.red { color: #dc2626; }
.f-inp {
  height: 32px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 0 8px;
  font-size: 12.5px;
  outline: none;
  background: #fff;
}
.f-inp:focus { border-color: #1e40af; }
.f-inp[readonly] { background: #f3f4f6; }
.f-txa { height: auto; padding: 8px; resize: vertical; font-family: inherit; }
.search-group { display: flex; gap: 4px; align-items: center; }
.w-30 { width: 30%; }
.w-70 { width: 70%; }
.btn-search {
  height: 32px;
  width: 32px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: #f8fafc;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.btn-search:hover { background: #eef2ff; }
.btn-clear { color: #b91c1c; font-weight: 700; }
.mt-1 { margin-top: 10px; }

.locked-banner {
  margin-top: 10px;
  padding: 8px 12px;
  border-radius: 6px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  font-size: 12.5px;
  font-weight: 600;
}

.detail-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.section-title { font-size: 13px; font-weight: 700; color: #1e40af; text-transform: uppercase; letter-spacing: 0.3px; }

.table-wrap { overflow-x: auto; }
.detail-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.detail-table thead th {
  background: #1e40af;
  color: #fff;
  padding: 8px 10px;
  font-size: 11.5px;
  font-weight: 700;
  text-align: left;
  white-space: nowrap;
}
.detail-table thead th.tc { text-align: center; }
.detail-table thead th.tr { text-align: right; }
.detail-table tbody td { padding: 5px 8px; border-bottom: 1px solid #eef2f7; vertical-align: middle; }
.detail-table tbody tr:hover td { background: #f8fafc; }

.tc { text-align: center; }
.tr { text-align: right; }
.empty-row { color: #9ca3af; font-style: italic; padding: 18px !important; }

.barang-cell { display: flex; align-items: center; gap: 8px; }
.barang-pick {
  height: 26px; width: 26px; border: 1px solid #d1d5db; border-radius: 6px;
  background: #f8fafc; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
}
.barang-pick:hover { background: #eef2ff; }
.barang-nama { font-weight: 600; color: #1f2937; }
.barang-kode { font-size: 10.5px; color: #9ca3af; }

.cell-inp {
  width: 100%;
  height: 30px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 0 7px;
  font-size: 12.5px;
  outline: none;
  background: #fff;
  box-sizing: border-box;
}
.cell-inp:focus { border-color: #1e40af; }
.cell-inp[readonly] { background: #f3f4f6; }
.cell-inp[disabled] { background: #f3f4f6; }
.currency-wrap { display: flex; align-items: center; border: 1px solid #d1d5db; border-radius: 6px; overflow: hidden; }
.currency-prefix { padding: 0 6px; font-size: 11.5px; color: #6b7280; background: #f8fafc; height: 30px; display: flex; align-items: center; }
.currency-wrap .cell-inp { border: none; border-radius: 0; }
.cell-btn-delete {
  height: 26px; width: 26px; border: 1px solid #fecaca; border-radius: 6px;
  background: #fef2f2; color: #b91c1c; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
}
.cell-btn-delete:disabled { opacity: 0.4; cursor: not-allowed; }

.total-bar { display: flex; justify-content: flex-end; gap: 26px; margin-top: 12px; padding-top: 10px; border-top: 2px solid #e0e7ff; }
.total-item { display: flex; flex-direction: column; gap: 2px; text-align: right; font-size: 11.5px; color: #6b7280; }
.total-item strong { font-size: 14px; color: #1f2937; }
.total-grand strong { color: #1e40af; font-size: 16px; }
</style>
