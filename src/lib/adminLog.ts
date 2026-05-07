import { supabase } from "@/integrations/supabase/client";

export type AdminLogParams = {
  action: string;          // ex: "create", "update", "delete", "login", "status_change"
  entity: string;          // ex: "produto", "pedido", "banner"
  entity_id?: string | null;
  description?: string | null;
};

/**
 * Registra uma ação do admin na tabela `admin_logs`.
 * Falhas não bloqueiam o fluxo — apenas exibem no console.
 */
export async function logAdminAction(params: AdminLogParams): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn("[adminLog] sem usuário autenticado, log ignorado");
      return;
    }
    const payload = {
      user_id: user.id,
      user_email: user.email ?? "desconhecido",
      action: params.action,
      entity: params.entity,
      entity_id: params.entity_id ?? null,
      description: params.description ?? null,
    };
    const { error } = await (supabase as any).from("admin_logs").insert(payload);
    if (error) {
      console.error("[adminLog] erro ao inserir log:", error);
    }
  } catch (err) {
    console.error("[adminLog] exceção:", err);
  }
}
