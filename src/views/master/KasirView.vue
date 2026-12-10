<script setup lang="ts">
import { ref } from "vue";
import { useToast } from "vue-toastification";
import { IconList, IconDownload } from "@tabler/icons-vue";
import BaseBrowse from "@/components/BaseBrowse.vue";
import { useBrowse } from "@/composables/useBrowse";
import { kasirApi, type Kasir } from "@/api/master/kasirApi";
import { exportToExcel } from "@/utils/exportExcel";

const MENU_ID = "37";
const toast = useToast();

const {
  items,
  isLoading,
  selected,
  canInsert,
  canEdit,
  canDelete,
  canExport,
  fetchData,
} = useBrowse<Kasir>({ menuId: MENU_ID, fetchApi: kasirApi.getAll });

const headers = [
  { title: "Kode", key: "kode", width: "120px", align: "center" },
  { title: "Nama Kasir", key: "nama", minWidth: "260px" },
];

// ── Export Excel (.xlsx) ────────────────────────────────────────────
const exportExcelData = () => {
  if (!items.value?.length) {
    toast.warning("Tidak ada data untuk diekspor.");
    return;
  }
  exportToExcel({
    title: "Export Data Master Kasir",
    filenamePrefix: "master-kasir",
    columns: [
      { header: "Kode", key: "kode", width: 14, align: "center" },
      { header: "Nama Kasir", key: "nama", width: 34 },
    ],
    rows: items.value,
  });
};

// ── Dialog ───────────────────────────────────────────────────────────
const dialog = ref(false);
const dialogTitle = ref("");
const isSaving = ref(false);

const emptyForm = () => ({ isEdit: false, kode: "", nama: "" });
const form = ref(emptyForm());

const errors = ref<{ kode?: string; nama?: string }>({});
const validateForm = (): boolean => {
  const e: typeof errors.value = {};
  if (!form.value.kode.trim()) e.kode = "Kode wajib diisi.";
  if (!form.value.nama.trim()) e.nama = "Nama wajib diisi.";
  errors.value = e;
  return Object.keys(e).length === 0;
};
const clearError = (f: keyof typeof errors.value) => {
  if (errors.value[f]) delete errors.value[f];
};

const openCreate = () => {
  form.value = emptyForm();
  errors.value = {};
  dialogTitle.value = "Tambah Kasir";
  dialog.value = true;
};

const openEdit = async (item: Kasir) => {
  try {
    const d = await kasirApi.getById(item.kode);
    form.value = { isEdit: true, kode: d.kode, nama: d.nama };
    errors.value = {};
    dialogTitle.value = "Ubah Kasir";
    dialog.value = true;
  } catch (e: any) {
    if (e?.isAuthExpired) return;
    toast.error(e.response?.data?.message ?? "Gagal memuat data.");
  }
};

const handleSave = async () => {
  if (isSaving.value) return;
  if (!validateForm()) {
    toast.warning("Periksa kembali data yang diisi.");
    return;
  }
  isSaving.value = true;
  try {
    await kasirApi.save(form.value);
    toast.success("Kasir berhasil disimpan.");
    dialog.value = false;
    await fetchData();
  } catch (e: any) {
    toast.error(e.response?.data?.message ?? "Gagal menyimpan.");
  } finally {
    isSaving.value = false;
  }
};

const handleDelete = async (item: Kasir) => {
  try {
    await kasirApi.delete(item.kode);
    toast.success("Kasir berhasil dihapus.");
    await fetchData();
  } catch (e: any) {
    toast.error(e.response?.data?.message ?? "Gagal menghapus.");
  }
};
</script>

<template>
  <BaseBrowse
    title="Master Data Kasir"
    :menu-id="MENU_ID"
    :icon="IconList"
    :headers="headers"
    :items="items ?? []"
    :is-loading="isLoading"
    :selected="selected"
    @update:selected="selected = $event"
    item-value="kode"
    :can-insert="canInsert"
    :can-edit="canEdit"
    :can-delete="canDelete"
    :can-export="canExport"
    search-placeholder="Cari kasir..."
    @refresh="fetchData"
    @add="openCreate"
    @edit="openEdit"
    @delete="handleDelete"
  >
    <template #extra-actions>
      <v-btn size="small" variant="tonal" color="success" @click="exportExcelData">
        <IconDownload :size="16" class="mr-1" /> Export
      </v-btn>
    </template>
  </BaseBrowse>

  <v-dialog v-model="dialog" max-width="440" persistent>
    <v-card rounded="lg">
      <v-card-title class="d-flex align-center gap-2 pa-3" style="background:#3B5998; color:white;">
        <IconList :size="20" /> {{ dialogTitle }}
      </v-card-title>

      <v-card-text class="pa-4 pt-4">
        <div class="f-row mb-2">
          <label class="f-lbl">Kode <span class="req">*</span></label>
          <input
            type="text"
            v-model="form.kode"
            class="f-inp-native"
            :class="{ 'f-err': errors.kode }"
            :disabled="isSaving || form.isEdit"
            maxlength="20"
            @input="clearError('kode')"
            placeholder="Contoh: KSR01"
          />
        </div>

        <div class="f-row mb-2">
          <label class="f-lbl">Nama <span class="req">*</span></label>
          <input
            type="text"
            v-model="form.nama"
            class="f-inp-native"
            :class="{ 'f-err': errors.nama }"
            :disabled="isSaving"
            maxlength="100"
            @input="clearError('nama')"
            placeholder="Nama kasir"
          />
        </div>

        <div v-if="errors.kode || errors.nama" class="f-row align-start mb-2">
          <label class="f-lbl"></label>
          <div class="f-err-text">
            <div v-if="errors.kode">{{ errors.kode }}</div>
            <div v-if="errors.nama">{{ errors.nama }}</div>
          </div>
        </div>
      </v-card-text>

      <v-divider />
      <v-card-actions class="pa-3">
        <v-spacer />
        <v-btn variant="text" @click="dialog = false" :disabled="isSaving">Batal</v-btn>
        <v-btn color="primary" variant="flat" @click="handleSave" :loading="isSaving" :disabled="isSaving">
          Simpan
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.f-row { display: flex; align-items: center; min-width: 0; }
.f-row.align-start { align-items: flex-start; }
.f-lbl {
  width: 110px;
  font-size: 11px;
  font-weight: 600;
  color: #4b5563;
  flex-shrink: 0;
}
.req { color: red; }
.f-inp-native {
  flex: 1;
  min-width: 0;
  height: 28px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  padding: 0 8px;
  font-size: 11px;
  outline: none;
  background: white;
}
.f-inp-native:focus { border-color: #3B5998; }
.f-inp-native:disabled { background-color: #f3f4f6; color: #6b7280; }
.f-err { border-color: #ef4444 !important; }
.f-err-text { flex: 1; font-size: 10px; color: #ef4444; }
</style>
