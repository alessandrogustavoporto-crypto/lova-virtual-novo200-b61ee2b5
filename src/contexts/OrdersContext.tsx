import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { getFallbackCancelledOrderIds, setFallbackOrderCancellation } from "@/lib/orderCancellation";

export type OrderStatus = "pendente" | "pago" | "em_separacao" | "enviado" | "entregue" | "cancelado";

export const orderStatusLabels: Record<OrderStatus, string> = {
  pendente: "Pendente",
  pago: "Pago",
  em_separacao: "Em Separação",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export interface OrderItem {
  productId: string | null;
  name: string;
  quantity: number;
  price: number;
  variationId?: string | null;
  variationName?: string | null;
}

export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
}

interface OrdersContextType {
  orders: Order[];
  loading: boolean;
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<void>;
}

const OrdersContext = createContext<OrdersContextType | undefined>(undefined);

export const OrdersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    const { data: ordersData, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });

    if (!error && ordersData) {
      // Buscar telefones dos clientes em lote
      const customerIds = Array.from(
        new Set((ordersData as any[]).map((o) => o.customer_id).filter(Boolean))
      );
      const phoneMap = new Map<string, string | null>();
      if (customerIds.length > 0) {
        const { data: customersData } = await supabase
          .from("customers")
          .select("id, phone")
          .in("id", customerIds);
        (customersData || []).forEach((c: any) => phoneMap.set(c.id, c.phone));
      }

      const cancelledOrderIds = await getFallbackCancelledOrderIds((ordersData as any[]).map((o) => o.id));

      const mapped: Order[] = ordersData.map((o: any) => ({
        id: o.id,
        customerName: o.customer_name,
        customerEmail: o.customer_email,
        customerPhone: o.customer_id ? phoneMap.get(o.customer_id) ?? null : null,
        total: Number(o.total),
        status: cancelledOrderIds.has(o.id) ? "cancelado" : (o.status as OrderStatus),
        createdAt: o.created_at,
        items: (o.order_items || []).map((item: any) => ({
          productId: item.product_id,
          name: item.product_name,
          quantity: item.quantity,
          price: Number(item.unit_price),
          variationId: item.variation_id ?? null,
          variationName: item.variation_name ?? null,
        })),
      }));
      setOrders(mapped);
    }
    setLoading(false);
  }, []);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleFetch = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchOrders();
    }, 300);
  }, [fetchOrders]);

  useEffect(() => {
    fetchOrders();

    const channel = supabase
      .channel("orders-admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        scheduleFetch();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => {
        scheduleFetch();
      })
      .subscribe();

    // Polling de fallback a cada 10s — só roda se for admin e a aba estiver visível.
    const pollInterval = setInterval(async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;
      if (!userId) return;
      const { data: roleRow } = await supabase
        .from("user_roles" as any)
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      if (roleRow) fetchOrders();
    }, 10000);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, [fetchOrders, scheduleFetch]);

  const updateOrderStatus = useCallback(async (id: string, status: OrderStatus) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) {
      if (status === "cancelado" && /invalid input value for enum/i.test(error.message)) {
        await setFallbackOrderCancellation(id, true);
        await fetchOrders();
        return;
      }
      console.error("[updateOrderStatus] erro:", error);
      throw error;
    }
    if (status !== "cancelado") {
      await setFallbackOrderCancellation(id, false);
    }
    await fetchOrders();
  }, [fetchOrders]);

  return (
    <OrdersContext.Provider value={{ orders, loading, updateOrderStatus }}>
      {children}
    </OrdersContext.Provider>
  );
};

export const useOrders = () => {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error("useOrders must be used within OrdersProvider");
  return ctx;
};
