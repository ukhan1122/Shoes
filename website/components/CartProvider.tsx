"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface CartItem {
  _id: string;
  slug: string;
  name: string;
  price: number;
  color: string | null;
  size: string;
  quantity: number;
  image: string;
}

interface CartValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
}

const keyFor = (slug: string, size: string, color: string | null = null) =>
  `${slug}__${color ?? ""}__${size}`;

const CartContext = createContext<CartValue | null>(null);

const STORAGE_KEY = "sole-district-cart";

function normalizeCartItem(value: unknown): CartItem | null {
  if (!value || typeof value !== "object") return null;
  const rawItem = value as Record<string, unknown>;
  const item = rawItem as Partial<CartItem>;
  const rawSlug = rawItem.slug;
  const slug =
    typeof rawSlug === "string"
      ? rawSlug
      : rawSlug &&
          typeof rawSlug === "object" &&
          "current" in rawSlug &&
          typeof rawSlug.current === "string"
        ? rawSlug.current
        : null;

  if (
    typeof item._id !== "string" ||
    typeof slug !== "string" ||
    !slug ||
    typeof item.name !== "string" ||
    typeof item.price !== "number" ||
    !Number.isFinite(item.price) ||
    typeof item.size !== "string" ||
    typeof item.quantity !== "number" ||
    !Number.isInteger(item.quantity) ||
    item.quantity <= 0 ||
    typeof item.image !== "string"
  ) {
    return null;
  }

  return {
    _id: item._id,
    slug,
    name: item.name,
    price: item.price,
    color: typeof item.color === "string" ? item.color : null,
    size: item.size,
    quantity: item.quantity,
    image: item.image,
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          const restored = Array.isArray(parsed)
            ? parsed
                .map(normalizeCartItem)
                .filter((item): item is CartItem => item !== null)
            : [];
          setItems(restored);
        }
      } catch {
        // ignore corrupt storage
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (hydrated) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      } catch {
        // storage may be unavailable (private mode)
      }
    }
  }, [items, hydrated]);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      setItems((prev) => {
        const key = keyFor(item.slug, item.size, item.color);
        const existing = prev.find(
          (i) => keyFor(i.slug, i.size, i.color) === key
        );
        if (existing) {
          return prev.map((i) =>
            keyFor(i.slug, i.size, i.color) === key
              ? { ...i, quantity: i.quantity + quantity }
              : i
          );
        }
        return [...prev, { ...item, quantity }];
      });
    },
    []
  );

  const removeItem = useCallback((key: string) => {
    setItems((prev) =>
      prev.filter((i) => keyFor(i.slug, i.size, i.color) !== key)
    );
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      prev
        .map((i) =>
          keyFor(i.slug, i.size, i.color) === key ? { ...i, quantity } : i
        )
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const count = useMemo(
    () => items.reduce((n, i) => n + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((n, i) => n + i.price * i.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      count,
      subtotal,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    }),
    [items, count, subtotal, addItem, removeItem, updateQuantity, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}