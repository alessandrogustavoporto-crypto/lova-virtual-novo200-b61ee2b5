import { useMemo, useState } from "react";
import { useProducts } from "@/contexts/ProductsContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Printer, Save, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { normalizeText } from "@/lib/utils";
import { logAdminAction } from "@/lib/adminLog";

const BRL = (v: number | null | undefined) =>
  (Number(v ?? 0)).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function AdminInventory() {
  const { products, refresh } = useProducts();
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "zero" | "ok" | "unset">("all");
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [costEdits, setCostEdits] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  const brands = useMemo(() => {
    const s = new Set<string>();
    products.forEach((p) => p.brand && s.add(p.brand));
    return Array.from(s).sort();
  }, [products]);

  const filtered = useMemo(() => {
    const q = normalizeText(search.trim());
    return products
      .filter((p) => {
        if (brandFilter !== "all" && p.brand !== brandFilter) return false;
        const stock = (p as any).stock as number | null;
        if (stockFilter === "zero" && !(stock === 0)) return false;
        if (stockFilter === "low" && !(stock != null && stock > 0 && stock <= 5)) return false;
        if (stockFilter === "ok" && !(stock != null && stock > 5)) return false;
        if (stockFilter === "unset" && stock != null) return false;
        if (!q) return true;
        return (
          normalizeText(p.name).includes(q) ||
          normalizeText(p.brand || "").includes(q) ||
          normalizeText((p as any).barcode || "").includes(q) ||
          normalizeText(p.anvisaCode || "").includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, search, brandFilter, stockFilter]);

  const totals = useMemo(() => {
    let qty = 0;
    let costValue = 0;
    let priceValue = 0;
    filtered.forEach((p) => {
      const s = ((p as any).stock as number | null) ?? 0;
      qty += s;
      costValue += s * Number((p as any).cost ?? 0);
      priceValue += s * Number(p.price ?? 0);
    });
    return { qty, costValue, priceValue, count: filtered.length };
  }, [filtered]);

  const handleSave = async (id: string) => {
    const rawStock = edits[id];
    const rawCost = costEdits[id];
    if (rawStock === undefined && rawCost === undefined) return;

    const update: any = {};
    let stockNum: number | null | undefined;
    let costNum: number | null | undefined;

    if (rawStock !== undefined) {
      stockNum = rawStock === "" ? null : Number(rawStock);
      if (stockNum != null && (!Number.isFinite(stockNum) || stockNum < 0)) {
        toast.error("Quantidade inválida");
        return;
      }
      update.stock = stockNum;
    }
    if (rawCost !== undefined) {
      const normalized = rawCost.replace(",", ".");
      costNum = normalized === "" ? null : Number(normalized);
      if (costNum != null && (!Number.isFinite(costNum) || costNum < 0)) {
        toast.error("Custo inválido");
        return;
      }
      update.cost = costNum;
    }

    setSaving((s) => ({ ...s, [id]: true }));
    const { error } = await supabase.from("products").update(update).eq("id", id);
    setSaving((s) => ({ ...s, [id]: false }));
    if (error) {
      toast.error("Erro ao salvar: " + error.message);
      return;
    }
    const parts: string[] = [];
    if (rawStock !== undefined) parts.push(`estoque=${stockNum ?? "—"}`);
    if (rawCost !== undefined) parts.push(`custo=${costNum ?? "—"}`);
    logAdminAction({
      action: "update",
      entity: "produto",
      entity_id: id,
      description: `Inventário alterado (${parts.join(", ")})`,
    });
    setEdits((e) => { const n = { ...e }; delete n[id]; return n; });
    setCostEdits((e) => { const n = { ...e }; delete n[id]; return n; });
    toast.success("Atualizado");
    refresh();
  };

  const handlePrintAll = () => window.print();

  const handlePrintRow = (id: string) => {
    const p = filtered.find((x) => x.id === id);
    if (!p) return;
    const win = window.open("", "_blank", "width=600,height=700");
    if (!win) return;
    const stock = ((p as any).stock as number | null) ?? 0;
    const cost = Number((p as any).cost ?? 0);
    win.document.write(`<!doctype html><html><head><title>Inventário - ${p.name}</title>
      <style>body{font-family:Arial;padding:24px;color:#111}h1{margin:0 0 16px;font-size:18px}table{width:100%;border-collapse:collapse;margin-top:12px}td,th{border:1px solid #ddd;padding:6px 8px;font-size:13px;text-align:left}</style>
      </head><body>
      <h1>Inventário do Produto</h1>
      <table>
        <tr><th>Produto</th><td>${p.name}</td></tr>
        <tr><th>Marca</th><td>${p.brand || "-"}</td></tr>
        <tr><th>Código Barras</th><td>${(p as any).barcode || "-"}</td></tr>
        <tr><th>ANVISA</th><td>${p.anvisaCode || "-"}</td></tr>
        <tr><th>Estoque</th><td>${stock}</td></tr>
        <tr><th>Custo Unit.</th><td>${BRL(cost)}</td></tr>
        <tr><th>Preço Venda</th><td>${BRL(p.price)}</td></tr>
        <tr><th>Valor em Estoque (custo)</th><td>${BRL(stock * cost)}</td></tr>
      </table>
      <p style="margin-top:16px;font-size:11px;color:#666">Emitido em ${new Date().toLocaleString("pt-BR")}</p>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 200);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Package className="h-6 w-6 text-primary" /> Estoque / Inventário
          </h1>
          <p className="text-sm text-muted-foreground">
            Controle de quantidade, custos e geração de inventário.
          </p>
        </div>
        <Button onClick={handlePrintAll} variant="outline" size="sm">
          <Printer className="h-4 w-4 mr-2" /> Imprimir inventário geral
        </Button>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, marca, código de barras ou ANVISA..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">Todas as marcas</option>
          {brands.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as any)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">Todos</option>
          <option value="zero">Zerado (0)</option>
          <option value="low">Baixo (1-5)</option>
          <option value="ok">Normal ({">"}5)</option>
          <option value="unset">Sem controle</option>
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Itens listados</p>
          <p className="text-xl font-bold">{totals.count}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Qtd. total em estoque</p>
          <p className="text-xl font-bold">{totals.qty}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Valor em estoque (custo)</p>
          <p className="text-xl font-bold">{BRL(totals.costValue)}</p>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs text-muted-foreground">Valor em estoque (venda)</p>
          <p className="text-xl font-bold">{BRL(totals.priceValue)}</p>
        </div>
      </div>

      <div className="rounded-lg border bg-card print:border-0">
        <div className="hidden print:block p-4">
          <h2 className="text-lg font-bold">Inventário Geral</h2>
          <p className="text-xs text-muted-foreground">
            Emitido em {new Date().toLocaleString("pt-BR")} — {totals.count} itens, qtd {totals.qty},
            custo total {BRL(totals.costValue)}
          </p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produto</TableHead>
              <TableHead>Marca</TableHead>
              <TableHead className="text-right">Custo</TableHead>
              <TableHead className="text-right">Preço</TableHead>
              <TableHead className="text-right">Estoque</TableHead>
              <TableHead className="text-right">Valor (custo)</TableHead>
              <TableHead className="print:hidden">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                  Nenhum produto encontrado.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((p) => {
              const stock = ((p as any).stock as number | null);
              const cost = Number((p as any).cost ?? 0);
              const editVal = edits[p.id];
              const costEditVal = costEdits[p.id];
              const display = editVal !== undefined ? editVal : (stock != null ? String(stock) : "");
              const costDisplay = costEditVal !== undefined ? costEditVal : ((p as any).cost != null ? String((p as any).cost) : "");
              const dirty = editVal !== undefined || costEditVal !== undefined;
              return (
                <TableRow key={p.id}>
                  <TableCell className="font-medium max-w-[320px]">
                    <div className="truncate">{p.name}</div>
                    {(p as any).barcode && (
                      <div className="text-[10px] text-muted-foreground">EAN: {(p as any).barcode}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">{p.brand}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={costDisplay}
                      placeholder="—"
                      onChange={(e) =>
                        setCostEdits((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      className="h-8 w-24 text-right ml-auto print:border-0 print:h-auto print:p-0"
                    />
                  </TableCell>
                  <TableCell className="text-right text-xs">{BRL(p.price)}</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={display}
                      placeholder="—"
                      onChange={(e) =>
                        setEdits((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      className="h-8 w-20 text-right ml-auto print:border-0 print:h-auto print:p-0"
                    />
                  </TableCell>
                  <TableCell className="text-right text-xs">
                    {BRL((stock ?? 0) * cost)}
                  </TableCell>
                  <TableCell className="print:hidden">
                    <div className="flex items-center gap-1 justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        disabled={editVal === undefined || saving[p.id]}
                        onClick={() => handleSave(p.id)}
                      >
                        <Save className="h-3.5 w-3.5 mr-1" />
                        Salvar
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        title="Imprimir inventário do produto"
                        onClick={() => handlePrintRow(p.id)}
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
