import { useState, useEffect } from "react";
import { useProducts } from "@/contexts/ProductsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash2, Search, Eye, EyeOff } from "lucide-react";
import type { Product } from "@/contexts/ProductsContext";
import ProductFormDialog from "@/components/admin/ProductFormDialog";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { logAdminAction } from "@/lib/adminLog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { normalizeText } from "@/lib/utils";

const PAGE_SIZE = 25;

export default function AdminProducts() {
  const { products, deleteProduct, refresh } = useProducts();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [categoryList, setCategoryList] = useState<{ key: string; label: string }[]>([]);
  const [brandList, setBrandList] = useState<{ id: string; name: string }[]>([]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    supabase.from("categories").select("key, label").order("display_order").then(({ data }) => {
      if (data) {
        const map: Record<string, string> = {};
        data.forEach((c) => { map[c.key] = c.label; });
        setCategoryMap(map);
        setCategoryList(data);
      }
    });
    supabase.from("brands").select("id, name").order("display_order").order("name").then(({ data }) => {
      if (data) setBrandList(data as any);
    });
  }, []);

  const filtered = products.filter((p) => {
    const q = normalizeText(search);
    const selectedBrand = normalizeText(brandFilter);
    const matchesSearch =
      normalizeText(p.name).includes(q) ||
      normalizeText(p.brand).includes(q) ||
      normalizeText(p.description ?? "").includes(q) ||
      normalizeText(((p as any).barcode ?? "").toString()).includes(q);
    const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;
    const matchesBrand = brandFilter === "all" || normalizeText(p.brand) === selectedBrand;
    return matchesSearch && matchesCategory && matchesBrand;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, categoryFilter, brandFilter]);

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  const handleAdd = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const prod = products.find((p) => p.id === deleteId);
    const id = deleteId;
    setDeleteId(null);
    try {
      await deleteProduct(id);
      logAdminAction({
        action: "delete",
        entity: "produto",
        entity_id: id,
        description: `Excluiu produto "${prod?.name ?? id}"`,
      });
      toast.success("Produto excluído com sucesso");
    } catch (err: any) {
      const msg = err?.message || "";
      if (err?.code === "23503" || /foreign key|violates/i.test(msg)) {
        toast.error(
          "Não foi possível excluir: este produto está vinculado a pedidos existentes. Execute a migração SQL para permitir exclusão (ON DELETE SET NULL em order_items)."
        );
      } else {
        toast.error(`Erro ao excluir produto: ${msg || "erro desconhecido"}`);
      }
    }
  };

  const toggleVisibility = async (product: Product) => {
    const newVisible = !(product as any).visible;
    const { error } = await supabase.from("products").update({ visible: newVisible } as any).eq("id", product.id);
    if (!error) {
      logAdminAction({
        action: "update",
        entity: "produto",
        entity_id: product.id,
        description: `${newVisible ? "Tornou visível" : "Ocultou"} o produto "${product.name}"`,
      });
      toast.success(newVisible ? "Produto visível no site" : "Produto ocultado do site");
      await refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Produtos</h2>
        <Button onClick={handleAdd}>
          <Plus className="mr-2 h-4 w-4" /> Novo Produto
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, marca, descrição ou código de barras..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Todas as categorias" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as categorias</SelectItem>
            {categoryList.map((c) => (
              <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={brandFilter} onValueChange={setBrandFilter}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Todas as marcas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as marcas</SelectItem>
            {brandList.map((b) => (
              <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(categoryFilter !== "all" || brandFilter !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setCategoryFilter("all"); setBrandFilter("all"); }}>
            Limpar
          </Button>
        )}
      </div>

      <div className="rounded-lg border bg-card text-xs">
        <Table className="table-fixed w-full">
          <TableHeader>
            <TableRow className="h-8">
              <TableHead className="py-1 w-[34%]">Produto</TableHead>
              <TableHead className="py-1 w-[15%]">Categoria</TableHead>
              <TableHead className="py-1 w-[10%]">Preço</TableHead>
              <TableHead className="py-1 w-[11%]">Promoção</TableHead>
              <TableHead className="py-1 w-[11%]">Estoque</TableHead>
              <TableHead className="py-1 w-[8%]">Visível</TableHead>
              <TableHead className="py-1 w-[11%] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.map((p) => {
              const isVisible = (p as any).visible !== false;
              return (
                <TableRow key={p.id} className={`h-9 ${!isVisible ? "opacity-50" : ""}`}>
                  <TableCell className="py-1">
                    <div className="leading-tight min-w-0">
                      <p className="font-medium text-xs flex items-center gap-2 min-w-0">
                        <span className="truncate" title={p.name}>{p.name}</span>
                        {p.has_variations && (p.variations?.length ?? 0) > 0 && (
                          <Badge variant="outline" className="shrink-0 text-[9px] px-1 py-0 font-normal">
                            {p.variations!.length} var.
                          </Badge>
                        )}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">{p.brand}</p>
                    </div>
                  </TableCell>
                  <TableCell className="py-1">
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 max-w-full truncate inline-block align-middle">{categoryMap[p.category] || p.category}</Badge>
                  </TableCell>
                  <TableCell className="py-1 whitespace-nowrap">R$ {p.price.toFixed(2)}</TableCell>
                  <TableCell className="py-1">
                    {p.promoPrice ? (
                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0 whitespace-nowrap">R$ {p.promoPrice.toFixed(2)}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="py-1">
                    <Badge variant={p.inStock ? "default" : "outline"} className="text-[10px] px-1.5 py-0 whitespace-nowrap">
                      {p.inStock ? "Disponível" : "Esgotado"}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleVisibility(p)} title={isVisible ? "Ocultar do site" : "Mostrar no site"}>
                      {isVisible ? <Eye className="h-3.5 w-3.5 text-green-600" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
                    </Button>
                  </TableCell>
                  <TableCell className="py-1 text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(p)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteId(p.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  Nenhum produto encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <p className="text-muted-foreground">
            Exibindo {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} de {filtered.length}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-7 px-2" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
              Anterior
            </Button>
            {(() => {
              const WINDOW = 20;
              const start = Math.min(
                Math.max(1, currentPage - Math.floor(WINDOW / 2)),
                Math.max(1, totalPages - WINDOW + 1),
              );
              const end = Math.min(totalPages, start + WINDOW - 1);
              return Array.from({ length: end - start + 1 }, (_, i) => start + i).map((n) => (
                <Button
                  key={n}
                  variant={n === currentPage ? "default" : "outline"}
                  size="sm"
                  className="h-7 w-7 p-0"
                  onClick={() => setPage(n)}
                >
                  {n}
                </Button>
              ));
            })()}
            <Button variant="outline" size="sm" className="h-7 px-2" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
              Próxima
            </Button>
          </div>
        </div>
      )}

      <ProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        product={editingProduct}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir produto?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O produto será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
