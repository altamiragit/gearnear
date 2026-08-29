import { create } from "zustand";
import { persist } from "zustand/middleware";

interface CartItem {
  itemId: string;
  title: string;
  dailyRate: number;
  depositAmount: number;
  supplierId: string;
  cityId: string;
  primaryPhotoUrl: string | null;
}

interface CartState {
  items: CartItem[];
  rentalStart: string | null;
  rentalEnd: string | null;
  addItem: (item: CartItem) => void;
  removeItem: (itemId: string) => void;
  setDates: (start: string, end: string) => void;
  clear: () => void;
  rentalDays: () => number;
  subtotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      rentalStart: null,
      rentalEnd: null,
      addItem: (item) => set(s => ({
        items: s.items.find(i => i.itemId === item.itemId) ? s.items : [...s.items, item],
      })),
      removeItem: (itemId) => set(s => ({ items: s.items.filter(i => i.itemId !== itemId) })),
      setDates: (start, end) => set({ rentalStart: start, rentalEnd: end }),
      clear: () => set({ items: [], rentalStart: null, rentalEnd: null }),
      rentalDays: () => {
        const { rentalStart, rentalEnd } = get();
        if (!rentalStart || !rentalEnd) return 0;
        const diff = new Date(rentalEnd).getTime() - new Date(rentalStart).getTime();
        return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
      },
      subtotal: () => {
        const { items, rentalDays } = get();
        return items.reduce((sum, i) => sum + i.dailyRate * rentalDays(), 0);
      },
    }),
    { name: "gearnear-cart" }
  )
);
