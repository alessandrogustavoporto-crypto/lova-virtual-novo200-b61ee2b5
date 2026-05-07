export interface ProductVariation {
  id: string;
  product_id: string;
  name: string;
  price: number | null;
  promo_price?: number | null;
  sku?: string | null;
  in_stock: boolean;
  display_order: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  promoPrice?: number | null;
  promoExpiry?: string | null;
  category: string;
  images: string[];
  anvisaCode?: string | null;
  brand: string;
  inStock: boolean;
  expiryDate?: string | null;
  has_variations?: boolean;
  variations?: ProductVariation[];
}

// Legacy hardcoded labels - used as fallback
export const categoryLabels: Record<string, string> = {
  consumo: "Material de Consumo",
  instrumental: "Instrumental",
  equipamentos: "Equipamentos",
  ortodontia: "Ortodontia / Endodontia",
};

export const categoryIcons: Record<string, string> = {
  consumo: "🧤",
  instrumental: "🔧",
  equipamentos: "⚙️",
  ortodontia: "🦷",
};

export type Category = string;

export const mockProducts: Product[] = [];

/**
 * Returns the effective price for a product, optionally considering a selected variation.
 * Priority: variation.promo_price > variation.price > product.promoPrice > product.price
 */
export function getEffectivePrice(product: Product, variation?: ProductVariation | null): number {
  if (variation) {
    if (variation.promo_price != null) return Number(variation.promo_price);
    if (variation.price != null) return Number(variation.price);
  }
  return product.promoPrice ?? product.price;
}
