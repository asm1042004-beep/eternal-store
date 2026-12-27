import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'eternal_cart_v1';
export const MAX_QTY = 50;
const MAX_LINES = 50;
const ID = /^[a-f\d]{24}$/i;

export const lineKey = (x) => `${x.productId}:${x.optionId}`;

// Stored on the device: product id, option id, the size the shopper picked, quantity, and the price they last saw.
// Names and live prices always come from the server.
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const i of raw) {
      if (!i || !ID.test(i.productId) || !ID.test(i.optionId) || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > MAX_QTY) continue;
      const k = lineKey(i);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({
        productId: i.productId, optionId: i.optionId, qty: i.qty,
        size: typeof i.size === 'string' ? i.size.slice(0, 20) : '',
        ...(typeof i.label === 'string' && i.label ? { label: i.label.slice(0, 40) } : {}),
        price: Number.isFinite(i.price) ? i.price : null,
      });
    }
    return out.slice(0, MAX_LINES);
  } catch {
    return [];
  }
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage unavailable: cart lives in memory */ }
  }, [items]);

  useEffect(() => {
    const onStorage = (e) => { if (e.key === KEY || e.key === null) setItems(load()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // add({ productId, optionId, size, price, qty }): the same line again adds to its quantity.
  const add = useCallback(({ productId, optionId, size = '', label = '', price, qty = 1 }) => {
    const k = lineKey({ productId, optionId });
    const n = Math.max(1, Math.min(MAX_QTY, Math.floor(Number(qty)) || 1));
    setItems((prev) => {
      const hit = prev.find((i) => lineKey(i) === k);
      if (hit) return prev.map((i) => (i === hit ? { ...i, qty: Math.min(MAX_QTY, i.qty + n), price, size: size || i.size, label: label || i.label } : i));
      if (prev.length >= MAX_LINES) return prev;
      return [...prev, { productId, optionId, qty: n, size, ...(label ? { label } : {}), price }];
    });
  }, []);
  const setQty = useCallback((key, qty) => {
    const q = Math.max(1, Math.min(MAX_QTY, Math.floor(qty) || 1));
    setItems((prev) => prev.map((i) => (lineKey(i) === key ? { ...i, qty: q } : i)));
  }, []);
  const remove = useCallback((key) => setItems((prev) => prev.filter((i) => lineKey(i) !== key)), []);
  // Drop several lines at once: the cart uses it for products the shop no longer has.
  const removeMany = useCallback((keys) => {
    const gone = new Set(keys);
    setItems((prev) => prev.filter((i) => !gone.has(lineKey(i))));
  }, []);
  const clear = useCallback(() => setItems([]), []);
  // fresh: { [lineKey]: priceEGP } from the latest server check.
  const syncPrices = useCallback((fresh) => {
    setItems((prev) => {
      let changed = false;
      const next = prev.map((i) => {
        const p = fresh[lineKey(i)];
        if (p && p !== i.price) { changed = true; return { ...i, price: p }; }
        return i;
      });
      return changed ? next : prev;
    });
  }, []);

  const count = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);
  const value = useMemo(() => ({ items, count, add, setQty, remove, removeMany, clear, syncPrices }), [items, count, add, setQty, remove, removeMany, clear, syncPrices]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
