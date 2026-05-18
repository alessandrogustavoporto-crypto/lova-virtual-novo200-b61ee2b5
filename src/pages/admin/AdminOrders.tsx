import { useMemo, useState } from "react";
import { useOrders, orderStatusLabels, type OrderStatus } from "@/contexts/OrdersContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Printer, Download, MessageCircle } from "lucide-react";
import { downloadOrderPdf, printOrderPdf } from "@/lib/orderPdf";
import { logAdminAction } from "@/lib/adminLog";

const statusColors: Record<OrderStatus, string> = {
  pendente: "bg-warning/20 text-warning-foreground border-warning/40",
  pago: "bg-primary/20 text-primary border-primary/40",
  em_separacao: "bg-accent/20 text-accent border-accent/40",
  enviado: "bg-secondary text-secondary-foreground",
  entregue: "bg-success/20 text-success border-success/40",
  cancelado: "bg-destructive/20 text-destructive border-destructive/40",
};

const PAGE_SIZE = 6;

export default function AdminOrders() {
  const { orders, updateOrderStatus } = useOrders();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "todos">("todos");
  const [sellerFilter, setSellerFilter] = useState<string>("todos");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [page, setPage] = useState(1);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, status);
      logAdminAction({
        action: "status_change",
        entity: "pedido",
        entity_id: orderId,
        description: `Alterou status do pedido ${orderId} para "${orderStatusLabels[status]}"`,
      });
      toast.success(`Pedido ${orderId} atualizado para "${orderStatusLabels[status]}"`);
    } catch (e: any) {
      toast.error(`Falha ao atualizar status: ${e?.message || "erro desconhecido"}`);
    }
  };

  const sellers = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => { if (o.sellerEmail) set.add(o.sellerEmail); });
    return Array.from(set).sort();
  }, [orders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "todos" && o.status !== statusFilter) return false;
      if (sellerFilter !== "todos" && (o.sellerEmail || "") !== sellerFilter) return false;
      const created = new Date(o.createdAt).getTime();
      if (dateFrom) {
        const from = new Date(dateFrom + "T00:00:00").getTime();
        if (created < from) return false;
      }
      if (dateTo) {
        const to = new Date(dateTo + "T23:59:59").getTime();
        if (created > to) return false;
      }
      return true;
    });
  }, [orders, statusFilter, sellerFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const clearFilters = () => {
    setStatusFilter("todos");
    setSellerFilter("todos");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-foreground">Pedidos</h2>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-5">
            <div className="space-y-1.5">
              <Label className="text-xs">Status</Label>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as OrderStatus | "todos"); setPage(1); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {(Object.entries(orderStatusLabels) as [OrderStatus, string][]).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Vendedor</Label>
              <Select value={sellerFilter} onValueChange={(v) => { setSellerFilter(v); setPage(1); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {sellers.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">De</Label>
              <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Até</Label>
              <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
            </div>
            <div className="flex items-end">
              <Button variant="outline" onClick={clearFilters} className="w-full">Limpar filtros</Button>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {filtered.length} pedido(s) encontrado(s) — página {currentPage} de {totalPages}
          </p>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-8">Nenhum pedido encontrado com os filtros aplicados.</p>
        )}
        {pageItems.map((order) => (
          <Card key={order.id} className="text-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
              <div>
                <CardTitle className="text-sm">{order.id} — {order.customerName}</CardTitle>
                <p className="text-xs text-muted-foreground">{order.customerEmail}</p>
                {order.source === "pdv" && (
                  <Badge variant="secondary" className="mt-1 text-[10px]">
                    PDV{order.paymentMethod ? ` - ${order.paymentMethod}` : ""}
                  </Badge>
                )}
                {order.sellerEmail && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Vendedor: <span className="font-medium text-foreground">{order.sellerEmail}</span>
                  </p>
                )}
                <p className="text-[10px] text-muted-foreground">
                  {new Date(order.createdAt).toLocaleDateString("pt-BR", {
                    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={`${statusColors[order.status]} text-[10px]`}>
                  {orderStatusLabels[order.status]}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2"
                  title="Imprimir pedido"
                  onClick={async () => {
                    try { await printOrderPdf(order); } catch { toast.error("Falha ao gerar impressão"); }
                  }}
                >
                  <Printer className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2"
                  title="Baixar PDF do pedido"
                  onClick={async () => {
                    try {
                      await downloadOrderPdf(order);
                      toast.success("PDF gerado");
                    } catch { toast.error("Falha ao gerar PDF"); }
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                  title={order.customerPhone ? `Enviar WhatsApp para ${order.customerPhone}` : "Cliente sem telefone cadastrado"}
                  disabled={!order.customerPhone}
                  onClick={() => {
                    if (!order.customerPhone) {
                      toast.error("Cliente não possui telefone cadastrado");
                      return;
                    }
                    const digits = order.customerPhone.replace(/\D/g, "");
                    const phone = digits.startsWith("55") ? digits : `55${digits}`;
                    const itemsText = order.items
                      .map((it) => `• ${it.quantity}x ${it.name}${it.variationName ? ` (${it.variationName})` : ""}`)
                      .join("\n");
                    const total = order.total.toLocaleString("pt-BR", { minimumFractionDigits: 2 });
                    const msg =
                      `Olá ${order.customerName}, tudo bem?\n\n` +
                      `Recebemos o seu pedido *${order.id}* na Dental Müller.\n\n` +
                      `*Itens:*\n${itemsText}\n\n` +
                      `*Total:* R$ ${total}\n\n` +
                      `Qualquer dúvida estamos à disposição!`;
                    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
                  }}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                </Button>
                <Select value={order.status} onValueChange={(v) => handleStatusChange(order.id, v as OrderStatus)}>
                  <SelectTrigger className="w-[130px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.entries(orderStatusLabels) as [OrderStatus, string][]).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="h-8 text-xs">Item</TableHead>
                    <TableHead className="h-8 text-xs text-center">Qtd</TableHead>
                    <TableHead className="h-8 text-xs text-right">Preço Unit.</TableHead>
                    <TableHead className="h-8 text-xs text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell className="py-1.5 text-xs">
                        <div>{item.name}</div>
                        {item.variationName && (
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            Variação: {item.variationName}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="py-1.5 text-xs text-center">{item.quantity}</TableCell>
                      <TableCell className="py-1.5 text-xs text-right">R$ {item.price.toFixed(2)}</TableCell>
                      <TableCell className="py-1.5 text-xs text-right font-medium">
                        R$ {(item.price * item.quantity).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-2 text-right space-y-0.5">
                {(order.discount ?? 0) > 0 && (
                  <>
                    <div className="text-xs text-muted-foreground">
                      Subtotal: R$ {(order.total + (order.discount ?? 0)).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs text-destructive">
                      Desconto: - R$ {(order.discount ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </div>
                  </>
                )}
                <span className="text-sm font-bold text-foreground">
                  Total: R$ {order.total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 pt-4 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              Anterior
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Button
                key={p}
                variant={p === currentPage ? "default" : "outline"}
                size="sm"
                className="h-8 w-8 p-0 text-xs"
                onClick={() => setPage(p)}
              >
                {p}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs"
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              Próxima
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
