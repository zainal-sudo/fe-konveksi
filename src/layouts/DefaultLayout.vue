<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import api from "@/api/axios";
import { useToast } from "vue-toastification";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/authStore";
import { useTabsStore } from "@/stores/tabsStore";
import TabBar from "@/components/TabBar.vue";
import TabView from "@/components/TabView.vue";
import logoUrl from "@/assets/logo.png";
import {
  IconLayoutDashboard,
  IconCash,
  IconChevronDown,
  IconLogout,
  IconUser,
  IconLock,
  IconPrinter,
  IconBuildingBank,
  IconFileInvoice,
  IconReportMoney,
  IconBookmarks,
  IconTransferIn,
  IconTransferOut,
  IconReceipt2,
  IconBook,
  IconList,
  IconAdjustments,
  IconUsers,
  IconMenu2,
  IconArrowsExchange,
  IconTransfer,
  IconTruckDelivery,
  IconWallet,
  IconPackage,
  IconClipboardList,
} from "@tabler/icons-vue";

const router = useRouter();
const authStore = useAuthStore();
const tabsStore = useTabsStore();
const toast = useToast();
const drawer = ref(true);
const rail = ref(false);
const isMobile = ref(false);

// ── State Ganti Password ──────────────────────────────────────────────
const showPasswordDialog = ref(false);
const pwForm = ref({ oldPassword: "", newPassword: "", confirmPassword: "" });
const pwSaving = ref(false);
const pwError = ref("");

const userName = computed(() => authStore.userName);
const userCabang = computed(() => authStore.userCabang);

const openPasswordDialog = () => {
  pwForm.value = { oldPassword: "", newPassword: "", confirmPassword: "" };
  pwError.value = "";
  showPasswordDialog.value = true;
};

const submitChangePassword = async () => {
  pwError.value = "";
  if (!pwForm.value.oldPassword) {
    pwError.value = "Password lama wajib diisi.";
    return;
  }
  if (!pwForm.value.newPassword) {
    pwError.value = "Password baru wajib diisi.";
    return;
  }
  if (pwForm.value.newPassword !== pwForm.value.confirmPassword) {
    pwError.value = "Konfirmasi password tidak cocok.";
    return;
  }
  pwSaving.value = true;
  try {
    await api.post("/auth/change-password", pwForm.value);
    showPasswordDialog.value = false;
    toast.success("Password berhasil diganti.");
  } catch (e: any) {
    pwError.value = e.response?.data?.message || "Gagal mengganti password.";
  } finally {
    pwSaving.value = false;
  }
};

const logout = () => {
  authStore.logout();
  tabsStore.resetTabs();
  router.push("/login");
};

const goToSettingPrinter = () => {
  router.push({ name: "settingPrinter" });
};

// Toggle hamburger — beda behavior mobile vs desktop
const toggleDrawer = () => {
  if (isMobile.value) {
    drawer.value = !drawer.value; // mobile: show/hide sepenuhnya
  } else {
    rail.value = !rail.value; // desktop: expand/collapse rail
  }
};

const updateBreakpoint = () => {
  const w = window.innerWidth;
  isMobile.value = w <= 768;

  // Hanya set rail berdasarkan ukuran layar
  // Jangan reset drawer.value saat resize agar tidak mengganggu user
  if (!isMobile.value) {
    rail.value = w <= 1024;
    drawer.value = true; // desktop/tablet selalu tampil
  }
};

// Init pertama kali — set semua state
const initBreakpoint = () => {
  const w = window.innerWidth;
  isMobile.value = w <= 768;
  if (isMobile.value) {
    rail.value = false;
    drawer.value = false; // mobile: mulai tertutup
  } else if (w <= 1024) {
    rail.value = true;
    drawer.value = true;
  } else {
    rail.value = false;
    drawer.value = true;
  }
};

onMounted(() => {
  initBreakpoint();
  window.addEventListener("resize", updateBreakpoint);
});

onUnmounted(() => {
  window.removeEventListener("resize", updateBreakpoint);
});

// ── Menu struktur ─────────────────────────────────────────────────────
const menus = [
  {
    title: "Dashboard",
    icon: IconLayoutDashboard,
    route: "/",
    menuId: null,
  },
  {
    title: "Master",
    icon: IconBookmarks,
    menuId: null,
    children: [
	{
        title: "Cabang",
        icon: IconList,
        route: "/master/cabang",
        menuId: null,
      },
      {
        title: "Kelompok Rekening",
        icon: IconList,
        route: "/master/kelompok",
        menuId: "2",
      },
      {
        title: "Rekening",
        icon: IconList,
        route: "/master/rekening",
        menuId: "3",
        
      },
      {
        title: "Jenis Barang",
        icon: IconList,
        route: "/master/jenis-barang",
        menuId: "4",
      },
      {
        title: "Barang",
        icon: IconList,
        route: "/master/barang",
        menuId: "5",
      },
      {
        title: "Kategori Barang",
        icon: IconList,
        route: "/master/kategori",
        menuId: "6",
      },
      {
        title: "Proses",
        icon: IconList,
        route: "/master/proses",
        menuId: "7",
      },
      {
        title: "Supplier",
        icon: IconAdjustments,
        route: "/master/supplier",
        menuId: "8",
      },
      {
        title: "Jenis Supplier",
        icon: IconList,
        route: "/master/jenis-supplier",
        menuId: "35",
      },
      {
        title: "Kasir",
        icon: IconList,
        route: "/master/kasir",
        menuId: "37",
      },
      {
        title: "Customer",
        icon: IconList,
        route: "/master/customer",
        menuId: "9",
      },
	   {
        title: "Gudang",
        icon: IconList,
        route: "/master/gudang",
        menuId: "10",
      },
    ],
  },
  {
    title: "Pembelian",
    icon: IconCash,
    menuId: null,
    children: [
      {
        title: "PO",
        icon: IconReceipt2,
        route: "/transaksi/po",
        menuId: "11",
      },
      {
        title: "Penerimaan Barang",
        icon: IconTruckDelivery,
        route: "/transaksi/bpb",
        menuId: "12",
      },
      {
        title: "Invoice",
        icon: IconFileInvoice,
        route: "/transaksi/invoice",
        menuId: "13",
      },
      {
        title: "Retur Pembelian",
        icon: IconTruckDelivery,
        route: "/transaksi/retur",
        menuId: "14",
      },
      {
        title: "Pembayaran Supplier",
        icon: IconTruckDelivery,
        route: "/transaksi/bayarSupplier",
        menuId: "15",
      },
    ],
  },
  {
    title: "Produksi",
    icon: IconAdjustments,
    menuId: null,
    children: [
      {
        title: "Surat Perintah Kerja (SPK)",
        icon: IconFileInvoice,
        route: "/transaksi/spk",
        menuId: "16",
      },
      {
        title: "STBJ",
        icon: IconTruckDelivery,
        route: "/transaksi/stbj",
        menuId: "17",
      },
      {
        title: "Maklon (Terima Jadi)",
        icon: IconPackage,
        route: "/transaksi/maklon",
        menuId: "36",
      },
      {
        title: "Penyesuaian Stok",
        icon: IconAdjustments,
        route: "/transaksi/penyesuaian-stok",
        menuId: "18",
      },
      {
        title: "Mutasi Gudang",
        icon: IconTruckDelivery,
        route: "/transaksi/mutasi",
        menuId: "19",
      },
      {
        title: "Mutasi Cabang Out",
        icon: IconTruckDelivery,
        route: "/transaksi/mutasi-out",
        menuId: "20",
      },
      {
        title: "Mutasi Cabang In",
        icon: IconTruckDelivery,
        route: "/transaksi/mutasi-in",
        menuId: "21",
      },
    ],
  },
  {
    title: "Penjualan",
    icon: IconTruckDelivery,
    menuId: null,
    children: [
      {
        title: "Penjualan",
        icon: IconTruckDelivery,
        route: "/transaksi/penjualan",
        menuId: "22",
      },
      {
        title: "Order Custom",
        icon: IconClipboardList,
        route: "/transaksi/order-custom",
        menuId: "39",
      },
      {
        title: "Laporan Order Custom",
        icon: IconReportMoney,
        route: "/transaksi/order-custom/laporan",
        menuId: "40",
      },
      {
        title: "Pembayaran Customer",
        icon: IconCash,
        route: "/transaksi/bayarCustomer",
        menuId: "23",
      },
    ],
  },
  {
    title: "Accounting",
    icon: IconBook,
    menuId: null,
    children: [
      {
        title: "Jurnal Umum",
        icon: IconList,
        route: "/accounting/jurnal-umum",
        menuId: "24",
      },
      {
        title: "Pembayaran Lain Lain",
        icon: IconCash,
        route: "/accounting/pembayaran-lain",
        menuId: "25",
      },
      {
        title: "Penerimaan Lain Lain",
        icon: IconReportMoney,
        route: "/accounting/penerimaan-lain",
        menuId: "26",
      },
    ],
  },
 
  {
    title: "Laporan",
    icon: IconReportMoney,
    menuId: null,
    children: [
      { title: "Laporan Harian", icon: IconCash, route: "/laporan/harian", menuId: "" },
      {
        title: "List Jurnal",
        icon: IconList,
        route: "/laporan/list-jurnal",
        menuId: "27",
      },
	  {
        title: "Lap Persediaan",
        icon: IconList,
        route: "/laporan/persediaan",
        menuId: "28",
      },
	  {
        title: "Jual Per Item",
        icon: IconList,
        route: "/laporan/penjualan-item",
        menuId: "29",
      },
	  {
        title: "Laporan Hutang",
        icon: IconList,
        route: "/laporan/hutang",
        menuId: "30",
      },
	  {
        title: "Laporan Piutang",
        icon: IconList,
        route: "/laporan/piutang",
        menuId: "38",
      },
      {
        title: "Neraca",
        icon: IconList,
        route: "/laporan/neraca",
        menuId: "31",
      },
      {
        title: "Laba Rugi",
        icon: IconList,
        route: "/laporan/laba-rugi",
        menuId: "32",
      },
      {
        title: "Buku Pembantu UM",
        icon: IconWallet,
        route: "/laporan/buku-pembantu-um",
        menuId: "34",
      }
    ],
  },
  {
    title: "Tools",
    icon: IconUsers,
    menuId: null,
    children: [
      {
        title: "Master User",
        icon: IconUser,
        route: "/tools/users",
        menuId: "33",
      },
    ],
  },
];

// ── Filter Menu Berdasarkan Hak Akses ─────────────────────────────────
// User CABANG (bukan pusat '00') hanya boleh: Penjualan + Mutasi Out/In
// + Pembayaran Customer + Master Customer.
// Menu lain disembunyikan; routing guard menyisakan yang sama.
const userCabangKode = computed(() => (authStore.userCabang || "00"));
const isUserCabang = computed(() => userCabangKode.value !== "00");
const ROUTE_CABANG_DIIZINKAN = [
  "/", // Dashboard
  "/master/customer",
  "/transaksi/penjualan",
  "/transaksi/penjualan/create",
  "/transaksi/penjualan/form",
  "/transaksi/bayarCustomer",
  "/transaksi/bayarCustomer/baru",
  "/transaksi/bayarCustomer/ubah",
  "/transaksi/penyesuaian-stok",
  "/transaksi/mutasi-out",
  "/transaksi/mutasi-out/create",
  "/transaksi/mutasi-out/edit",
  "/transaksi/mutasi-in",
  "/transaksi/mutasi-in/create",
  "/transaksi/mutasi-in/edit",
  "/accounting/pembayaran-lain",
  "/accounting/pembayaran-lain/create",
  "/accounting/pembayaran-lain/edit",
  "/accounting/penerimaan-lain",
  "/accounting/penerimaan-lain/create",
  "/accounting/penerimaan-lain/edit",
  "/laporan/persediaan",
  "/laporan/penjualan-item",
  "/laporan/harian",
  "/laporan/list-jurnal",
  "/laporan/piutang",
  "/laporan/buku-pembantu-um",
];

const menuBolehUntukCabang = (menu: any) => {
  if (!isUserCabang.value) return true;
  const routes: string[] = menu.children
    ? menu.children.map((c: any) => c.route)
    : [menu.route];
  return routes.some((r) => r && ROUTE_CABANG_DIIZINKAN.includes(r));
};

const filteredMenus = computed(() => {
  return (
    menus
      .filter((menu) => menuBolehUntukCabang(menu))
      .map((menu) => {
        if (menu.children) {
          const allowedChildren = menu.children
            .filter(
              (child) =>
                (!child.menuId || authStore.can(child.menuId, "view")) &&
                menuBolehUntukCabang({ children: [child], route: child.route }),
            );
          return { ...menu, children: allowedChildren };
        }

        if (menu.menuId && !authStore.can(menu.menuId, "view")) {
          return null;
        }

        return menu;
      })
      // 1. Tambahkan type predicate 'as NonNullable<...>' agar TS tahu hasilnya tidak null
      .filter((menu): menu is NonNullable<typeof menu> => {
        if (!menu) return false;
        if (menu.children && menu.children.length === 0) return false;
        return true;
      })
  );
});

// Expand state per group
const openGroups = ref<Record<string, boolean>>({});
const toggleGroup = (title: string) => {
  if (openGroups.value[title]) {
    openGroups.value[title] = false;
  } else {
    openGroups.value = { [title]: true };
  }
};
</script>

<template>
  <v-app>
    <v-navigation-drawer
      v-model="drawer"
      :rail="!isMobile && rail"
      :temporary="isMobile"
      :permanent="!isMobile"
      class="finance-drawer"
      width="240"
      theme="dark"
    >
      <div class="drawer-brand" :class="{ 'rail-brand': rail }">
        <div class="brand-logo">
          <img :src="logoUrl" alt="Logo" class="img-logo" />
        </div>
        <transition name="fade">
          <div v-if="isMobile || !rail" class="brand-text">
            <div class="brand-title">E R P</div>
            <div class="brand-sub">Management System</div>
          </div>
        </transition>
      </div>

      <v-divider class="mx-3 mb-1" />

      <v-list density="compact" nav class="px-2">
        <template v-for="menu in filteredMenus" :key="menu.title">
          <v-list-item
            v-if="!menu.children"
            :to="menu.route"
            rounded="lg"
            class="mb-1"
            active-class="nav-active"
            :title="rail ? '' : menu.title"
          >
            <template #prepend>
              <component
                :is="menu.icon"
                :size="18"
                :stroke-width="1.8"
                class="nav-icon"
              />
            </template>
            <template #title v-if="isMobile || !rail">{{
              menu.title
            }}</template>
          </v-list-item>

          <template v-else>
            <v-list-item
              rounded="lg"
              class="mb-1 nav-group-header"
              :title="rail ? '' : menu.title"
              @click="(isMobile || !rail) && toggleGroup(menu.title)"
            >
              <template #prepend>
                <component
                  :is="menu.icon"
                  :size="18"
                  :stroke-width="1.8"
                  class="nav-icon"
                />
              </template>
              <template #title v-if="!rail">{{ menu.title }}</template>
              <template #append v-if="isMobile || !rail">
                <IconChevronDown
                  :size="14"
                  :stroke-width="2"
                  :style="{
                    transform: openGroups[menu.title] ? 'rotate(180deg)' : '',
                    transition: 'transform .2s',
                  }"
                />
              </template>
            </v-list-item>

            <v-expand-transition>
              <div
                v-if="openGroups[menu.title] && (isMobile || !rail)"
                class="nav-children"
              >
                <v-list-item
                  v-for="child in menu.children"
                  :key="child.title"
                  :to="child.route"
                  rounded="lg"
                  class="mb-0.5 nav-child-item"
                  active-class="nav-active"
                >
                  <template #prepend>
                    <component
                      :is="child.icon"
                      :size="15"
                      :stroke-width="1.7"
                      class="nav-child-icon"
                    />
                  </template>
                  <v-list-item-title class="nav-child-title">{{
                    child.title
                  }}</v-list-item-title>
                </v-list-item>
              </div>
            </v-expand-transition>
          </template>
        </template>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar flat class="finance-appbar" height="52">
      <v-btn variant="text" size="small" @click="toggleDrawer" class="ml-1">
        <IconMenu2 :size="20" :stroke-width="1.8" />
      </v-btn>

      <v-app-bar-title>
        <span class="appbar-title">Sistem E R P</span>
      </v-app-bar-title>

      <template #append>
        <v-menu>
          <template #activator="{ props }">
            <div class="appbar-user-btn" v-bind="props">
              <div class="appbar-avatar">
                {{ userName.charAt(0).toUpperCase() }}
              </div>
              <div class="appbar-info">
                <div class="appbar-name">{{ userName }}</div>
                <div class="appbar-cab">{{ userCabang }}</div>
              </div>
              <IconChevronDown :size="14" class="appbar-chevron" />
            </div>
          </template>

          <v-list density="compact" class="user-menu">
            <v-list-item @click="openPasswordDialog">
              <template #prepend>
                <IconLock
                  :size="15"
                  :stroke-width="1.8"
                  class="mr-2"
                  style="color: #3B5998"
                />
              </template>
              <v-list-item-title style="font-size: 13px"
                >Ganti Password</v-list-item-title
              >
            </v-list-item>
            <v-list-item @click="goToSettingPrinter">
              <template #prepend>
                <IconPrinter
                  :size="15"
                  :stroke-width="1.8"
                  class="mr-2"
                  style="color: #3B5998"
                />
              </template>
              <v-list-item-title style="font-size: 13px"
                >Setting Printer</v-list-item-title
              >
            </v-list-item>
            <v-divider class="my-1" />
            <v-list-item @click="logout">
              <template #prepend>
                <IconLogout
                  :size="15"
                  :stroke-width="1.8"
                  class="mr-2"
                  style="color: #c62828"
                />
              </template>
              <v-list-item-title style="font-size: 13px; color: #c62828"
                >Keluar</v-list-item-title
              >
            </v-list-item>
          </v-list>
        </v-menu>
      </template>
    </v-app-bar>

    <v-main class="finance-main">
      <div class="finance-main-inner">
        <TabBar v-if="tabsStore.isReady && tabsStore.tabs.length > 0" />
        <TabView />
      </div>
    </v-main>
  </v-app>

  <v-dialog v-model="showPasswordDialog" max-width="380" persistent>
    <v-card rounded="lg">
      <v-card-title class="pw-dialog-title">
        <IconLock :size="18" :stroke-width="1.8" color="#3B5998" />
        Ganti Password
      </v-card-title>
      <v-card-text class="pa-4 pt-2">
        <div class="pw-field">
          <label class="pw-lbl">Password Lama</label>
          <input
            v-model="pwForm.oldPassword"
            type="password"
            class="pw-inp"
            placeholder="Masukkan password lama"
            autocomplete="current-password"
          />
        </div>
        <div class="pw-field">
          <label class="pw-lbl">Password Baru</label>
          <input
            v-model="pwForm.newPassword"
            type="password"
            class="pw-inp"
            placeholder="Masukkan password baru"
            autocomplete="new-password"
          />
        </div>
        <div class="pw-field">
          <label class="pw-lbl">Ulangi Password Baru</label>
          <input
            v-model="pwForm.confirmPassword"
            type="password"
            class="pw-inp"
            placeholder="Ketik ulang password baru"
            autocomplete="new-password"
            @keydown.enter="submitChangePassword"
          />
        </div>
        <div v-if="pwError" class="pw-error">{{ pwError }}</div>
      </v-card-text>
      <v-card-actions class="pa-4 pt-0">
        <v-spacer />
        <v-btn variant="text" size="small" @click="showPasswordDialog = false"
          >Batal</v-btn
        >
        <v-btn
          color="primary"
          variant="flat"
          size="small"
          :loading="pwSaving"
          @click="submitChangePassword"
        >
          Simpan
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
/* ── Drawer ── */
.finance-drawer {
  background: #2a497c !important;
  border-right: none !important;
}

.drawer-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px 10px;
  min-height: 64px;
  transition: padding 0.2s ease;
}

.rail-brand {
  padding-left: 0 !important;
  padding-right: 0 !important;
  justify-content: center !important;
}

.brand-logo {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}
.img-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 4px;
}

.brand-title {
  font-size: 14px;
  font-weight: 700;
  color: white;
  letter-spacing: 0.05em;
}
.brand-sub {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.65);
}

/* Nav items */
.nav-icon {
  flex-shrink: 0;
}
.nav-group-header {
  cursor: pointer;
}

.nav-children {
  padding-left: 8px;
}
.nav-child-icon {
  flex-shrink: 0;
}
.nav-child-title {
  font-size: 12px !important;
}

/* Active state */
:deep(.nav-active) {
  background: rgba(255, 255, 255, 0.15) !important;
}

/* ── App Bar ── */
.finance-appbar {
  background: white !important;
  border-bottom: 1px solid #c8c8e6 !important;
  box-shadow: 0 1px 4px rgba(46, 46, 125, 0.1) !important;
}
.appbar-title {
  font-size: 14px;
  font-weight: 600;
  color: #3B5998;
}

/* ── Main ── */
.finance-main {
  background-color: #f1f1f8 !important;
  min-height: 100vh;
}

.finance-main-inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

/* Transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Sembunyikan content di drawer saat rail aktif */
.finance-drawer :deep(.v-list-item__content) {
  display: none;
}
.finance-drawer:not(.v-navigation-drawer--rail) :deep(.v-list-item__content) {
  display: flex;
}

/* ── User menu dropdown ── */
.user-menu {
  min-width: 170px !important;
}

/* ── Password dialog ── */
.pw-dialog-title {
  font-size: 14px !important;
  font-weight: 700 !important;
  border-top: 3px solid #3B5998;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 16px 12px;
}
.pw-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 12px;
}
.pw-field:last-of-type {
  margin-bottom: 0;
}
.pw-lbl {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
}
.pw-inp {
  height: 36px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 0 10px;
  font-size: 13px;
  outline: none;
  width: 100%;
  box-sizing: border-box;
}
.pw-inp:focus {
  border-color: #3B5998;
  box-shadow: 0 0 0 3px rgba(46, 46, 125, 0.1);
}
.pw-error {
  font-size: 12px;
  color: #c62828;
  font-weight: 600;
  background: #ffebee;
  border-radius: 4px;
  padding: 8px 10px;
  margin-top: 10px;
}

/* ── Appbar user button ── */
.appbar-user-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-right: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 8px;
  transition: background 0.15s;
}
.appbar-user-btn:hover {
  background: rgba(46, 46, 125, 0.08);
}
.appbar-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #3B5998;
  color: white;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.appbar-info {
  display: flex;
  flex-direction: column;
}
.appbar-name {
  font-size: 13px;
  font-weight: 600;
  color: #1a1a1a;
  line-height: 1.2;
}
.appbar-cab {
  font-size: 11px;
  color: #6b7280;
}
.appbar-chevron {
  color: #9ca3af;
  margin-left: 2px;
}

.finance-drawer.v-navigation-drawer--rail :deep(.v-list-item__content) {
  display: none !important;
}
.finance-drawer:not(.v-navigation-drawer--rail) :deep(.v-list-item__content) {
  display: grid !important; /* Vuetify 3 defaultnya pakai grid, bukan flex */
  opacity: 1 !important;
  visibility: visible !important;
}

/* ── Responsif DefaultLayout ── */
@media (max-width: 768px) {
  .appbar-info,
  .appbar-chevron {
    display: none;
  }
  .appbar-user-btn {
    margin-right: 4px;
    padding: 4px;
  }
  .appbar-title {
    font-size: 13px;
  }
  .finance-drawer {
    width: 240px !important;
  }
  /* Kembalikan tampilan konten menu di mobile */
  .finance-drawer :deep(.v-list-item__content) {
    display: grid !important;
    opacity: 1 !important;
    visibility: visible !important;
  }
}
</style>