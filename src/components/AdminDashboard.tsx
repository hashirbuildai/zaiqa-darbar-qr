import { useState, useMemo, FormEvent } from 'react';
import {
  ClipboardList,
  BellRing,
  UtensilsCrossed,
  LayoutGrid,
  QrCode,
  LogOut,
  RotateCcw,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Lock,
  ArrowLeft,
  ExternalLink,
  Search,
} from 'lucide-react';
import {
  MenuCategory,
  MenuItem,
  OrderStatus,
  SpiceLevel,
  TableInfo,
  TableOrder,
  WaiterCall,
  WaiterCallStatus,
} from '../types';
import { LOCAL_IMAGES, MENU_CATEGORIES, RESTAURANT_INFO } from '../data/seedData';
import {
  formatClockTime,
  formatRelativeTime,
  formatRs,
  normalizeTableCode,
} from '../utils/storage';
import { DishImage } from './DishImage';
import { QrCodesView } from './QrCodesView';

type AdminTab = 'orders' | 'waiter' | 'menu' | 'tables' | 'qr';

interface AdminDashboardProps {
  isAuthenticated: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onExitToCustomer: (tableCode?: string) => void;
  menu: MenuItem[];
  tables: TableInfo[];
  orders: TableOrder[];
  waiterCalls: WaiterCall[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onUpdateWaiterCallStatus: (callId: string, status: WaiterCallStatus) => void;
  onClearHandledWaiterCalls: () => void;
  onSaveMenuItem: (item: MenuItem, isNew: boolean) => void;
  onDeleteMenuItem: (id: string) => void;
  onToggleMenuAvailability: (id: string) => void;
  onAddTable: (table: TableInfo) => void;
  onRemoveTable: (code: string) => void;
  onResetDemo: () => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
}

const ORDER_STATUS_CONFIG: Record<OrderStatus, { label: string; colorClass: string }> = {
  pending: { label: 'Pending', colorClass: 'text-[#E6A832]' },
  accepted: { label: 'Accepted', colorClass: 'text-sky-300' },
  preparing: { label: 'Preparing', colorClass: 'text-amber-300' },
  ready: { label: 'Ready', colorClass: 'text-emerald-300' },
  served: { label: 'Served', colorClass: 'text-emerald-400' },
  completed: { label: 'Completed', colorClass: 'text-[#A89F91]' },
  cancelled: { label: 'Cancelled', colorClass: 'text-rose-400' },
};

const NEXT_ORDER_ACTION: Partial<
  Record<OrderStatus, { next: OrderStatus; label: string }>
> = {
  pending: { next: 'accepted', label: 'Accept Order' },
  accepted: { next: 'preparing', label: 'Start Preparing' },
  preparing: { next: 'ready', label: 'Mark Ready' },
  ready: { next: 'served', label: 'Mark Served' },
  served: { next: 'completed', label: 'Complete' },
};

const WAITER_STATUS_CONFIG: Record<WaiterCallStatus, { label: string; colorClass: string }> = {
  pending: { label: 'Pending', colorClass: 'text-amber-300' },
  acknowledged: { label: 'Acknowledged', colorClass: 'text-sky-300' },
  handled: { label: 'Handled', colorClass: 'text-emerald-400' },
};

const DEFAULT_FALLBACK_FOR_CATEGORY: Record<MenuCategory, string> = {
  'Signature BBQ': LOCAL_IMAGES.bbq,
  'Karahi & Handi': LOCAL_IMAGES.karahi,
  'Biryani & Rice': LOCAL_IMAGES.biryani,
  'Tandoor & Sides': LOCAL_IMAGES.naan,
  'Desserts & Drinks': LOCAL_IMAGES.dessertChai,
};

export function AdminDashboard({
  isAuthenticated,
  onLogin,
  onLogout,
  onExitToCustomer,
  menu,
  tables,
  orders,
  waiterCalls,
  onUpdateOrderStatus,
  onUpdateWaiterCallStatus,
  onClearHandledWaiterCalls,
  onSaveMenuItem,
  onDeleteMenuItem,
  onToggleMenuAvailability,
  onAddTable,
  onRemoveTable,
  onResetDemo,
  onNotify,
}: AdminDashboardProps) {
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');

  // Orders filters
  const [selectedTableFilter, setSelectedTableFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [groupByTable, setGroupByTable] = useState<boolean>(true);

  // Menu search & CRUD modal
  const [menuSearch, setMenuSearch] = useState('');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isAddingItem, setIsAddingItem] = useState(false);

  // Add Table form
  const [newTableCode, setNewTableCode] = useState('');
  const [newTableSeats, setNewTableSeats] = useState(4);
  const [newTableZone, setNewTableZone] = useState('Main Hall');

  // Confirm reset inline state
  const [confirmingReset, setConfirmingReset] = useState(false);

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const activeWaiterCount = waiterCalls.filter((c) => c.status === 'pending').length;
  const availableMenuCount = menu.filter((m) => m.available).length;

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const tableOk = selectedTableFilter === 'ALL' || o.tableCode === selectedTableFilter;
      const statusOk = selectedStatusFilter === 'ALL' || o.status === selectedStatusFilter;
      return tableOk && statusOk;
    });
  }, [orders, selectedTableFilter, selectedStatusFilter]);

  const groupedOrders = useMemo(() => {
    const map = new Map<string, TableOrder[]>();
    for (const order of filteredOrders) {
      const existing = map.get(order.tableCode) ?? [];
      existing.push(order);
      map.set(order.tableCode, existing);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredOrders]);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return menu;
    return menu.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
    );
  }, [menu, menuSearch]);

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim() === 'admin123') {
      setAuthError('');
      setPasswordInput('');
      onLogin();
    } else {
      setAuthError('Incorrect password. Hint: admin123');
    }
  };

  const openNewDishForm = () => {
    setIsAddingItem(true);
    setEditingItem({
      id: `dish-${Date.now()}`,
      name: '',
      description: '',
      category: 'Signature BBQ',
      price: 1200,
      imageUrl: LOCAL_IMAGES.bbq,
      fallbackImage: LOCAL_IMAGES.bbq,
      available: true,
      spiceLevel: 'Medium',
      servingNote: '',
    });
  };

  const handleDishFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    if (!editingItem.name.trim()) {
      onNotify('Dish name required', 'Please enter a title before saving.', 'warning');
      return;
    }
    const cleanItem: MenuItem = {
      ...editingItem,
      name: editingItem.name.trim(),
      description: editingItem.description.trim() || 'Freshly prepared to order at Zaiqa Darbar.',
      price: Math.max(50, Number(editingItem.price) || 0),
      fallbackImage: DEFAULT_FALLBACK_FOR_CATEGORY[editingItem.category],
      imageUrl:
        editingItem.imageUrl.trim() || DEFAULT_FALLBACK_FOR_CATEGORY[editingItem.category],
    };
    onSaveMenuItem(cleanItem, isAddingItem);
    setEditingItem(null);
    setIsAddingItem(false);
  };

  const handleAddTableSubmit = (e: FormEvent) => {
    e.preventDefault();
    let candidate = normalizeTableCode(newTableCode);
    if (!candidate) {
      const nums = tables
        .map((t) => parseInt(t.code, 10))
        .filter((n) => !Number.isNaN(n));
      const nextNum = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
      candidate = nextNum < 10 ? `0${nextNum}` : `${nextNum}`;
    }
    if (tables.some((t) => t.code === candidate)) {
      onNotify(`Table ${candidate} already exists`, 'Choose a different table number.', 'warning');
      return;
    }
    onAddTable({
      code: candidate,
      label: `Table ${candidate}`,
      seats: Math.max(1, Math.min(20, Number(newTableSeats) || 4)),
      zone: newTableZone.trim() || 'Main Hall',
    });
    setNewTableCode('');
    setNewTableSeats(4);
  };

  // Password Gate
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pt-7 bg-[#121110] text-[#F5EFE6] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#1A1714] border border-white/[0.1] p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <span className="font-display text-xl font-semibold text-[#F5EFE6]">
              {RESTAURANT_INFO.shortName}
            </span>
            <button
              type="button"
              onClick={() => onExitToCustomer()}
              className="text-xs text-[#A89F91] hover:text-[#E6A832] inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Customer View</span>
            </button>
          </div>

          <div className="w-11 h-11 rounded-xl bg-[#E6A832]/15 text-[#E6A832] flex items-center justify-center mb-4">
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="font-display text-2xl font-semibold">Staff Admin Sign In</h1>
          <p className="text-sm text-[#A89F91] mt-1.5 leading-relaxed">
            Manage live table orders, waiter calls, menu availability, tables, and printable QR
            codes.
          </p>

          <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#A89F91] mb-1.5">
                Admin Password
              </label>
              <input
                id="admin-password"
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password"
                autoFocus
                className="w-full min-h-[46px] rounded-xl bg-[#121110] border border-white/[0.12] focus:border-[#E6A832] px-4 text-sm text-[#F5EFE6] placeholder:text-[#A89F91]/60 focus:outline-none"
              />
              <p className="mt-2 text-xs text-[#E6A832]">
                Demo password hint: <span className="font-mono font-semibold">admin123</span>
              </p>
              {authError && <p className="mt-1.5 text-xs text-rose-400">{authError}</p>}
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] text-[#121110] font-semibold text-sm transition-colors cursor-pointer"
            >
              Sign In to Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof ClipboardList; badge?: number }[] = [
    { id: 'orders', label: 'Live Orders', icon: ClipboardList, badge: pendingOrdersCount },
    { id: 'waiter', label: 'Waiter Calls', icon: BellRing, badge: activeWaiterCount },
    { id: 'menu', label: 'Menu Items', icon: UtensilsCrossed },
    { id: 'tables', label: 'Tables', icon: LayoutGrid },
    { id: 'qr', label: 'QR Codes', icon: QrCode },
  ];

  return (
    <div className="min-h-screen pt-7 bg-[#121110] text-[#F5EFE6] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:top-7 lg:bottom-0 lg:left-0 bg-[#171513] border-r border-white/[0.08] p-5">
        <div className="pb-5 border-b border-white/[0.08]">
          <p className="font-display text-xl font-semibold text-[#F5EFE6]">
            {RESTAURANT_INFO.shortName}
          </p>
          <p className="text-xs text-[#A89F91] mt-0.5">Operations Console · Lahore</p>
        </div>

        <nav className="mt-5 space-y-1 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E6A832] text-[#121110]'
                    : 'text-[#A89F91] hover:text-[#F5EFE6] hover:bg-white/[0.05]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      active ? 'text-[#121110]' : 'text-[#E6A832]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/[0.08] space-y-2">
          <button
            type="button"
            onClick={() => onExitToCustomer()}
            className="w-full min-h-[40px] px-3.5 rounded-lg text-xs font-medium text-[#A89F91] hover:text-[#F5EFE6] hover:bg-white/[0.05] inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Open Customer Menu</span>
          </button>

          {confirmingReset ? (
            <div className="rounded-lg bg-[#24201C] p-2.5 space-y-2">
              <p className="text-[11px] text-[#F5EFE6]">Restore default demo orders &amp; menu?</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    setConfirmingReset(false);
                  }}
                  className="flex-1 py-1.5 rounded-md bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="flex-1 py-1.5 rounded-md bg-[#121110] text-[#A89F91] text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="w-full min-h-[40px] px-3.5 rounded-lg text-xs font-medium text-[#A89F91] hover:text-[#F5EFE6] hover:bg-white/[0.05] inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Demo Data</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[40px] px-3.5 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/10 inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 min-w-0">
        {/* Mobile Top Navigation & Tabs */}
        <header className="no-print sticky top-7 z-30 bg-[#121110]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 lg:px-8">
          <div className="h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-display text-lg font-semibold text-[#F5EFE6] lg:hidden whitespace-nowrap">
                {RESTAURANT_INFO.shortName}
              </span>
              <span className="text-xs sm:text-sm text-[#A89F91] truncate">
                Admin / <span className="text-[#F5EFE6] font-medium">{navItems.find((n) => n.id === activeTab)?.label}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onExitToCustomer()}
                className="lg:hidden text-xs font-medium text-[#A89F91] hover:text-[#F5EFE6] px-2.5 py-1.5 rounded-lg hover:bg-white/[0.05] cursor-pointer"
              >
                Menu
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="lg:hidden text-xs font-medium text-rose-300 px-2.5 py-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer"
              >
                Exit
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('qr')}
                className="hidden sm:inline-flex min-h-[38px] px-3.5 rounded-lg bg-[#24201C] hover:bg-[#2C2722] border border-white/[0.08] text-xs font-medium text-[#E6A832] items-center gap-1.5 transition-colors cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Print QR Codes</span>
              </button>
            </div>
          </div>

          <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#E6A832] text-[#121110]'
                      : 'bg-[#1A1714] text-[#A89F91]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono font-semibold tabular-nums">({item.badge})</span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-6xl">
          {/* Top KPI Row (hidden on QR print) */}
          {activeTab !== 'qr' && (
            <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
              <div className="rounded-xl bg-[#1A1714] border border-white/[0.08] p-4">
                <p className="text-xs text-[#A89F91]">Pending Orders</p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#E6A832] tabular-nums mt-1">
                  {pendingOrdersCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#1A1714] border border-white/[0.08] p-4">
                <p className="text-xs text-[#A89F91]">Active Waiter Calls</p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-amber-300 tabular-nums mt-1">
                  {activeWaiterCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#1A1714] border border-white/[0.08] p-4">
                <p className="text-xs text-[#A89F91]">Active Tables</p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#F5EFE6] tabular-nums mt-1">
                  {tables.length}
                </p>
              </div>
              <div className="rounded-xl bg-[#1A1714] border border-white/[0.08] p-4">
                <p className="text-xs text-[#A89F91]">Dishes Available</p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#F5EFE6] tabular-nums mt-1">
                  {availableMenuCount}/{menu.length}
                </p>
              </div>
            </div>
          )}

          {/* LIVE ORDERS TAB */}
          {activeTab === 'orders' && (
            <section>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-2xl font-semibold">Live Table Orders</h2>
                  <p className="text-sm text-[#A89F91] mt-1">
                    Track incoming orders grouped by exact table number and update kitchen progress.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedTableFilter}
                    onChange={(e) => setSelectedTableFilter(e.target.value)}
                    aria-label="Filter by table"
                    className="min-h-[40px] rounded-lg bg-[#1A1714] border border-white/[0.1] px-3 text-xs font-medium text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                  >
                    <option value="ALL">All Tables</option>
                    {tables.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedStatusFilter}
                    onChange={(e) =>
                      setSelectedStatusFilter(e.target.value as 'ALL' | OrderStatus)
                    }
                    aria-label="Filter by order status"
                    className="min-h-[40px] rounded-lg bg-[#1A1714] border border-white/[0.1] px-3 text-xs font-medium text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="accepted">Accepted</option>
                    <option value="preparing">Preparing</option>
                    <option value="ready">Ready</option>
                    <option value="served">Served</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  <div className="inline-flex rounded-lg bg-[#1A1714] border border-white/[0.08] p-0.5">
                    <button
                      type="button"
                      onClick={() => setGroupByTable(true)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        groupByTable ? 'bg-[#E6A832] text-[#121110]' : 'text-[#A89F91]'
                      }`}
                    >
                      By Table
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroupByTable(false)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        !groupByTable ? 'bg-[#E6A832] text-[#121110]' : 'text-[#A89F91]'
                      }`}
                    >
                      Timeline
                    </button>
                  </div>
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="rounded-2xl bg-[#1A1714] border border-white/[0.08] py-14 text-center">
                  <ClipboardList className="h-8 w-8 text-[#A89F91]/50 mx-auto mb-2.5" />
                  <p className="text-base font-medium text-[#F5EFE6]">No matching orders</p>
                  <p className="text-sm text-[#A89F91] mt-1">
                    Try switching the table or status filter, or place a test order from a table menu.
                  </p>
                </div>
              ) : groupByTable ? (
                <div className="space-y-6">
                  {groupedOrders.map(([tableCode, tableOrderList]) => (
                    <div key={tableCode}>
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/[0.08]">
                        <h3 className="font-display text-xl font-semibold text-[#E6A832] tabular-nums">
                          Table {tableCode}
                        </h3>
                        <span className="text-xs text-[#A89F91] tabular-nums">
                          {tableOrderList.length} {tableOrderList.length === 1 ? 'order' : 'orders'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {tableOrderList.map((order) => (
                          <OrderCard
                            key={order.id}
                            order={order}
                            onUpdateStatus={onUpdateOrderStatus}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {filteredOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      onUpdateStatus={onUpdateOrderStatus}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* WAITER CALLS TAB */}
          {activeTab === 'waiter' && (
            <section>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-2xl font-semibold">Waiter Calls</h2>
                  <p className="text-sm text-[#A89F91] mt-1">
                    Live assistance alerts triggered from the Call Waiter button on guest tables.
                  </p>
                </div>
                {waiterCalls.some((c) => c.status === 'handled') && (
                  <button
                    type="button"
                    onClick={onClearHandledWaiterCalls}
                    className="min-h-[38px] px-4 rounded-lg bg-[#24201C] hover:bg-[#2C2722] text-xs font-medium text-[#A89F91] hover:text-[#F5EFE6] cursor-pointer whitespace-nowrap"
                  >
                    Clear Handled Alerts
                  </button>
                )}
              </div>

              {waiterCalls.length === 0 ? (
                <div className="rounded-2xl bg-[#1A1714] border border-white/[0.08] py-14 text-center">
                  <BellRing className="h-8 w-8 text-[#A89F91]/50 mx-auto mb-2.5" />
                  <p className="text-base font-medium text-[#F5EFE6]">All quiet on the floor</p>
                  <p className="text-sm text-[#A89F91] mt-1">
                    New waiter call alerts from customers will appear here immediately.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {waiterCalls.map((call) => {
                    const meta = WAITER_STATUS_CONFIG[call.status];
                    return (
                      <div
                        key={call.id}
                        className={`rounded-2xl bg-[#1A1714] border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          call.status === 'pending'
                            ? 'border-[#E6A832]/50'
                            : 'border-white/[0.08]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            <span className={`font-semibold ${meta.colorClass}`}>
                              {meta.label}
                            </span>
                            <span className="text-[#A89F91]">·</span>
                            <span className="font-mono text-[#A89F91] tabular-nums">{call.id}</span>
                            <span className="text-[#A89F91]">·</span>
                            <span className="text-[#A89F91] tabular-nums">
                              {formatClockTime(call.createdAt)} ({formatRelativeTime(call.createdAt)})
                            </span>
                          </div>
                          <h3 className="font-display text-xl font-semibold text-[#F5EFE6] mt-1">
                            {call.message}
                          </h3>
                          <p className="text-sm text-[#A89F91] mt-0.5">
                            Request: <span className="text-[#F5EFE6]">{call.reason}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {call.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => onUpdateWaiterCallStatus(call.id, 'acknowledged')}
                              className="min-h-[40px] px-4 rounded-lg bg-[#24201C] hover:bg-[#2C2722] border border-white/[0.1] text-xs font-semibold text-[#F5EFE6] cursor-pointer whitespace-nowrap"
                            >
                              Acknowledge
                            </button>
                          )}
                          {call.status !== 'handled' && (
                            <button
                              type="button"
                              onClick={() => onUpdateWaiterCallStatus(call.id, 'handled')}
                              className="min-h-[40px] px-4 rounded-lg bg-[#E6A832] hover:bg-[#F2BE54] text-xs font-semibold text-[#121110] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Mark Handled</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* MENU CRUD TAB */}
          {activeTab === 'menu' && (
            <section>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-2xl font-semibold">Menu Management</h2>
                  <p className="text-sm text-[#A89F91] mt-1">
                    Add, edit, remove, or toggle live availability for customer menus.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewDishForm}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] text-[#121110] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add New Dish</span>
                </button>
              </div>

              <div className="relative mb-4">
                <Search className="h-4 w-4 text-[#A89F91] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search menu items..."
                  className="w-full min-h-[42px] rounded-xl bg-[#1A1714] border border-white/[0.08] focus:border-[#E6A832]/60 pl-10 pr-4 text-sm text-[#F5EFE6] placeholder:text-[#A89F91]/60 focus:outline-none"
                />
              </div>

              <div className="rounded-2xl bg-[#1A1714] border border-white/[0.08] overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A89F91]">
                      <th className="py-3 px-4">Dish</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Price</th>
                      <th className="py-3 px-4 text-center">Availability</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-sm">
                    {filteredMenu.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <DishImage
                              src={item.imageUrl}
                              fallbackSrc={item.fallbackImage}
                              alt={item.name}
                              className="w-12 h-10 rounded-lg shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#F5EFE6] truncate max-w-[240px]">
                                {item.name}
                              </p>
                              <p className="text-xs text-[#A89F91] truncate max-w-[260px]">
                                {item.spiceLevel !== 'None' ? `${item.spiceLevel} spice` : 'Mild / Classic'}
                                {item.servingNote ? ` · ${item.servingNote}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#A89F91] whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#F5EFE6] tabular-nums whitespace-nowrap">
                          {formatRs(item.price)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleMenuAvailability(item.id)}
                            className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              item.available
                                ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                                : 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                            }`}
                          >
                            {item.available ? 'Available' : 'Sold Out'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingItem(false);
                                setEditingItem({ ...item });
                              }}
                              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-[#24201C] hover:bg-[#2C2722] text-[#F5EFE6] cursor-pointer"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMenuItem(item.id)}
                              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-[#24201C] hover:bg-rose-500/20 text-[#A89F91] hover:text-rose-300 cursor-pointer"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TABLES MANAGEMENT TAB */}
          {activeTab === 'tables' && (
            <section>
              <div className="mb-5">
                <h2 className="font-display text-2xl font-semibold">Table Management</h2>
                <p className="text-sm text-[#A89F91] mt-1">
                  Add or remove dining tables. Printable QR codes and the demo picker update automatically.
                </p>
              </div>

              <form
                onSubmit={handleAddTableSubmit}
                className="rounded-2xl bg-[#1A1714] border border-white/[0.08] p-4 sm:p-5 mb-6 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label htmlFor="table-code" className="block text-xs text-[#A89F91] mb-1.5">
                    Table Number (blank = auto)
                  </label>
                  <input
                    id="table-code"
                    type="text"
                    value={newTableCode}
                    onChange={(e) => setNewTableCode(e.target.value)}
                    placeholder="e.g. 13"
                    className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-sm text-[#F5EFE6] placeholder:text-[#A89F91]/60 focus:outline-none focus:border-[#E6A832]"
                  />
                </div>
                <div>
                  <label htmlFor="table-seats" className="block text-xs text-[#A89F91] mb-1.5">
                    Seats
                  </label>
                  <input
                    id="table-seats"
                    type="number"
                    min={1}
                    max={20}
                    value={newTableSeats}
                    onChange={(e) => setNewTableSeats(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-sm text-[#F5EFE6] tabular-nums focus:outline-none focus:border-[#E6A832]"
                  />
                </div>
                <div>
                  <label htmlFor="table-zone" className="block text-xs text-[#A89F91] mb-1.5">
                    Dining Zone
                  </label>
                  <select
                    id="table-zone"
                    value={newTableZone}
                    onChange={(e) => setNewTableZone(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                  >
                    <option value="Main Hall">Main Hall</option>
                    <option value="Courtyard">Courtyard</option>
                    <option value="Family Cabin">Family Cabin</option>
                    <option value="Rooftop">Rooftop</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-lg bg-[#E6A832] hover:bg-[#F2BE54] text-[#121110] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Table</span>
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {tables.map((table) => {
                  const activeCount = orders.filter(
                    (o) =>
                      o.tableCode === table.code &&
                      o.status !== 'completed' &&
                      o.status !== 'cancelled'
                  ).length;

                  return (
                    <div
                      key={table.code}
                      className="rounded-xl bg-[#1A1714] border border-white/[0.08] p-4 flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-xl font-semibold text-[#F5EFE6] tabular-nums">
                            {table.label}
                          </h3>
                          <p className="text-xs text-[#A89F91] mt-0.5">
                            {table.zone} · {table.seats} seats
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveTable(table.code)}
                          disabled={tables.length <= 1}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#A89F91] hover:text-rose-300 hover:bg-rose-500/10 disabled:opacity-30 cursor-pointer"
                          aria-label={`Remove ${table.label}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                        <span className={activeCount > 0 ? 'text-[#E6A832] font-medium tabular-nums' : 'text-[#A89F91]'}>
                          {activeCount > 0 ? `${activeCount} active` : 'Idle'}
                        </span>
                        <a
                          href={`?table=${encodeURIComponent(table.code)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onExitToCustomer(table.code);
                          }}
                          className="text-[#E6A832] hover:underline inline-flex items-center gap-1"
                        >
                          <span>Open</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* PRINTABLE QR CODES TAB */}
          {activeTab === 'qr' && (
            <QrCodesView
              tables={tables}
              onOpenTable={(code) => onExitToCustomer(code)}
              onNotify={(t, d) => onNotify(t, d, 'success')}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Dish Modal */}
      {editingItem && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dish-modal-title"
        >
          <form
            onSubmit={handleDishFormSubmit}
            className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#1A1714] border-t sm:border border-white/[0.12] text-[#F5EFE6] shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
              <h2 id="dish-modal-title" className="font-display text-2xl font-semibold">
                {isAddingItem ? 'Add New Dish' : 'Edit Dish'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setIsAddingItem(false);
                }}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#A89F91] hover:text-[#F5EFE6] hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
              <div>
                <label className="block text-xs text-[#A89F91] mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A89F91] mb-1">Category</label>
                  <select
                    value={editingItem.category}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        category: e.target.value as MenuCategory,
                      })
                    }
                    className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A89F91] mb-1">Price (Rs)</label>
                  <input
                    type="number"
                    required
                    min={50}
                    value={editingItem.price}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, price: Number(e.target.value) })
                    }
                    className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-sm font-mono tabular-nums text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A89F91] mb-1">Spice Level</label>
                  <select
                    value={editingItem.spiceLevel}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        spiceLevel: e.target.value as SpiceLevel,
                      })
                    }
                    className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                  >
                    <option value="None">None</option>
                    <option value="Mild">Mild</option>
                    <option value="Medium">Medium</option>
                    <option value="Spicy">Spicy</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A89F91] mb-1">Serving Note</label>
                  <input
                    type="text"
                    value={editingItem.servingNote ?? ''}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, servingNote: e.target.value })
                    }
                    placeholder="e.g. Serves 2–3"
                    className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#A89F91] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingItem.description}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, description: e.target.value })
                  }
                  className="w-full rounded-lg bg-[#121110] border border-white/[0.1] px-3 py-2 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#E6A832] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[#A89F91] mb-1">Image URL (optional)</label>
                <input
                  type="text"
                  value={editingItem.imageUrl}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, imageUrl: e.target.value })
                  }
                  placeholder="https://images.unsplash.com/..."
                  className="w-full min-h-[42px] rounded-lg bg-[#121110] border border-white/[0.1] px-3 text-xs font-mono text-[#F5EFE6] focus:outline-none focus:border-[#E6A832]"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm text-[#F5EFE6] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={editingItem.available}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, available: e.target.checked })
                  }
                  className="accent-[#E6A832] w-4 h-4"
                />
                <span>Available for table ordering</span>
              </label>
            </div>

            <div className="px-5 py-4 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setIsAddingItem(false);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#24201C] text-sm font-medium text-[#A89F91] hover:text-[#F5EFE6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] text-sm font-semibold text-[#121110] cursor-pointer"
              >
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface OrderCardProps {
  order: TableOrder;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
}

function OrderCard({ order, onUpdateStatus }: OrderCardProps) {
  const statusMeta = ORDER_STATUS_CONFIG[order.status];
  const nextAction = NEXT_ORDER_ACTION[order.status];

  return (
    <article
      className={`rounded-2xl bg-[#1A1714] border p-4 sm:p-5 flex flex-col justify-between ${
        order.status === 'pending' ? 'border-[#E6A832]/45' : 'border-white/[0.08]'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/[0.06]">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-[#F5EFE6] tabular-nums">
                {order.id}
              </span>
              <span className="text-[#A89F91]">·</span>
              <span className="text-[#E6A832] font-semibold">{order.tableLabel}</span>
            </div>
            <p className="text-xs text-[#A89F91] mt-0.5 tabular-nums">
              {formatClockTime(order.createdAt)} · {formatRelativeTime(order.createdAt)}
            </p>
          </div>
          <span className={`text-xs font-semibold ${statusMeta.colorClass}`}>
            {statusMeta.label}
          </span>
        </div>

        <ul className="py-3 space-y-1.5">
          {order.items.map((item) => (
            <li
              key={`${order.id}-${item.menuItemId}`}
              className="flex items-start justify-between gap-2 text-sm"
            >
              <span className="text-[#F5EFE6]">
                <span className="font-mono text-[#E6A832] mr-1.5 tabular-nums">
                  {item.quantity}x
                </span>
                {item.name}
                {item.note && (
                  <span className="block text-xs text-[#A89F91] ml-6 mt-0.5">
                    Note: {item.note}
                  </span>
                )}
              </span>
              <span className="font-mono text-xs text-[#A89F91] tabular-nums shrink-0 mt-0.5">
                {formatRs(item.price * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        {order.orderNote && (
          <p className="text-xs text-[#A89F91] bg-[#121110] rounded-lg px-3 py-2 mb-3">
            Kitchen Note: <span className="text-[#F5EFE6]">{order.orderNote}</span>
          </p>
        )}
      </div>

      <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
        <span className="font-mono text-base font-semibold text-[#F5EFE6] tabular-nums">
          {formatRs(order.total)}
        </span>

        <div className="flex items-center gap-2">
          {order.status !== 'cancelled' && order.status !== 'completed' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(order.id, 'cancelled')}
              className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/10 cursor-pointer"
            >
              Cancel
            </button>
          )}
          {nextAction && (
            <button
              type="button"
              onClick={() => onUpdateStatus(order.id, nextAction.next)}
              className="min-h-[36px] px-3.5 rounded-lg bg-[#E6A832] hover:bg-[#F2BE54] text-[#121110] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {nextAction.label}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
