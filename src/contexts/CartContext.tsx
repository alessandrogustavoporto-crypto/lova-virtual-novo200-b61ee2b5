import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import type { Product, ProductVariation } from "@/data/products";
import { getEffectivePrice } from "@/data/products";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface CartItem {
  product: Product;
  variation?: ProductVariation | null;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product, quantity?: number, variation?: ProductVariation | null) => void;
  removeItem: (productId: string, variationId?: string | null) => void;
  updateQuantity: (productId: string, quantity: number, variationId?: string | null) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  loading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = "dental-muller:cart";

function itemKey(productId: string, variationId?: string | null): string {
  return `${productId}::${variationId ?? ""}`;
}

function mapProductRow(row: any): Product {
  return {
    ...row,
    promoPrice: row.promo_price,
    promoExpiry: row.promo_expiry,
    anvisaCode: row.anvisa_code,
    inStock: row.in_stock,
    expiryDate: row.expiry_date,
    has_variations: row.has_variations ?? false,
  };
}

function mapVariationRow(row: any): ProductVariation {
  return {
    id: row.id,
    product_id: row.product_id,
    name: row.name,
    price: row.price,
    promo_price: row.promo_price,
    sku: row.sku,
    in_stock: row.in_stock,
    display_order: row.display_order,
  };
}

function readLocalCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalCart(items: CartItem[]) {
  try {
    if (items.length === 0) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { customer, user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => readLocalCart());
  const [loading, setLoading] = useState(true);
  const customerIdRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);
  const hydrationRequestRef = useRef(0);

  useEffect(() => {
    if (authLoading) return;

    const customerId = customer?.id ?? null;

    if (!user) {
      if (customerIdRef.current) {
        customerIdRef.current = null;
        hydratedRef.current = false;
        setItems([]);
        writeLocalCart([]);
      } else if (!hydratedRef.current) {
        setItems(readLocalCart());
        hydratedRef.current = true;
      }
      setLoading(false);
      return;
    }

    if (!customerId) return;

    if (customerIdRef.current === customerId && hydratedRef.current) {
      setLoading(false);
      return;
    }

    customerIdRef.current = customerId;
    hydratedRef.current = false;
    setLoading(true);

    const requestId = ++hydrationRequestRef.current;

    (async () => {
      try {
        const { data: cartRows, error: cartErr } = await supabase
          .from("cart_items")
          .select("product_id, quantity, variation_id")
          .eq("customer_id", customerId) as any;

        if (cartErr) {
          console.error("[CartContext] failed to load cart_items", cartErr);
        }

        const productIds = Array.from(new Set((cartRows ?? []).map((r: any) => r.product_id))) as string[];
        const variationIds = Array.from(new Set((cartRows ?? []).map((r: any) => r.variation_id).filter(Boolean))) as string[];

        let productsById = new Map<string, any>();
        let variationsById = new Map<string, ProductVariation>();

        if (productIds.length > 0) {
          const { data: prodRows } = await supabase
            .from("products")
            .select("*")
            .in("id", productIds);
          productsById = new Map((prodRows ?? []).map((p: any) => [p.id, p]));
        }
        if (variationIds.length > 0) {
          const { data: varRows } = await supabase
            .from("product_variations" as any)
            .select("*")
            .in("id", variationIds) as any;
          variationsById = new Map((varRows ?? []).map((v: any) => [v.id, mapVariationRow(v)]));
        }

        const dbItems: CartItem[] = (cartRows ?? [])
          .map((r: any) => {
            const p = productsById.get(r.product_id);
            if (!p) return null;
            const variation = r.variation_id ? variationsById.get(r.variation_id) ?? null : null;
            return { product: mapProductRow(p), variation, quantity: r.quantity } as CartItem;
          })
          .filter((x: any): x is CartItem => !!x);

        const localItems = readLocalCart();
        const merged = new Map<string, CartItem>();
        for (const it of dbItems) merged.set(itemKey(it.product.id, it.variation?.id), it);
        for (const it of localItems) {
          const k = itemKey(it.product.id, it.variation?.id);
          const existing = merged.get(k);
          if (existing) {
            merged.set(k, { ...existing, quantity: existing.quantity + it.quantity });
          } else {
            merged.set(k, it);
          }
        }
        const mergedArr = Array.from(merged.values());

        if (localItems.length > 0 && mergedArr.length > 0) {
          for (const it of mergedArr) {
            const variationId = it.variation?.id ?? null;
            let sel = supabase
              .from("cart_items")
              .select("id")
              .eq("customer_id", customerId)
              .eq("product_id", it.product.id);
            sel = variationId ? sel.eq("variation_id", variationId) : sel.is("variation_id", null);
            const { data: existing } = await sel.maybeSingle();
            if (existing?.id) {
              await supabase
                .from("cart_items")
                .update({ quantity: it.quantity })
                .eq("id", existing.id);
            } else {
              await supabase.from("cart_items").insert({
                customer_id: customerId,
                product_id: it.product.id,
                variation_id: variationId,
                quantity: it.quantity,
              } as any);
            }
          }
        }

        if (requestId !== hydrationRequestRef.current) return;
        if (customerIdRef.current !== customerId) return;

        writeLocalCart([]);
        setItems(mergedArr);
        hydratedRef.current = true;
      } catch (err) {
        console.error("[CartContext] hydration error", err);
      } finally {
        if (requestId === hydrationRequestRef.current) {
          setLoading(false);
        }
      }
    })();
  }, [customer?.id, user, authLoading]);

  useEffect(() => {
    if (authLoading) return;
    if (!hydratedRef.current) return;
    if (!customer?.id && !user) writeLocalCart(items);
  }, [items, customer?.id, user, authLoading]);

  const persistRow = useCallback(
    async (productId: string, variationId: string | null, quantity: number) => {
      if (!customer?.id) return;
      const baseMatch = (q: any) => {
        let r = q.eq("customer_id", customer.id).eq("product_id", productId);
        if (variationId) r = r.eq("variation_id", variationId);
        else r = r.is("variation_id", null);
        return r;
      };
      if (quantity <= 0) {
        await baseMatch(supabase.from("cart_items").delete());
        return;
      }
      // select existing
      const { data: existing, error: selErr } = await baseMatch(
        supabase.from("cart_items").select("id")
      ).maybeSingle();
      if (selErr) {
        console.error("[CartContext] persistRow select failed", selErr);
      }
      if (existing?.id) {
        const { error: updErr } = await supabase
          .from("cart_items")
          .update({ quantity })
          .eq("id", existing.id);
        if (updErr) console.error("[CartContext] persistRow update failed", updErr);
      } else {
        const { error: insErr } = await supabase.from("cart_items").insert({
          customer_id: customer.id,
          product_id: productId,
          variation_id: variationId,
          quantity,
        } as any);
        if (insErr) console.error("[CartContext] persistRow insert failed", insErr);
      }
    },
    [customer?.id]
  );

  const addItem = useCallback(
    (product: Product, quantity = 1, variation: ProductVariation | null = null) => {
      const key = itemKey(product.id, variation?.id);
      setItems((prev) => {
        const existing = prev.find((i) => itemKey(i.product.id, i.variation?.id) === key);
        const next = existing
          ? prev.map((i) =>
              itemKey(i.product.id, i.variation?.id) === key
                ? { ...i, quantity: i.quantity + quantity }
                : i
            )
          : [...prev, { product, variation, quantity }];

        const newQty = existing ? existing.quantity + quantity : quantity;
        persistRow(product.id, variation?.id ?? null, newQty);
        return next;
      });
    },
    [persistRow]
  );

  const removeItem = useCallback(
    (productId: string, variationId: string | null = null) => {
      const key = itemKey(productId, variationId);
      setItems((prev) => prev.filter((i) => itemKey(i.product.id, i.variation?.id) !== key));
      persistRow(productId, variationId, 0);
    },
    [persistRow]
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number, variationId: string | null = null) => {
      const key = itemKey(productId, variationId);
      if (quantity <= 0) {
        setItems((prev) => prev.filter((i) => itemKey(i.product.id, i.variation?.id) !== key));
      } else {
        setItems((prev) =>
          prev.map((i) => (itemKey(i.product.id, i.variation?.id) === key ? { ...i, quantity } : i))
        );
      }
      persistRow(productId, variationId, quantity);
    },
    [persistRow]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    if (customer?.id) {
      supabase.from("cart_items").delete().eq("customer_id", customer.id).then(() => {});
    }
  }, [customer?.id]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => {
    const price = getEffectivePrice(i.product, i.variation);
    return sum + price * i.quantity;
  }, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems, totalPrice, loading }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
