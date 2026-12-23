import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CartItem,
  MenuItem,
  OrderStatus,
  TableInfo,
  TableOrder,
  ToastMessage,
  WaiterCall,
  WaiterCallStatus,
  WaiterReason,
} from './types';
import {
  getWaiterCooldownExpiry,
  isAdminRoute,
  loadAdminAuth,
  loadMenu,
  loadOrders,
  loadTables,
  loadWaiterCalls,
  nextOrderId,
  nextWaiterCallId,
  readTableFromUrl,
  resetAllDemoData,
  saveAdminAuth,
  saveMenu,
  saveOrders,
  saveTables,
  saveWaiterCalls,
  setWaiterCooldownExpiry,
  STORAGE_KEYS,
  WAITER_COOLDOWN_SECONDS,
} from './utils/storage';
import { DemoBadge } from './components/DemoBadge';
import { TablePickerView } from './components/TablePickerView';
import { CustomerMenuView } from './components/CustomerMenuView';
import { AdminDashboard } from './components/AdminDashboard';
import { ToastStack } from './components/Toast';

export default function App() {
  const [menu, setMenu] = useState<MenuItem[]>(() => loadMenu());
  const [tables, setTables] = useState<TableInfo[]>(() => loadTables());
  const [orders, setOrders] = useState<TableOrder[]>(() => loadOrders());
  const [waiterCalls, setWaiterCalls] = useState<WaiterCall[]>(() => loadWaiterCalls());
  const [isAdmin, setIsAdmin] = useState<boolean>(() => isAdminRoute());
  const [isAdminAuthed, setIsAdminAuthed] = useState<boolean>(() => loadAdminAuth());
  const [tableCode, setTableCode] = useState<string | null>(() => readTableFromUrl());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);

  const pushToast = useCallback(
    (
      title: string,
      description?: string,
      variant: ToastMessage['variant'] = 'success'
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync URL navigation (back/forward, hash changes)
  useEffect(() => {
    const syncFromUrl = () => {
      setIsAdmin(isAdminRoute());
      setTableCode(readTableFromUrl());
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  // Cross-tab localStorage live sync (useful when customer & admin are open in two tabs!)
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.menu) setMenu(loadMenu());
      if (e.key === STORAGE_KEYS.tables) setTables(loadTables());
      if (e.key === STORAGE_KEYS.orders) setOrders(loadOrders());
      if (e.key === STORAGE_KEYS.waiterCalls) setWaiterCalls(loadWaiterCalls());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Tick duplicate-call cooldown timer for active table
  useEffect(() => {
    if (!tableCode) {
      setCooldownRemaining(0);
      return;
    }
    const updateTick = () => {
      const expiresAt = getWaiterCooldownExpiry(tableCode);
      const secs = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setCooldownRemaining(secs);
    };
    updateTick();
    const interval = window.setInterval(updateTick, 1000);
    return () => window.clearInterval(interval);
  }, [tableCode]);

  const navigateToTable = useCallback((code: string) => {
    const url = new URL(window.location.href);
    url.pathname = url.pathname.replace(/\/admin\/?$/, '/') || '/';
    url.searchParams.set('table', code);
    url.hash = '';
    window.history.pushState({}, '', `${url.pathname}?${url.searchParams.toString()}`);
    setIsAdmin(false);
    setTableCode(code);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToTablePicker = useCallback(() => {
    const url = new URL(window.location.href);
    url.pathname = url.pathname.replace(/\/admin\/?$/, '/') || '/';
    url.searchParams.delete('table');
    url.hash = '';
    window.history.pushState({}, '', url.pathname);
    setIsAdmin(false);
    setTableCode(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToAdmin = useCallback(() => {
    const url = new URL(window.location.href);
    url.hash = '#/admin';
    window.history.pushState({}, '', `${url.pathname}${url.search}#/admin`);
    setIsAdmin(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleAdminRoute = useCallback(() => {
    if (isAdmin) {
      if (tableCode) {
        navigateToTable(tableCode);
      } else {
        navigateToTablePicker();
      }
    } else {
      navigateToAdmin();
    }
  }, [isAdmin, tableCode, navigateToAdmin, navigateToTable, navigateToTablePicker]);

  const activeTableInfo = useMemo(
    () => (tableCode ? tables.find((t) => t.code === tableCode) : undefined),
    [tableCode, tables]
  );

  const activeTableOrders = useMemo(
    () =>
      tableCode ? orders.filter((o) => o.tableCode === tableCode) : [],
    [orders, tableCode]
  );

  // Customer actions
  const handleCallWaiter = useCallback(
    (reason: WaiterReason) => {
      if (!tableCode) return;
      const now = Date.now();
      const expiresAt = getWaiterCooldownExpiry(tableCode);
      if (expiresAt > now) {
        const secs = Math.ceil((expiresAt - now) / 1000);
        pushToast(
          `Waiter already notified`,
          `Please wait ${secs} seconds before sending another alert for Table ${tableCode}.`,
          'warning'
        );
        return;
      }

      const tableLabel = activeTableInfo?.label ?? `Table ${tableCode}`;
      const nowIso = new Date().toISOString();
      const newCall: WaiterCall = {
        id: nextWaiterCallId(waiterCalls),
        tableCode,
        tableLabel,
        message: `Waiter Required — ${tableLabel}`,
        reason,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const updated = [newCall, ...waiterCalls];
      setWaiterCalls(updated);
      saveWaiterCalls(updated);

      const nextExpiry = now + WAITER_COOLDOWN_SECONDS * 1000;
      setWaiterCooldownExpiry(tableCode, nextExpiry);
      setCooldownRemaining(WAITER_COOLDOWN_SECONDS);

      pushToast(
        `Waiter Required — ${tableLabel}`,
        `Alert sent (${reason}). A server is on the way.`,
        'success'
      );
    },
    [tableCode, activeTableInfo, waiterCalls, pushToast]
  );

  const handlePlaceOrder = useCallback(
    (items: CartItem[], orderNote: string): TableOrder => {
      const code = tableCode ?? '01';
      const tableLabel = activeTableInfo?.label ?? `Table ${code}`;
      const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const nowIso = new Date().toISOString();
      const newOrder: TableOrder = {
        id: nextOrderId(orders),
        tableCode: code,
        tableLabel,
        items,
        orderNote: orderNote.trim(),
        subtotal,
        total: subtotal,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const updated = [newOrder, ...orders];
      setOrders(updated);
      saveOrders(updated);
      pushToast(
        `Order ${newOrder.id} received`,
        `Sent to kitchen for ${tableLabel}.`,
        'success'
      );
      return newOrder;
    },
    [tableCode, activeTableInfo, orders, pushToast]
  );

  // Admin actions
  const handleAdminLogin = useCallback(() => {
    setIsAdminAuthed(true);
    saveAdminAuth(true);
    pushToast('Signed in to Admin', 'Live orders and waiter calls are ready.', 'success');
  }, [pushToast]);

  const handleAdminLogout = useCallback(() => {
    setIsAdminAuthed(false);
    saveAdminAuth(false);
    pushToast('Signed out', undefined, 'info');
  }, [pushToast]);

  const handleUpdateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const updated = orders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
      );
      setOrders(updated);
      saveOrders(updated);
      pushToast(`Order ${orderId} updated`, `Status set to ${status}.`, 'success');
    },
    [orders, pushToast]
  );

  const handleUpdateWaiterCallStatus = useCallback(
    (callId: string, status: WaiterCallStatus) => {
      const updated = waiterCalls.map((c) =>
        c.id === callId ? { ...c, status, updatedAt: new Date().toISOString() } : c
      );
      setWaiterCalls(updated);
      saveWaiterCalls(updated);
      pushToast(
        status === 'acknowledged' ? 'Waiter call acknowledged' : 'Waiter call handled',
        `Updated alert ${callId}.`,
        'info'
      );
    },
    [waiterCalls, pushToast]
  );

  const handleClearHandledWaiterCalls = useCallback(() => {
    const updated = waiterCalls.filter((c) => c.status !== 'handled');
    setWaiterCalls(updated);
    saveWaiterCalls(updated);
    pushToast('Cleared handled alerts', undefined, 'info');
  }, [waiterCalls, pushToast]);

  const handleSaveMenuItem = useCallback(
    (item: MenuItem, isNew: boolean) => {
      const updated = isNew
        ? [item, ...menu]
        : menu.map((m) => (m.id === item.id ? item : m));
      setMenu(updated);
      saveMenu(updated);
      pushToast(
        isNew ? 'Dish added to menu' : 'Dish updated',
        item.name,
        'success'
      );
    },
    [menu, pushToast]
  );

  const handleDeleteMenuItem = useCallback(
    (id: string) => {
      const target = menu.find((m) => m.id === id);
      const updated = menu.filter((m) => m.id !== id);
      setMenu(updated);
      saveMenu(updated);
      pushToast('Dish removed', target?.name, 'info');
    },
    [menu, pushToast]
  );

  const handleToggleMenuAvailability = useCallback(
    (id: string) => {
      const updated = menu.map((m) =>
        m.id === id ? { ...m, available: !m.available } : m
      );
      setMenu(updated);
      saveMenu(updated);
      const target = updated.find((m) => m.id === id);
      if (target) {
        pushToast(
          target.available ? 'Dish marked Available' : 'Dish marked Sold Out',
          target.name,
          'info'
        );
      }
    },
    [menu, pushToast]
  );

  const handleAddTable = useCallback(
    (table: TableInfo) => {
      const updated = [...tables, table].sort((a, b) => a.code.localeCompare(b.code));
      setTables(updated);
      saveTables(updated);
      pushToast(`${table.label} added`, `${table.zone} · ${table.seats} seats`, 'success');
    },
    [tables, pushToast]
  );

  const handleRemoveTable = useCallback(
    (code: string) => {
      if (tables.length <= 1) return;
      const updated = tables.filter((t) => t.code !== code);
      setTables(updated);
      saveTables(updated);
      if (tableCode === code) setTableCode(null);
      pushToast(`Table ${code} removed`, undefined, 'info');
    },
    [tables, tableCode, pushToast]
  );

  const handleResetDemo = useCallback(() => {
    const fresh = resetAllDemoData();
    setMenu(fresh.menu);
    setTables(fresh.tables);
    setOrders(fresh.orders);
    setWaiterCalls(fresh.waiterCalls);
    setCooldownRemaining(0);
    pushToast('Demo data restored', 'Sample orders, waiter calls, and menu reset.', 'success');
  }, [pushToast]);

  return (
    <>
      <DemoBadge isAdmin={isAdmin} onToggleAdmin={toggleAdminRoute} />

      {isAdmin ? (
        <AdminDashboard
          isAuthenticated={isAdminAuthed}
          onLogin={handleAdminLogin}
          onLogout={handleAdminLogout}
          onExitToCustomer={(code) => {
            if (code) {
              navigateToTable(code);
            } else if (tableCode) {
              navigateToTable(tableCode);
            } else {
              navigateToTablePicker();
            }
          }}
          menu={menu}
          tables={tables}
          orders={orders}
          waiterCalls={waiterCalls}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onUpdateWaiterCallStatus={handleUpdateWaiterCallStatus}
          onClearHandledWaiterCalls={handleClearHandledWaiterCalls}
          onSaveMenuItem={handleSaveMenuItem}
          onDeleteMenuItem={handleDeleteMenuItem}
          onToggleMenuAvailability={handleToggleMenuAvailability}
          onAddTable={handleAddTable}
          onRemoveTable={handleRemoveTable}
          onResetDemo={handleResetDemo}
          onNotify={pushToast}
        />
      ) : tableCode ? (
        <CustomerMenuView
          tableCode={tableCode}
          tableInfo={activeTableInfo}
          menu={menu}
          tableOrders={activeTableOrders}
          cooldownRemaining={cooldownRemaining}
          onCallWaiter={handleCallWaiter}
          onPlaceOrder={handlePlaceOrder}
          onClearTableParam={navigateToTablePicker}
          onOpenAdmin={navigateToAdmin}
        />
      ) : (
        <TablePickerView
          tables={tables}
          onSelectTable={navigateToTable}
          onOpenAdmin={navigateToAdmin}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
