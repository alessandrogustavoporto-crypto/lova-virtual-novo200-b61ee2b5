import { useState, useMemo } from "react";
import { useProducts } from "@/contexts/ProductsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pencil, Search, Ban } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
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
import type { Product } from "@/contexts/ProductsContext";
import { logAdminAction } from "@/lib/adminLog";

const PAGE_SIZE = 12;

export default function AdminPromotions() {
  const { products, updateProduct } = useProducts();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [promoPrice, setPromoPrice] = useState("");
  const [promoExpiry, setPromoExpiry] = useState("");

  const promos = useMemo(
    () => products.filter((p) => p.promoPrice != null && p.promoPrice > 0),
    [products]
  );

  const filtered = promos.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openEdit = (p: Product) => {
    setEditing(p);
    setPromoPrice(p.promoPrice?.toString() ?? "");
    setPromoExpiry(p.promoExpiry ?? "");
  };

  const handleSave = async () => {
    if (!editing) return;
    const price = parseFloat(promoPrice);
    if (isNaN(price) || price <= 0) {
      toast.error("Informe um preço promocional válido");
      return;
    }
    await updateProduct(editing.id, {
      promoPrice: price,
      promoExpiry: promoExpiry || undefined,
    });
    logAdminAction({ action: "update", entity: "promocao", entity_id: editing.id, description: `Promoção atualizada em "${editing.name}" para R$ ${price.toFixed(2)}${promoExpiry ? ` (expira ${promoExpiry})` : ""}` });
    toast.success("Promoção atualizada");
    setEditing(null);
  };

  const handleCancel = async () => {
    if (!cancelId) return;
    const target = products.find((p) => p.id === cancelId);
    await updateProduct(cancelId, { promoPrice: null as any, promoExpiry: null as any });
    logAdminAction({ action: "delete", entity: "promocao", entity_id: cancelId, description: `Promoção cancelada em "${target?.name ?? cancelId}"` });
    toast.success("Promoção cancelada");
    setCancelId(null);
  };

  const isExpired = (date?: string | null) => {
    if (!date) return false;
    return new Date(date) < new Date(new Date().toDateString());
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Promoções Ativas</h2>
        <Badge variant="secondary">{promos.length} promoções</Badge>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar promoção..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="pl-9"
        />
      </div>

      <div className="rounded-lg border bg-card text-xs">
        <Table>
          <TableHeader>
            <TableRow className="h-8">
              <TableHead className="py-1">Produto</TableHead>
              <TableHead className="py-1">Preço Original</TableHead>
              <TableHead className="py-1">Preço Promo</TableHead>
              <TableHead className="py-1">Desconto</TableHead>
              <TableHead className="py-1">Expira em</TableHead>
              <TableHead className="py-1 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.map((p) => {
              const discount = Math.round(((p.price - (p.promoPrice ?? 0)) / p.price) * 100);
              const expired = isExpired(p.promoExpiry);
              return (
                <TableRow key={p.id} className="h-9">
                  <TableCell className="py-1">
                    <div className="leading-tight">
                      <p className="font-medium text-xs">{p.name}</p>
                      <p className="text-[10px] text-muted-foreground">{p.brand}</p>
                    </div>
                  </TableCell>
                  <TableCell className="py-1 line-through text-muted-foreground">
                    R$ {p.price.toFixed(2)}
                  </TableCell>
                  <TableCell className="py-1 font-semibold text-destructive">
                    R$ {p.promoPrice?.toFixed(2)}
                  </TableCell>
                  <TableCell className="py-1">
                    <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                      -{discount}%
                    </Badge>
                  </TableCell>
                  <TableCell className="py-1">
                    {p.promoExpiry ? (
                      <span className={expired ? "text-destructive font-medium" : ""}>
                        {new Date(p.promoExpiry).toLocaleDateString("pt-BR")}
                        {expired && " (expirada)"}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Sem prazo</span>
                    )}
                  </TableCell>
                  <TableCell className="py-1 text-right">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(p)} title="Editar promoção">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCancelId(p.id)} title="Cancelar promoção">
                      <Ban className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  Nenhuma promoção ativa.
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
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <Button
                key={n}
                variant={n === currentPage ? "default" : "outline"}
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => setPage(n)}
              >
                {n}
              </Button>
            ))}
            <Button variant="outline" size="sm" className="h-7 px-2" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
              Próxima
            </Button>
          </div>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Promoção</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              {editing?.name} • Preço original: R$ {editing?.price.toFixed(2)}
            </div>
            <div className="space-y-2">
              <Label htmlFor="promo-price">Preço promocional (R$)</Label>
              <Input
                id="promo-price"
                type="number"
                step="0.01"
                min="0"
                value={promoPrice}
                onChange={(e) => setPromoPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="promo-expiry">Data de expiração</Label>
              <Input
                id="promo-expiry"
                type="date"
                value={promoExpiry}
                onChange={(e) => setPromoExpiry(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button onClick={handleSave}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!cancelId} onOpenChange={() => setCancelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar promoção?</AlertDialogTitle>
            <AlertDialogDescription>
              O preço promocional e a data de expiração serão removidos do produto. O preço normal voltará a ser exibido.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancel} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Cancelar promoção
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
