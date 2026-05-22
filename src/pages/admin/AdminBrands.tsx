import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { logAdminAction } from "@/lib/adminLog";

interface Brand {
  id: string;
  name: string;
  active: boolean;
  display_order: number;
  product_count?: number;
}

export default function AdminBrands() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [name, setName] = useState("");
  const [order, setOrder] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = async () => {
    const { data: brandsData } = await supabase.from("brands" as any).select("*").order("display_order").order("name");
    // Paginar para evitar o limite de 1000 linhas
    const PAGE = 1000;
    const allProducts: any[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("products" as any)
        .select("brand")
        .not("brand", "is", null)
        .range(from, from + PAGE - 1);
      if (error || !data || data.length === 0) break;
      allProducts.push(...data);
      if (data.length < PAGE) break;
    }
    const countMap = new Map<string, number>();
    for (const row of allProducts) {
      const key = String(row.brand ?? "").trim().toLowerCase();
      if (!key) continue;
      countMap.set(key, (countMap.get(key) ?? 0) + 1);
    }
    if (brandsData) {
      const merged = (brandsData as any[]).map((b: any) => ({
        ...b,
        product_count: countMap.get(String(b.name ?? "").trim().toLowerCase()) ?? 0,
      }));
      setBrands(merged as any);
    }
  };


  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setName(""); setOrder(0); setOpen(true); };
  const openEdit = (b: Brand) => { setEditing(b); setName(b.name); setOrder(b.display_order); setOpen(true); };

  const save = async () => {
    if (!name.trim()) { toast.error("Informe o nome"); return; }
    if (editing) {
      const { error } = await supabase.from("brands" as any).update({ name: name.trim(), display_order: order } as any).eq("id", editing.id);
      if (error) { toast.error(error.message); return; }
      logAdminAction({ action: "update", entity: "marca", entity_id: editing.id, description: `Marca atualizada: ${name.trim()}` });
      toast.success("Marca atualizada");
    } else {
      const { data: inserted, error } = await supabase.from("brands" as any).insert({ name: name.trim(), display_order: order } as any).select().single();
      if (error) { toast.error(error.message.includes("duplicate") ? "Marca já existe" : error.message); return; }
      logAdminAction({ action: "create", entity: "marca", entity_id: (inserted as any)?.id ?? null, description: `Marca cadastrada: ${name.trim()}` });
      toast.success("Marca cadastrada");
    }
    setOpen(false);
    load();
  };

  const toggleActive = async (b: Brand) => {
    await supabase.from("brands" as any).update({ active: !b.active } as any).eq("id", b.id);
    logAdminAction({ action: "status_change", entity: "marca", entity_id: b.id, description: `Marca "${b.name}" ${!b.active ? "ativada" : "desativada"}` });
    load();
  };

  const remove = async () => {
    if (!deleteId) return;
    const target = brands.find((x) => x.id === deleteId);
    await supabase.from("brands" as any).delete().eq("id", deleteId);
    logAdminAction({ action: "delete", entity: "marca", entity_id: deleteId, description: `Marca excluída: ${target?.name ?? deleteId}` });
    toast.success("Marca excluída");
    setDeleteId(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Marcas</h2>
        <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" /> Nova Marca</Button>
      </div>

      <div className="rounded-lg border bg-card text-xs">
        <Table>
          <TableHeader>
            <TableRow className="h-8">
              <TableHead className="py-1">Nome</TableHead>
              <TableHead className="py-1">Ordem</TableHead>
              <TableHead className="py-1">Status</TableHead>
              <TableHead className="py-1 text-center">Qtd</TableHead>
              <TableHead className="py-1 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {brands.map((b) => (
              <TableRow key={b.id} className={`h-9 ${!b.active ? "opacity-50" : ""}`}>
                <TableCell className="py-1 font-medium text-xs">{b.name}</TableCell>
                <TableCell className="py-1">{b.display_order}</TableCell>
                <TableCell className="py-1">
                  <Badge variant={b.active ? "default" : "outline"} className="text-[10px] px-1.5 py-0">
                    {b.active ? "Ativa" : "Inativa"}
                  </Badge>
                </TableCell>
                <TableCell className="py-1 text-center text-xs text-muted-foreground">{b.product_count ?? 0}</TableCell>
                <TableCell className="py-1 text-right">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleActive(b)} title={b.active ? "Desativar" : "Ativar"}>
                    {b.active ? <Eye className="h-3.5 w-3.5 text-green-600" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(b)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteId(b.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                </TableCell>
              </TableRow>
            ))}
            {brands.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Nenhuma marca cadastrada.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar Marca" : "Nova Marca"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Dentsply" />
            </div>
            <div>
              <Label>Ordem de exibição</Label>
              <Input type="number" value={order} onChange={(e) => setOrder(Number(e.target.value))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir marca?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
