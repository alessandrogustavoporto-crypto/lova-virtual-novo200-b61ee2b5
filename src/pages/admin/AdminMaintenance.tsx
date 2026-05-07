import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Wrench } from "lucide-react";
import { logAdminAction } from "@/lib/adminLog";

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 16);
};

const AdminMaintenance = () => {
  const [id, setId] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from("maintenance_settings")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setId(data.id);
          setEnabled(data.enabled);
          setStartAt(toLocalInput(data.start_at));
          setEndAt(toLocalInput(data.end_at));
          setMessage(data.message || "");
        }
        setLoading(false);
      });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      enabled,
      start_at: startAt ? new Date(startAt).toISOString() : null,
      end_at: endAt ? new Date(endAt).toISOString() : null,
      message: message || null,
    };

    // Estratégia robusta:
    // 1) tenta UPDATE da linha atual com retorno; se realmente alterar, ótimo.
    // 2) se 0 linhas foram alteradas (por RLS ou linha inexistente), faz INSERT
    //    de uma nova configuração. O contexto de manutenção sempre lê a linha
    //    mais recente (order by updated_at desc), então a nova linha vence.
    let savedRow: any = null;
    let saveError: any = null;

    if (id) {
      const upd = await supabase
        .from("maintenance_settings")
        .update(payload)
        .eq("id", id)
        .select("*");
      saveError = upd.error;
      if (!upd.error && upd.data && upd.data.length > 0) {
        savedRow = upd.data[0];
      }
    }

    if (!savedRow && !saveError) {
      const ins = await supabase
        .from("maintenance_settings")
        .insert(payload)
        .select("*")
        .single();
      saveError = ins.error;
      if (ins.data) savedRow = ins.data;
    }

    setSaving(false);

    if (saveError || !savedRow) {
      toast.error(
        "Não foi possível salvar a configuração de manutenção. " +
          (saveError?.message ?? "Nenhuma linha foi alterada."),
      );
      return;
    }

    // Sincroniza o estado da tela com o que efetivamente está no banco.
    setId(savedRow.id);
    setEnabled(!!savedRow.enabled);
    setStartAt(toLocalInput(savedRow.start_at));
    setEndAt(toLocalInput(savedRow.end_at));
    setMessage(savedRow.message || "");

    logAdminAction({
      action: "update",
      entity: "manutencao",
      description: `Modo manutenção ${savedRow.enabled ? "ativado" : "desativado"}${savedRow.start_at ? ` (início ${savedRow.start_at})` : ""}${savedRow.end_at ? ` (fim ${savedRow.end_at})` : ""}`,
    });
    toast.success(
      savedRow.enabled
        ? "Modo manutenção ATIVADO e salvo."
        : "Modo manutenção DESATIVADO e salvo.",
    );
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  const isScheduled = startAt && endAt;
  const now = new Date();
  const scheduledActive =
    isScheduled && now >= new Date(startAt) && now <= new Date(endAt);
  const active = enabled || scheduledActive;

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Wrench className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Modo Manutenção</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Status atual</CardTitle>
          <CardDescription>
            {active ? (
              <span className="font-semibold text-destructive">
                🔴 Site EM MANUTENÇÃO — visitantes verão a tela de manutenção.
              </span>
            ) : (
              <span className="font-semibold text-primary">
                🟢 Site no ar normalmente.
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <Label className="text-base">Ativar manutenção agora</Label>
              <p className="text-sm text-muted-foreground">
                Quando ligado, o site fica em manutenção imediatamente, ignorando datas.
              </p>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Início agendado</Label>
              <Input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Término agendado</Label>
              <Input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Se as datas forem preenchidas, o site entra em manutenção automaticamente no período definido.
          </p>

          <div className="space-y-2">
            <Label>Mensagem exibida</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              placeholder="Estamos em manutenção. Voltaremos em breve!"
            />
          </div>

          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar configurações"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminMaintenance;
