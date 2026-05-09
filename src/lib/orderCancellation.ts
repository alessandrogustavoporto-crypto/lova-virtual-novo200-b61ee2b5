import { supabase } from "@/integrations/supabase/client";

const CANCEL_ACTION = "cancel_order";
const RESTORE_ACTION = "restore_order";

export async function getFallbackCancelledOrderIds(orderIds: string[]): Promise<Set<string>> {
  if (orderIds.length === 0) return new Set();

  try {
    const { data, error } = await (supabase as any)
      .from("admin_logs")
      .select("entity_id, action, created_at")
      .eq("entity", "pedido")
      .in("entity_id", orderIds)
      .in("action", [CANCEL_ACTION, RESTORE_ACTION])
      .order("created_at", { ascending: false });

    if (error || !data) return new Set();

    const latestByOrder = new Map<string, string>();
    for (const row of data as Array<{ entity_id: string | null; action: string }>) {
      if (row.entity_id && !latestByOrder.has(row.entity_id)) {
        latestByOrder.set(row.entity_id, row.action);
      }
    }

    return new Set(
      Array.from(latestByOrder.entries())
        .filter(([, action]) => action === CANCEL_ACTION)
        .map(([orderId]) => orderId)
    );
  } catch {
    return new Set();
  }
}

export async function setFallbackOrderCancellation(orderId: string, cancelled: boolean): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuário administrador não autenticado");

  const { error } = await (supabase as any).from("admin_logs").insert({
    user_id: user.id,
    user_email: user.email ?? "desconhecido",
    action: cancelled ? CANCEL_ACTION : RESTORE_ACTION,
    entity: "pedido",
    entity_id: orderId,
    description: cancelled
      ? `Pedido ${orderId} marcado como cancelado`
      : `Cancelamento do pedido ${orderId} removido`,
  });

  if (error) throw error;
}