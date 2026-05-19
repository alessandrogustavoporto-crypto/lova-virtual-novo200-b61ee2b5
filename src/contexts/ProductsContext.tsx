import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { categoryLabels } from "@/data/products";
import type { ProductVariation } from "@/data/products";

// Re-export types for backward compatibility
export type Product = Tables<"products"> & {
  // Map DB snake_case to camelCase for existing components
  promoPrice?: number | null;
  promoExpiry?: string | null;
  anvisaCode?: string | null;
  inStock: boolean;
  expiryDate?: string | null;
  subtitle?: string | null;
  has_variations?: boolean;
  variations?: ProductVariation[];
  stock?: number | null;
  cost?: number | null;
};

export type Category = string;
export type { ProductVariation } from "@/data/products";

function mapRow(row: Tables<"products"> & { has_variations?: boolean; subtitle?: string | null; stock?: number | null; cost?: number | null }): Product {
  return {
    ...row,
    promoPrice: row.promo_price,
    promoExpiry: row.promo_expiry,
    anvisaCode: row.anvisa_code,
    inStock: row.in_stock,
    expiryDate: row.expiry_date,
    subtitle: (row as any).subtitle ?? null,
    has_variations: (row as any).has_variations ?? false,
    stock: (row as any).stock ?? null,
    cost: (row as any).cost ?? null,
    variations: [],
  };
}

export interface VariationInput {
  id?: string;
  name: string;
  price?: number | null;
  promo_price?: number | null;
  sku?: string | null;
  in_stock: boolean;
  display_order?: number;
}

interface ProductsContextType {
  products: Product[];
  loading: boolean;
  addProduct: (product: any) => Promise<void>;
  updateProduct: (id: string, product: any) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const ProductsContext = createContext<ProductsContextType | undefined>(undefined);

export const ProductsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProducts = useCallback(async () => {
    // Auto-expire promotions whose expiry date has passed
    const today = new Date().toISOString().split("T")[0];
    await supabase
      .from("products")
      .update({ promo_price: null, promo_expiry: null } as any)
      .lt("promo_expiry", today)
      .not("promo_price", "is", null);

    // Paginate to bypass Supabase's default 1000-row limit
    const PAGE_SIZE = 1000;
    const fetchAllProducts = async () => {
      const all: any[] = [];
      for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false })
          .range(from, from + PAGE_SIZE - 1);
        if (error || !data) break;
        all.push(...data);
        if (data.length < PAGE_SIZE) break;
      }
      return all;
    };
    const fetchAllVariations = async () => {
      const all: any[] = [];
      for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await (supabase.from("product_variations" as any) as any)
          .select("*")
          .order("display_order", { ascending: true })
          .range(from, from + PAGE_SIZE - 1);
        if (error || !data) break;
        all.push(...data);
        if (data.length < PAGE_SIZE) break;
      }
      return all;
    };
    const [prodData, varData] = await Promise.all([fetchAllProducts(), fetchAllVariations()]);

    if (prodData) {
      const variationsByProduct = new Map<string, ProductVariation[]>();
      (varData || []).forEach((v: any) => {
        const arr = variationsByProduct.get(v.product_id) || [];
        arr.push({
          id: v.id,
          product_id: v.product_id,
          name: v.name,
          price: v.price,
          promo_price: v.promo_price,
          sku: v.sku,
          in_stock: v.in_stock,
          display_order: v.display_order,
        });
        variationsByProduct.set(v.product_id, arr);
      });

      const mapped = prodData.map((p: any) => {
        const m = mapRow(p);
        m.variations = variationsByProduct.get(p.id) || [];
        return m;
      });
      setProducts(mapped);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const syncVariations = useCallback(async (productId: string, variations: VariationInput[] | undefined) => {
    if (!variations) return;

    // Fetch existing
    const { data: existing } = await supabase
      .from("product_variations" as any)
      .select("id")
      .eq("product_id", productId) as any;

    const existingIds = new Set((existing || []).map((e: any) => e.id));
    const incomingIds = new Set(variations.filter((v) => v.id).map((v) => v.id!));

    // Delete removed
    const toDelete = [...existingIds].filter((id) => !incomingIds.has(id as string));
    if (toDelete.length > 0) {
      await supabase.from("product_variations" as any).delete().in("id", toDelete);
    }

    // Upsert remaining
    for (let i = 0; i < variations.length; i++) {
      const v = variations[i];
      const payload: any = {
        product_id: productId,
        name: v.name,
        price: v.price ?? null,
        promo_price: v.promo_price ?? null,
        sku: v.sku ?? null,
        in_stock: v.in_stock,
        display_order: v.display_order ?? i,
      };
      if (v.id) {
        await supabase.from("product_variations" as any).update(payload).eq("id", v.id);
      } else {
        await supabase.from("product_variations" as any).insert(payload);
      }
    }
  }, []);

  const addProduct = useCallback(async (product: any) => {
    const insert: TablesInsert<"products"> & { has_variations?: boolean; subtitle?: string | null } = {
      name: product.name,
      description: product.description,
      price: product.price,
      promo_price: product.promoPrice || null,
      promo_expiry: product.promoExpiry || null,
      category: product.category,
      brand: product.brand,
      anvisa_code: product.anvisaCode || null,
      cost: product.cost ?? null,
      barcode: product.barcode || null,
      in_stock: product.inStock,
      images: product.images,
      has_variations: !!product.has_variations,
      subtitle: product.subtitle || null,
      stock: product.stock ?? null,
    } as any;
    const { data, error } = await supabase.from("products").insert(insert as any).select().single();
    if (!error && data && product.has_variations) {
      await syncVariations(data.id, product.variations);
    }
    if (!error) await fetchProducts();
  }, [fetchProducts, syncVariations]);

  const updateProduct = useCallback(async (id: string, data: any) => {
    const update: TablesUpdate<"products"> & { has_variations?: boolean } = {} as any;
    if (data.name !== undefined) update.name = data.name;
    if (data.description !== undefined) update.description = data.description;
    if (data.price !== undefined) update.price = data.price;
    if (data.promoPrice !== undefined) update.promo_price = data.promoPrice ?? null;
    if (data.promoExpiry !== undefined) update.promo_expiry = data.promoExpiry ?? null;
    if (data.category !== undefined) update.category = data.category;
    if (data.brand !== undefined) update.brand = data.brand;
    if (data.anvisaCode !== undefined) update.anvisa_code = data.anvisaCode || null;
    if (data.cost !== undefined) (update as any).cost = data.cost ?? null;
    if (data.barcode !== undefined) (update as any).barcode = data.barcode || null;
    if (data.inStock !== undefined) update.in_stock = data.inStock;
    if (data.images !== undefined) update.images = data.images;
    if (data.has_variations !== undefined) (update as any).has_variations = !!data.has_variations;
    if (data.subtitle !== undefined) (update as any).subtitle = data.subtitle || null;
    if (data.stock !== undefined) (update as any).stock = data.stock ?? null;

    const { error } = await supabase.from("products").update(update as any).eq("id", id);

    if (!error && data.has_variations !== undefined) {
      if (data.has_variations) {
        await syncVariations(id, data.variations);
      } else {
        // Variations turned off → remove all
        await supabase.from("product_variations" as any).delete().eq("product_id", id);
      }
    }

    if (!error) await fetchProducts();
  }, [fetchProducts, syncVariations]);

  const deleteProduct = useCallback(async (id: string) => {
    // Remove variações primeiro (caso a FK não tenha CASCADE no banco externo)
    await supabase.from("product_variations" as any).delete().eq("product_id", id);
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      console.error("[deleteProduct] erro:", error);
      throw error;
    }
    await fetchProducts();
  }, [fetchProducts]);

  return (
    <ProductsContext.Provider value={{ products, loading, addProduct, updateProduct, deleteProduct, refresh: fetchProducts }}>
      {children}
    </ProductsContext.Provider>
  );
};

export const useProducts = () => {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error("useProducts must be used within ProductsProvider");
  return ctx;
};
