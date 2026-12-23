import { useState, useMemo } from 'react';
import {
  BellRing,
  ShoppingBag,
  Plus,
  Minus,
  Search,
  X,
  CheckCircle2,
  Clock,
  ReceiptText,
  MapPin,
  MessageCircle,
  ChevronRight,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  CartItem,
  MenuCategory,
  MenuItem,
  OrderStatus,
  TableInfo,
  TableOrder,
  WaiterReason,
} from '../types';
import { LOCAL_IMAGES, MENU_CATEGORIES, RESTAURANT_INFO } from '../data/seedData';
import { formatClockTime, formatRelativeTime, formatRs } from '../utils/storage';
import { DishImage } from './DishImage';
import { CallWaiterModal } from './CallWaiterModal';

interface CustomerMenuViewProps {
  tableCode: string;
  tableInfo: TableInfo | undefined;
  menu: MenuItem[];
  tableOrders: TableOrder[];
  cooldownRemaining: number;
  onCallWaiter: (reason: WaiterReason) => void;
  onPlaceOrder: (items: CartItem[], orderNote: string) => TableOrder;
  onClearTableParam: () => void;
  onOpenAdmin: () => void;
}

const ORDER_STATUS_META: Record<OrderStatus, { label: string; color: string }> = {
  pending: { label: 'Sent to Kitchen', color: 'text-[#E6A832]' },
  accepted: { label: 'Accepted', color: 'text-sky-300' },
  preparing: { label: 'Preparing on Grill', color: 'text-amber-300' },
  ready: { label: 'Ready to Serve', color: 'text-emerald-300' },
  served: { label: 'Served at Table', color: 'text-emerald-400' },
  completed: { label: 'Completed', color: 'text-[#A89F91]' },
  cancelled: { label: 'Cancelled', color: 'text-rose-400' },
};

export function CustomerMenuView({
  tableCode,
  tableInfo,
  menu,
  tableOrders,
  cooldownRemaining,
  onCallWaiter,
  onPlaceOrder,
  onClearTableParam,
  onOpenAdmin,
}: CustomerMenuViewProps) {
  const tableLabel = tableInfo?.label ?? `Table ${tableCode}`;
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderNote, setOrderNote] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isWaiterModalOpen, setIsWaiterModalOpen] = useState(false);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<TableOrder | null>(null);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      const searchMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [menu, selectedCategory, searchQuery]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const getItemQuantity = (menuItemId: string): number => {
    return cart.find((c) => c.menuItemId === menuItemId)?.quantity ?? 0;
  };

  const addToCart = (item: MenuItem) => {
    if (!item.available) return;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.menuItemId === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          note: '',
          imageUrl: item.imageUrl,
          fallbackImage: item.fallbackImage,
        },
      ];
    });
  };

  const updateCartQuantity = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const updateCartItemNote = (menuItemId: string, note: string) => {
    setCart((prev) =>
      prev.map((c) => (c.menuItemId === menuItemId ? { ...c, note } : c))
    );
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const placed = onPlaceOrder(cart, orderNote);
    setLastPlacedOrder(placed);
    setCart([]);
    setOrderNote('');
    setIsCartOpen(false);
  };

  const activeTableOrdersCount = tableOrders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const isCoolingDown = cooldownRemaining > 0;

  return (
    <div className="min-h-screen pt-7 pb-24 lg:pb-12 bg-[#121110] text-[#F5EFE6]">
      {/* Compact single-row Top Bar */}
      <header className="sticky top-7 z-30 border-b border-white/[0.08] bg-[#121110]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F5EFE6] whitespace-nowrap shrink-0"
          >
            {RESTAURANT_INFO.shortName}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#A89F91]">
            <button
              type="button"
              onClick={onClearTableParam}
              className="hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch Table
            </button>
            <button
              type="button"
              onClick={() => setIsOrdersOpen(true)}
              className="hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              My Orders{activeTableOrdersCount > 0 ? ` (${activeTableOrdersCount})` : ''}
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsOrdersOpen(true)}
              className="md:hidden min-h-[40px] px-2.5 rounded-lg text-xs font-medium text-[#A89F91] hover:text-[#F5EFE6] hover:bg-white/[0.06] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              aria-label="View table orders"
            >
              <ReceiptText className="h-4 w-4 text-[#E6A832]" />
              <span className="tabular-nums">
                Orders{activeTableOrdersCount > 0 ? ` (${activeTableOrdersCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="min-h-[40px] px-3.5 rounded-lg bg-[#E6A832] hover:bg-[#F2BE54] text-[#121110] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="tabular-nums">
                {cartCount > 0 ? `${cartCount} · ${formatRs(cartTotal)}` : 'Cart'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Auto-detected Table Hero & Big Call Waiter CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6">
        <div className="relative rounded-2xl overflow-hidden bg-[#1A1714] border border-white/[0.08]">
          <img
            src={LOCAL_IMAGES.hero}
            alt="Zaiqa Darbar dining table spread"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#121110] via-[#121110]/90 to-[#121110]/65" />

          <div className="relative p-5 sm:p-7 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <p className="text-xs text-[#A89F91] font-medium">
                Auto-detected via QR · {tableInfo?.zone ?? 'Dining Hall'}
                {tableInfo ? ` · ${tableInfo.seats} seats` : ''}
              </p>
              <div className="mt-1.5 flex items-baseline gap-3 flex-wrap">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-none tracking-tight text-[#E6A832] tabular-nums">
                  {tableLabel}
                </h1>
                <span className="text-sm sm:text-base text-[#F5EFE6]/90 font-medium">
                  Ordering Live
                </span>
              </div>
              <p className="mt-2.5 text-sm text-[#A89F91] max-w-xl leading-relaxed">
                {RESTAURANT_INFO.tagline} Add dishes below to send straight to our kitchen—no
                waiting to flag down staff.
              </p>
            </div>

            {/* Big Prominent Call Waiter Button */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsWaiterModalOpen(true)}
                className={`min-h-[54px] px-6 sm:px-7 rounded-xl font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-lg ${
                  isCoolingDown
                    ? 'bg-[#24201C] border border-[#E6A832]/40 text-[#E6A832]'
                    : 'bg-[#E6A832] hover:bg-[#F2BE54] text-[#121110] shadow-[#E6A832]/15'
                }`}
              >
                {isCoolingDown ? (
                  <>
                    <Clock className="h-5 w-5" />
                    <span className="tabular-nums">Waiter Called · {cooldownRemaining}s</span>
                  </>
                ) : (
                  <>
                    <BellRing className="h-5 w-5" />
                    <span>Call Waiter</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClearTableParam}
                className="text-xs text-[#A89F91] hover:text-[#F5EFE6] transition-colors cursor-pointer text-center lg:text-right md:hidden"
              >
                Switch demo table
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Split: Menu (left) + Desktop Sticky Cart (right) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Menu column */}
          <div className="lg:col-span-8">
            {/* Search & Category Filters */}
            <div className="space-y-3 mb-6">
              <div className="relative">
                <Search className="h-4 w-4 text-[#A89F91] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search karahi, seekh kabab, biryani, naan..."
                  className="w-full min-h-[44px] rounded-xl bg-[#1A1714] border border-white/[0.08] focus:border-[#E6A832]/70 pl-10 pr-10 text-sm text-[#F5EFE6] placeholder:text-[#A89F91]/70 focus:outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#A89F91] hover:text-[#F5EFE6] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
                role="tablist"
                aria-label="Menu categories"
              >
                {(['All', ...MENU_CATEGORIES] as const).map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E6A832] text-[#121110]'
                          : 'bg-[#1A1714] text-[#A89F91] hover:text-[#F5EFE6] hover:bg-[#24201C] border border-white/[0.06]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Menu Results Count */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F5EFE6]">
                {selectedCategory === 'All' ? 'Full Menu' : selectedCategory}
              </h2>
              <span className="text-xs text-[#A89F91] tabular-nums">
                {filteredMenu.length} {filteredMenu.length === 1 ? 'dish' : 'dishes'}
              </span>
            </div>

            {/* Empty State */}
            {filteredMenu.length === 0 ? (
              <div className="rounded-2xl bg-[#1A1714] border border-white/[0.08] py-14 px-6 text-center">
                <Utensils className="h-8 w-8 text-[#A89F91] mx-auto mb-3 opacity-60" />
                <p className="text-base font-medium text-[#F5EFE6]">No dishes matched your search</p>
                <p className="text-sm text-[#A89F91] mt-1">
                  Try clearing your search or switching back to all categories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="mt-4 min-h-[40px] px-4 rounded-lg bg-[#E6A832] text-[#121110] text-sm font-semibold cursor-pointer"
                >
                  Show All Dishes
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                {filteredMenu.map((item) => {
                  const qty = getItemQuantity(item.id);
                  return (
                    <article
                      key={item.id}
                      className={`group flex flex-col rounded-2xl bg-[#1A1714] border transition-colors overflow-hidden ${
                        !item.available
                          ? 'border-white/[0.05] opacity-60'
                          : qty > 0
                          ? 'border-[#E6A832]/50'
                          : 'border-white/[0.08] hover:border-white/[0.16]'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#24201C]">
                        <DishImage
                          src={item.imageUrl}
                          fallbackSrc={item.fallbackImage}
                          alt={item.name}
                          className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        {!item.available && (
                          <div className="absolute inset-0 bg-[#121110]/70 flex items-center justify-center">
                            <span className="text-xs font-semibold text-rose-300 tracking-wide">
                              Sold Out Today
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col flex-1 p-4">
                        <p className="text-[11px] text-[#A89F91]">
                          {item.category}
                          {item.spiceLevel !== 'None' ? ` · ${item.spiceLevel} Spice` : ''}
                          {item.servingNote ? ` · ${item.servingNote}` : ''}
                        </p>
                        <h3 className="font-display text-lg font-semibold text-[#F5EFE6] mt-1 leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#A89F91] mt-1.5 leading-relaxed line-clamp-2 flex-1">
                          {item.description}
                        </p>

                        <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
                          <span className="font-mono text-base font-semibold text-[#F5EFE6] tabular-nums">
                            {formatRs(item.price)}
                          </span>

                          {!item.available ? (
                            <span className="text-xs font-medium text-rose-300">Unavailable</span>
                          ) : qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => addToCart(item)}
                              className="min-h-[40px] px-4 rounded-lg bg-[#24201C] hover:bg-[#E6A832] text-[#F5EFE6] hover:text-[#121110] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Add</span>
                            </button>
                          ) : (
                            <div className="inline-flex items-center rounded-lg bg-[#121110] border border-[#E6A832]/50">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, -1)}
                                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#F5EFE6] hover:text-[#E6A832] transition-colors cursor-pointer"
                                aria-label={`Decrease quantity of ${item.name}`}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-7 text-center font-mono text-sm font-semibold text-[#E6A832] tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, 1)}
                                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#F5EFE6] hover:text-[#E6A832] transition-colors cursor-pointer"
                                aria-label={`Increase quantity of ${item.name}`}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop Sticky Order Summary Rail */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24">
            <div className="rounded-2xl bg-[#1A1714] border border-white/[0.08] p-5">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div>
                  <p className="text-xs text-[#E6A832] font-medium">{tableLabel}</p>
                  <h2 className="font-display text-xl font-semibold text-[#F5EFE6]">Your Order</h2>
                </div>
                <span className="font-mono text-xs text-[#A89F91] tabular-nums">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              {cart.length === 0 ? (
                <div className="py-10 text-center">
                  <ShoppingBag className="h-7 w-7 text-[#A89F91]/50 mx-auto mb-2.5" />
                  <p className="text-sm font-medium text-[#F5EFE6]">Your table tray is empty</p>
                  <p className="text-xs text-[#A89F91] mt-1 leading-relaxed">
                    Tap Add on any dish to build your order for {tableLabel}.
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-white/[0.06] max-h-[320px] overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div key={item.menuItemId} className="py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#F5EFE6] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs font-mono text-[#A89F91] tabular-nums mt-0.5">
                              {formatRs(item.price)} each
                            </p>
                          </div>
                          <div className="inline-flex items-center rounded-md bg-[#121110] border border-white/[0.08] shrink-0">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.menuItemId, -1)}
                              className="p-1.5 text-[#A89F91] hover:text-[#F5EFE6] cursor-pointer"
                              aria-label={`Remove one ${item.name}`}
                            >
                              {item.quantity === 1 ? (
                                <Trash2 className="h-3.5 w-3.5" />
                              ) : (
                                <Minus className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.menuItemId, 1)}
                              className="p-1.5 text-[#A89F91] hover:text-[#F5EFE6] cursor-pointer"
                              aria-label={`Add one more ${item.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) => updateCartItemNote(item.menuItemId, e.target.value)}
                          placeholder="Item note (e.g. less spicy, extra ginger)"
                          className="mt-2 w-full rounded-lg bg-[#121110] border border-white/[0.06] focus:border-[#E6A832]/50 px-2.5 py-1.5 text-xs text-[#F5EFE6] placeholder:text-[#A89F91]/60 focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-white/[0.08] mt-1">
                    <label htmlFor="desktop-order-note" className="block text-xs text-[#A89F91] mb-1.5">
                      Kitchen Note (optional)
                    </label>
                    <textarea
                      id="desktop-order-note"
                      rows={2}
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="Allergies, serving preference, extra cutlery..."
                      className="w-full rounded-lg bg-[#121110] border border-white/[0.08] focus:border-[#E6A832]/50 px-3 py-2 text-xs text-[#F5EFE6] placeholder:text-[#A89F91]/60 focus:outline-none resize-none"
                    />
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/[0.08] space-y-1.5 text-sm">
                    <div className="flex items-center justify-between text-[#A89F91]">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">{formatRs(cartTotal)}</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-semibold text-[#F5EFE6] pt-1">
                      <span>Table Total</span>
                      <span className="font-mono text-[#E6A832] tabular-nums">
                        {formatRs(cartTotal)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckout}
                    className="mt-4 w-full min-h-[48px] rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] active:scale-[0.99] text-[#121110] font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <span>Place Table Order</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}

              {tableOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsOrdersOpen(true)}
                  className="mt-4 w-full py-2.5 text-xs font-medium text-[#A89F91] hover:text-[#E6A832] border-t border-white/[0.06] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ReceiptText className="h-3.5 w-3.5" />
                  <span className="tabular-nums">
                    View {tableOrders.length} {tableOrders.length === 1 ? 'order' : 'orders'} for{' '}
                    {tableLabel}
                  </span>
                </button>
              )}
            </div>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-white/[0.08] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A89F91]">
          <div className="space-y-1">
            <p className="font-medium text-[#F5EFE6]">{RESTAURANT_INFO.name}</p>
            <p className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#E6A832]" />
              {RESTAURANT_INFO.address} · {RESTAURANT_INFO.hours}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href={`https://wa.me/${RESTAURANT_INFO.whatsappRaw}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#E6A832] transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#E6A832]" />
              {RESTAURANT_INFO.whatsappDisplay}
            </a>
            <button
              type="button"
              onClick={onClearTableParam}
              className="hover:text-[#F5EFE6] transition-colors cursor-pointer"
            >
              Switch Table
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[#E6A832] hover:underline cursor-pointer"
            >
              Admin Dashboard
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Compact Sticky Bottom Thumb Bar (<=15% combined viewport height) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#171513]/95 backdrop-blur-md border-t border-white/[0.1] px-3 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setIsWaiterModalOpen(true)}
          className={`flex-1 min-h-[42px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            isCoolingDown
              ? 'bg-[#24201C] text-[#E6A832] border border-[#E6A832]/30'
              : 'bg-[#24201C] hover:bg-[#2C2722] text-[#F5EFE6] border border-white/[0.1]'
          }`}
        >
          <BellRing className="h-4 w-4 text-[#E6A832]" />
          <span className="tabular-nums truncate">
            {isCoolingDown ? `Called (${cooldownRemaining}s)` : 'Call Waiter'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="flex-[1.35] min-h-[42px] rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] text-[#121110] text-xs font-semibold inline-flex items-center justify-between px-3.5 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 ? `${cartCount} ${cartCount === 1 ? 'Item' : 'Items'}` : 'View Cart'}
          </span>
          <span className="font-mono font-semibold tabular-nums">
            {cartCount > 0 ? formatRs(cartTotal) : tableCode}
          </span>
        </button>
      </div>

      {/* Mobile & Quick-Edit Cart Drawer Sheet */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
        >
          <div className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#1A1714] border-t sm:border border-white/[0.12] text-[#F5EFE6] shadow-2xl">
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mt-3 sm:hidden" />

            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
              <div>
                <p className="text-xs font-medium text-[#E6A832]">{tableLabel}</p>
                <h2 id="cart-drawer-title" className="font-display text-2xl font-semibold">
                  Your Table Order
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#A89F91] hover:text-[#F5EFE6] hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? (
                <div className="py-12 text-center">
                  <ShoppingBag className="h-9 w-9 text-[#A89F91]/50 mx-auto mb-3" />
                  <p className="text-base font-medium text-[#F5EFE6]">Nothing in your cart yet</p>
                  <p className="text-sm text-[#A89F91] mt-1">
                    Add your favorite BBQ, karahi, or naan from the menu.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#24201C] hover:bg-[#2C2722] text-sm font-semibold text-[#F5EFE6] cursor-pointer"
                  >
                    Browse Menu
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="divide-y divide-white/[0.06]">
                    {cart.map((item) => (
                      <div key={item.menuItemId} className="py-3.5 first:pt-0">
                        <div className="flex items-start gap-3">
                          <DishImage
                            src={item.imageUrl}
                            fallbackSrc={item.fallbackImage}
                            alt={item.name}
                            className="w-16 h-14 rounded-lg shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#F5EFE6] leading-snug">
                              {item.name}
                            </p>
                            <p className="text-xs font-mono text-[#E6A832] tabular-nums mt-0.5">
                              {formatRs(item.price * item.quantity)}
                            </p>
                          </div>
                          <div className="inline-flex items-center rounded-lg bg-[#121110] border border-white/[0.1] shrink-0">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.menuItemId, -1)}
                              className="min-h-[38px] min-w-[36px] flex items-center justify-center text-[#A89F91] hover:text-[#F5EFE6] cursor-pointer"
                              aria-label={`Decrease quantity of ${item.name}`}
                            >
                              {item.quantity === 1 ? (
                                <Trash2 className="h-3.5 w-3.5" />
                              ) : (
                                <Minus className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.menuItemId, 1)}
                              className="min-h-[38px] min-w-[36px] flex items-center justify-center text-[#A89F91] hover:text-[#F5EFE6] cursor-pointer"
                              aria-label={`Increase quantity of ${item.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) => updateCartItemNote(item.menuItemId, e.target.value)}
                          placeholder="Add dish note (e.g. extra spicy, no onions)"
                          className="mt-2.5 w-full rounded-lg bg-[#121110] border border-white/[0.08] focus:border-[#E6A832]/50 px-3 py-2 text-xs text-[#F5EFE6] placeholder:text-[#A89F91]/60 focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label
                      htmlFor="sheet-order-note"
                      className="block text-xs font-medium text-[#A89F91] mb-1.5"
                    >
                      Kitchen / Table Notes (optional)
                    </label>
                    <textarea
                      id="sheet-order-note"
                      rows={2}
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="Serving order, extra plates, allergies..."
                      className="w-full rounded-xl bg-[#121110] border border-white/[0.08] focus:border-[#E6A832]/60 px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#A89F91]/60 focus:outline-none resize-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="px-5 py-4 border-t border-white/[0.08] bg-[#171513] rounded-b-none sm:rounded-b-2xl">
                <div className="flex items-center justify-between text-base font-semibold mb-3">
                  <span>Total for {tableLabel}</span>
                  <span className="font-mono text-[#E6A832] tabular-nums">
                    {formatRs(cartTotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full min-h-[48px] rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] active:scale-[0.99] text-[#121110] font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>Place Table Order</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Order Confirmation Success Modal */}
      {lastPlacedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-success-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#1A1714] border border-[#E6A832]/40 p-6 text-center text-[#F5EFE6] shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#E6A832]/15 text-[#E6A832] flex items-center justify-center mb-4">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-xs font-mono text-[#E6A832] tabular-nums">
              {lastPlacedOrder.id} · {lastPlacedOrder.tableLabel}
            </p>
            <h2 id="order-success-title" className="font-display text-2xl font-semibold mt-1">
              Order Sent to Kitchen
            </h2>
            <p className="text-sm text-[#A89F91] mt-2 leading-relaxed">
              Our chefs have received your order for {lastPlacedOrder.tableLabel}. You can track its
              live status anytime from <strong className="text-[#F5EFE6]">My Orders</strong>.
            </p>

            <div className="mt-5 rounded-xl bg-[#121110] border border-white/[0.06] p-4 text-left space-y-2">
              {lastPlacedOrder.items.map((item) => (
                <div
                  key={item.menuItemId}
                  className="flex items-center justify-between text-xs sm:text-sm"
                >
                  <span className="text-[#F5EFE6]">
                    <span className="font-mono text-[#E6A832] mr-1.5 tabular-nums">
                      {item.quantity}x
                    </span>
                    {item.name}
                  </span>
                  <span className="font-mono text-[#A89F91] tabular-nums">
                    {formatRs(item.price * item.quantity)}
                  </span>
                </div>
              ))}
              {lastPlacedOrder.orderNote && (
                <p className="text-xs text-[#A89F91] pt-2 border-t border-white/[0.06]">
                  Note: {lastPlacedOrder.orderNote}
                </p>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] font-semibold text-sm">
                <span>Total</span>
                <span className="font-mono text-[#E6A832] tabular-nums">
                  {formatRs(lastPlacedOrder.total)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setLastPlacedOrder(null);
                  setIsOrdersOpen(true);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[#24201C] hover:bg-[#2C2722] text-sm font-semibold text-[#F5EFE6] cursor-pointer"
              >
                Track Order
              </button>
              <button
                type="button"
                onClick={() => setLastPlacedOrder(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#E6A832] hover:bg-[#F2BE54] text-sm font-semibold text-[#121110] cursor-pointer"
              >
                Back to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Current Table Orders Tracker Drawer */}
      {isOrdersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="table-orders-title"
        >
          <div className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#1A1714] border-t sm:border border-white/[0.12] text-[#F5EFE6] shadow-2xl">
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mt-3 sm:hidden" />

            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
              <div>
                <p className="text-xs font-medium text-[#E6A832]">{tableLabel}</p>
                <h2 id="table-orders-title" className="font-display text-2xl font-semibold">
                  Table Order Status
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsOrdersOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#A89F91] hover:text-[#F5EFE6] hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close table orders"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {tableOrders.length === 0 ? (
                <div className="py-10 text-center">
                  <ReceiptText className="h-8 w-8 text-[#A89F91]/50 mx-auto mb-2.5" />
                  <p className="text-sm font-medium text-[#F5EFE6]">
                    No orders placed yet for {tableLabel}
                  </p>
                  <p className="text-xs text-[#A89F91] mt-1">
                    Your submitted orders and live kitchen status updates will appear here.
                  </p>
                </div>
              ) : (
                tableOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  return (
                    <div
                      key={order.id}
                      className="rounded-xl bg-[#121110] border border-white/[0.08] p-4"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.06]">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#F5EFE6] tabular-nums">
                            {order.id}
                          </span>
                          <span className="text-[#A89F91]">·</span>
                          <span className="text-[#A89F91] tabular-nums">
                            {formatClockTime(order.createdAt)} ({formatRelativeTime(order.createdAt)})
                          </span>
                        </div>
                        <span className={`text-xs font-semibold ${statusMeta.color}`}>
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="py-2.5 space-y-1.5">
                        {order.items.map((item) => (
                          <div
                            key={`${order.id}-${item.menuItemId}`}
                            className="flex items-start justify-between text-xs sm:text-sm gap-2"
                          >
                            <span className="text-[#F5EFE6]">
                              <span className="font-mono text-[#E6A832] mr-1.5 tabular-nums">
                                {item.quantity}x
                              </span>
                              {item.name}
                              {item.note && (
                                <span className="block text-[11px] text-[#A89F91] ml-6">
                                  Note: {item.note}
                                </span>
                              )}
                            </span>
                            <span className="font-mono text-[#A89F91] tabular-nums shrink-0">
                              {formatRs(item.price * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs sm:text-sm">
                        <span className="text-[#A89F91]">
                          {order.orderNote ? `Note: ${order.orderNote}` : 'Pay at table when finished'}
                        </span>
                        <span className="font-mono font-semibold text-[#E6A832] tabular-nums shrink-0 ml-2">
                          {formatRs(order.total)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Call Waiter Reason Sheet */}
      <CallWaiterModal
        isOpen={isWaiterModalOpen}
        tableLabel={tableLabel}
        cooldownRemaining={cooldownRemaining}
        onClose={() => setIsWaiterModalOpen(false)}
        onConfirmCall={onCallWaiter}
      />
    </div>
  );
}
