import { MenuItem, TableInfo, TableOrder, WaiterCall } from '../types';
import {
  createSeedOrders,
  createSeedWaiterCalls,
  INITIAL_MENU,
  INITIAL_TABLES,
} from '../data/seedData';

export const STORAGE_KEYS = {
  menu: 'zaiqa_darbar_menu_v1',
  tables: 'zaiqa_darbar_tables_v1',
  orders: 'zaiqa_darbar_orders_v1',
  waiterCalls: 'zaiqa_darbar_waiter_calls_v1',
  cooldowns: 'zaiqa_darbar_waiter_cooldowns_v1',
  adminAuth: 'zaiqa_darbar_admin_auth_v1',
};

export const WAITER_COOLDOWN_SECONDS = 45;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function loadMenu(): MenuItem[] {
  const existing = window.localStorage.getItem(STORAGE_KEYS.menu);
  if (!existing) {
    writeJson(STORAGE_KEYS.menu, INITIAL_MENU);
    return INITIAL_MENU;
  }
  return readJson<MenuItem[]>(STORAGE_KEYS.menu, INITIAL_MENU);
}

export function saveMenu(menu: MenuItem[]): void {
  writeJson(STORAGE_KEYS.menu, menu);
}

export function loadTables(): TableInfo[] {
  const existing = window.localStorage.getItem(STORAGE_KEYS.tables);
  if (!existing) {
    writeJson(STORAGE_KEYS.tables, INITIAL_TABLES);
    return INITIAL_TABLES;
  }
  return readJson<TableInfo[]>(STORAGE_KEYS.tables, INITIAL_TABLES);
}

export function saveTables(tables: TableInfo[]): void {
  writeJson(STORAGE_KEYS.tables, tables);
}

export function loadOrders(): TableOrder[] {
  const existing = window.localStorage.getItem(STORAGE_KEYS.orders);
  if (!existing) {
    const seeded = createSeedOrders();
    writeJson(STORAGE_KEYS.orders, seeded);
    return seeded;
  }
  return readJson<TableOrder[]>(STORAGE_KEYS.orders, []);
}

export function saveOrders(orders: TableOrder[]): void {
  writeJson(STORAGE_KEYS.orders, orders);
}

export function loadWaiterCalls(): WaiterCall[] {
  const existing = window.localStorage.getItem(STORAGE_KEYS.waiterCalls);
  if (!existing) {
    const seeded = createSeedWaiterCalls();
    writeJson(STORAGE_KEYS.waiterCalls, seeded);
    return seeded;
  }
  return readJson<WaiterCall[]>(STORAGE_KEYS.waiterCalls, []);
}

export function saveWaiterCalls(calls: WaiterCall[]): void {
  writeJson(STORAGE_KEYS.waiterCalls, calls);
}

export function getWaiterCooldownExpiry(tableCode: string): number {
  const map = readJson<Record<string, number>>(STORAGE_KEYS.cooldowns, {});
  return map[tableCode] ?? 0;
}

export function setWaiterCooldownExpiry(tableCode: string, expiresAtMs: number): void {
  const map = readJson<Record<string, number>>(STORAGE_KEYS.cooldowns, {});
  map[tableCode] = expiresAtMs;
  writeJson(STORAGE_KEYS.cooldowns, map);
}

export function resetAllDemoData(): {
  menu: MenuItem[];
  tables: TableInfo[];
  orders: TableOrder[];
  waiterCalls: WaiterCall[];
} {
  const seededOrders = createSeedOrders();
  const seededCalls = createSeedWaiterCalls();
  writeJson(STORAGE_KEYS.menu, INITIAL_MENU);
  writeJson(STORAGE_KEYS.tables, INITIAL_TABLES);
  writeJson(STORAGE_KEYS.orders, seededOrders);
  writeJson(STORAGE_KEYS.waiterCalls, seededCalls);
  writeJson(STORAGE_KEYS.cooldowns, {});
  return {
    menu: INITIAL_MENU,
    tables: INITIAL_TABLES,
    orders: seededOrders,
    waiterCalls: seededCalls,
  };
}

export function loadAdminAuth(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.adminAuth) === 'true';
  } catch {
    return false;
  }
}

export function saveAdminAuth(isAuthed: boolean): void {
  try {
    if (isAuthed) {
      window.sessionStorage.setItem(STORAGE_KEYS.adminAuth, 'true');
    } else {
      window.sessionStorage.removeItem(STORAGE_KEYS.adminAuth);
    }
  } catch {
    // Ignore storage issues
  }
}

export function normalizeTableCode(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^table[\s-]*/i, '');
  if (!cleaned) return null;
  if (/^\d+$/.test(cleaned)) {
    const num = parseInt(cleaned, 10);
    if (num <= 0) return null;
    return num < 10 ? `0${num}` : `${num}`;
  }
  return cleaned.toUpperCase();
}

export function readTableFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const direct = params.get('table');
  if (direct) return normalizeTableCode(direct);

  // Also check if someone linked with #/?table=01
  const hash = window.location.hash;
  const queryIndex = hash.indexOf('?');
  if (queryIndex >= 0) {
    const hashParams = new URLSearchParams(hash.slice(queryIndex + 1));
    const fromHash = hashParams.get('table');
    if (fromHash) return normalizeTableCode(fromHash);
  }
  return null;
}

export function isAdminRoute(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.toLowerCase();
  return path.endsWith('/admin') || hash.startsWith('#/admin') || hash === '#admin';
}

export function buildTableUrl(tableCode: string): string {
  const url = new URL(window.location.href);
  let pathname = url.pathname.replace(/\/admin\/?$/, '/');
  if (!pathname) pathname = '/';
  return `${url.origin}${pathname}?table=${encodeURIComponent(tableCode)}`;
}

export function buildQrCodeImageUrl(tableUrl: string, size = 280): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(tableUrl)}`;
}

export function formatRs(amount: number): string {
  return `Rs ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const secs = Math.max(0, Math.floor(diffMs / 1000));
  if (secs < 45) return 'Just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(isoString).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatClockTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString('en-PK', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function nextOrderId(existingOrders: TableOrder[]): string {
  let maxNum = 1041;
  for (const order of existingOrders) {
    const match = order.id.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `ZD-${maxNum + 1}`;
}

export function nextWaiterCallId(existingCalls: WaiterCall[]): string {
  let maxNum = 301;
  for (const call of existingCalls) {
    const match = call.id.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `WC-${maxNum + 1}`;
}
