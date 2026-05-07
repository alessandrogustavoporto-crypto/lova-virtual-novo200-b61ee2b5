import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Cancels expired promotions by clearing promo_price and promo_expiry
 * for any product whose promo_expiry is before today.
 */
export async function expireOldPromotions(): Promise<number> {
  const today = new Date().toISOString().split("T")[0];

  const { data, error } = await supabase
    .from("products")
    .update({ promo_price: null, promo_expiry: null } as any)
    .lt("promo_expiry", today)
    .not("promo_price", "is", null)
    .select("id");

  if (error) {
    console.error("Failed to expire promotions:", error);
    return 0;
  }
  return data?.length ?? 0;
}

export function useExpirePromotions(onExpired?: (count: number) => void) {
  useEffect(() => {
    expireOldPromotions().then((count) => {
      if (count > 0) onExpired?.(count);
    });
  }, []);
}
