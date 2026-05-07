import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { logAdminAction } from "@/lib/adminLog";

interface CategoryRow {
  id: string;
  key: string;
  label: string;
  icon: string;
  active: boolean;
  display_order: number;
}

const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

export default function AdminCategories() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [form, setForm] = useState({ label: "", active: true });

  const fetchCategories = async () => {
    const { data } = await supabase.from("categories").select("*").order("display_order");
    if (data) setCategories(data);
    setLoading(false);
  };

  useEffect(() => { fetchCategories(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ label: "", active: true });
    setDialogOpen(true);
  };

  const openEdit = (cat: CategoryRow) => {
    setEditing(cat);
    setForm({ label: cat.label, active: cat.active });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.label.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }

    if (editing) {
      const { error } = await supabase.from("categories").update({
        label: form.label.trim(),
        active: form.active,
      }).eq("id", editing.id);
      if (error) { toast.error("Erro ao atualizar"); return; }
      logAdminAction({ action: "update", entity: "categoria", entity_id: editing.id, description: `Categoria atualizada: ${form.label.trim()}` });
      toast.success("Categoria atualizada!");
    } else {
      const baseKey = slugify(form.label) || "categoria";
      const maxOrder = categories.length > 0 ? Math.max(...categories.map(c => c.display_order)) : 0;

      let key = baseKey;
      let suffix = 2;
      let inserted = false;
      let lastError: any = null;

      while (!inserted && suffix < 100) {
        const { error } = await supabase.from("categories").insert({
          key,
          label: form.label.trim(),
          active: form.active,
          display_order: maxOrder + 1,
        });
        if (!error) { inserted = true; break; }
        if (error.code === "23505") {
          key = `${baseKey}_${suffix++}`;
          continue;
        }
        lastError = error;
        break;
      }

      if (!inserted) {
        toast.error(lastError ? "Erro ao criar categoria" : "Não foi possível gerar uma chave única");
        return;
      }
      logAdminAction({ action: "create", entity: "categoria", description: `Categoria criada: ${form.label.trim()}` });
      toast.success("Categoria criada!");
    }
    setDialogOpen(false);
    fetchCategories();
  };

  const handleDelete = async (cat: CategoryRow) => {
    if (!confirm(`Excluir a categoria "${cat.label}"?`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", cat.id);
    if (error) { toast.error("Erro ao excluir"); return; }
    logAdminAction({ action: "delete", entity: "categoria", entity_id: cat.id, description: `Categoria excluída: ${cat.label}` });
    toast.success("Categoria excluída!");
    fetchCategories();
  };

  const handleToggleActive = async (cat: CategoryRow) => {
    await supabase.from("categories").update({ active: !cat.active }).eq("id", cat.id);
    logAdminAction({ action: "status_change", entity: "categoria", entity_id: cat.id, description: `Categoria "${cat.label}" ${!cat.active ? "ativada" : "desativada"}` });
    fetchCategories();
  };

  if (loading) return <p className="p-6 text-muted-foreground">Carregando...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Categorias</h1>
        <Button onClick={openNew} className="gap-2">
          <Plus className="h-4 w-4" /> Nova Categoria
        </Button>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 h-9 items-center border-b text-sm font-medium text-muted-foreground">
          <span>Nome</span>
          <span>Ordem</span>
          <span>Ativa</span>
          <span className="text-right">Ações</span>
        </div>
        {categories.map((cat) => (
          <div key={cat.id} className={`grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 h-10 border-b last:border-0 items-center text-sm ${!cat.active ? "opacity-50" : ""}`}>
            <span className="font-medium text-foreground">{cat.label}</span>
            <span className="text-muted-foreground">{cat.display_order}</span>
            <Switch checked={cat.active} onCheckedChange={() => handleToggleActive(cat)} />
            <div className="flex gap-1 justify-end">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(cat)}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(cat)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
        {categories.length === 0 && (
          <p className="p-6 text-center text-muted-foreground">Nenhuma categoria cadastrada.</p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nome de exibição</label>
              <Input
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="ex: Material de Consumo"
              />
              {!editing && (
                <p className="text-xs text-muted-foreground mt-1">
                  O identificador interno será gerado automaticamente a partir do nome.
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium">Ativa</label>
              <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave}>{editing ? "Salvar" : "Criar"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
