import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ADMIN_LEVELS, ADMIN_TABS, type AdminLevel } from "@/lib/adminAccess";
import { logAdminAction } from "@/lib/adminLog";
import { cn } from "@/lib/utils";

const LEVEL_LABEL: Record<AdminLevel, string> = {
  master: "Master",
  pro: "Pro",
  vendedor: "Vendedor",
};

const LEVEL_DESC: Record<AdminLevel, string> = {
  master: "Acesso total. Tipicamente o dono.",
  pro: "Gerente: pedidos, produtos, finanças.",
  vendedor: "Operacional: PDV e pedidos.",
};

export default function AdminPermissions() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<AdminLevel | null>(null);
  const [activeLevel, setActiveLevel] = useState<AdminLevel>("master");
  const [perms, setPerms] = useState<Record<AdminLevel, Set<string>>>({
    master: new Set(),
    pro: new Set(),
    vendedor: new Set(),
  });

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("admin_role_permissions")
      .select("level, tab_key");
    if (error) {
      toast({ title: "Erro ao carregar permissões", description: error.message, variant: "destructive" });
      setLoading(false);
      return;
    }
    const next: Record<AdminLevel, Set<string>> = {
      master: new Set(), pro: new Set(), vendedor: new Set(),
    };
    (data ?? []).forEach((r: any) => {
      if (next[r.level as AdminLevel]) next[r.level as AdminLevel].add(r.tab_key);
    });
    setPerms(next);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const toggle = (level: AdminLevel, tabKey: string) => {
    setPerms((prev) => {
      const set = new Set(prev[level]);
      if (set.has(tabKey)) set.delete(tabKey);
      else set.add(tabKey);
      return { ...prev, [level]: set };
    });
  };

  const save = async (level: AdminLevel) => {
    setSaving(level);
    const { error: delErr } = await (supabase as any)
      .from("admin_role_permissions")
      .delete()
      .eq("level", level);
    if (delErr) {
      setSaving(null);
      toast({ title: "Erro ao salvar", description: delErr.message, variant: "destructive" });
      return;
    }
    const rows = Array.from(perms[level]).map((tab_key) => ({ level, tab_key }));
    if (rows.length > 0) {
      const { error: insErr } = await (supabase as any)
        .from("admin_role_permissions")
        .insert(rows);
      if (insErr) {
        setSaving(null);
        toast({ title: "Erro ao salvar", description: insErr.message, variant: "destructive" });
        return;
      }
    }
    logAdminAction({
      action: "update", entity: "admin_permissions", entity_id: level,
      description: `Permissões do nível ${level} atualizadas (${rows.length} abas)`,
    });
    toast({ title: "Permissões salvas", description: `Nível ${LEVEL_LABEL[level]} atualizado.` });
    setSaving(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" /> Permissões de Acesso
        </h1>
        <p className="text-sm text-muted-foreground">
          Defina quais abas do painel cada nível de usuário pode acessar.
        </p>
      </div>

      <div className="flex gap-2 border-b">
        {ADMIN_LEVELS.map((lvl) => (
          <button
            key={lvl}
            onClick={() => setActiveLevel(lvl)}
            className={cn(
              "px-4 py-2 text-sm font-medium border-b-2 -mb-px transition",
              activeLevel === lvl
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {LEVEL_LABEL[lvl]}
          </button>
        ))}
      </div>

      <div className="rounded-lg border bg-card p-6 space-y-4">
        <div>
          <h2 className="font-semibold">Nível {LEVEL_LABEL[activeLevel]}</h2>
          <p className="text-xs text-muted-foreground">{LEVEL_DESC[activeLevel]}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {ADMIN_TABS.map((tab) => {
            const active = perms[activeLevel].has(tab.key);
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => toggle(activeLevel, tab.key)}
                className={cn(
                  "rounded-md border px-3 py-2 text-sm font-medium transition text-left",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-background hover:bg-muted border-border text-muted-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={() => save(activeLevel)} disabled={saving === activeLevel}>
            {saving === activeLevel ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Salvar permissões
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Dica: o nível <b>master</b> normalmente deve ter todas as abas marcadas.
        As alterações entram em vigor no próximo login do usuário (ou ao recarregar o painel).
      </p>
    </div>
  );
}
