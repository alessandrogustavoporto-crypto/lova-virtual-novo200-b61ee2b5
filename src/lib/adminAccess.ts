import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export const ADMIN_LEVELS = ["master", "pro", "vendedor"] as const;
export type AdminLevel = (typeof ADMIN_LEVELS)[number];

export const ADMIN_TABS: { key: string; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "produtos", label: "Produtos" },
  { key: "pedidos", label: "Pedidos" },
  { key: "banners", label: "Banners" },
  { key: "mini-banners", label: "Mini Banners" },
  { key: "categorias", label: "Categorias" },
  { key: "marcas", label: "Marcas" },
  { key: "promocoes", label: "Promoções Ativas" },
  { key: "clientes", label: "Clientes" },
  { key: "manutencao", label: "Manutenção" },
  { key: "estoque", label: "Estoque" },
  { key: "caixa", label: "Caixa" },
  { key: "usuarios", label: "Usuários" },
  { key: "logs", label: "Logs" },
  { key: "financeiro", label: "Financeiro" },
  { key: "permissoes", label: "Permissões" },
  { key: "precos", label: "Verificar Preços" },
  { key: "pdv", label: "PDV" },
];

const ALL_KEYS = ADMIN_TABS.map((t) => t.key);

export function useAdminAccess() {
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState<AdminLevel | null>(null);
  const [allowed, setAllowed] = useState<Set<string>>(new Set(ALL_KEYS));

  const reload = useCallback(async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      setLevel(null);
      setAllowed(new Set());
      setLoading(false);
      return;
    }
    const { data: row } = await (supabase as any)
      .from("user_roles")
      .select("admin_level")
      .eq("user_id", session.user.id)
      .eq("role", "admin")
      .maybeSingle();
    const lvl = (row?.admin_level as AdminLevel) || "master";
    setLevel(lvl);

    const { data: perms } = await (supabase as any)
      .from("admin_role_permissions")
      .select("tab_key")
      .eq("level", lvl);

    if (perms && perms.length > 0) {
      setAllowed(new Set(perms.map((p: any) => p.tab_key)));
    } else {
      // Fallback: master sem dados ainda → libera tudo; outros níveis ficam vazios
      setAllowed(lvl === "master" ? new Set(ALL_KEYS) : new Set());
    }
    setLoading(false);
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { loading, level, allowed, reload };
}
