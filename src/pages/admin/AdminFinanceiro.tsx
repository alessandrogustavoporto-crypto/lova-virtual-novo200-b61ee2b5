import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { DollarSign, ShoppingCart, XCircle, TrendingUp, Users, Package, Printer, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useOrders, orderStatusLabels, type OrderStatus } from "@/contexts/OrdersContext";
import { useProducts } from "@/contexts/ProductsContext";
import { Percent } from "lucide-react";

const QUICK_RANGES = [
  { key: "today", label: "Hoje" },
  { key: "week", label: "7 dias" },
  { key: "month", label: "Este mês" },
  { key: "year", label: "Este ano" },
  { key: "all", label: "Tudo" },
] as const;

type QuickRange = typeof QUICK_RANGES[number]["key"];

const brl = (n: number) =>
  `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function AdminFinanceiro() {
  const { orders } = useOrders();
  const { products } = useProducts();
  const costByProduct = useMemo(() => {
    const m = new Map<string, { name: string; cost: number }>();
    products.forEach((p: any) => m.set(p.id, { name: p.name, cost: Number(p.cost) || 0 }));
    return m;
  }, [products]);
  const [from, setFrom] = useState<Date | undefined>();
  const [to, setTo] = useState<Date | undefined>();
  const [quick, setQuick] = useState<QuickRange>("month");

  const range = useMemo(() => {
    if (from || to) return { from, to };
    const now = new Date();
    let start: Date | undefined;
    switch (quick) {
      case "today":
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case "week":
        start = new Date(now); start.setDate(now.getDate() - 7); break;
      case "month":
        start = new Date(now.getFullYear(), now.getMonth(), 1); break;
      case "year":
        start = new Date(now.getFullYear(), 0, 1); break;
      default:
        start = undefined;
    }
    return { from: start, to: undefined as Date | undefined };
  }, [from, to, quick]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const d = new Date(o.createdAt);
      if (range.from && d < range.from) return false;
      if (range.to) {
        const end = new Date(range.to);
        end.setHours(23, 59, 59, 999);
        if (d > end) return false;
      }
      return true;
    });
  }, [orders, range]);

  const isCancelled = (s: OrderStatus | string) => s === ("cancelado" as any);
  const isPending = (s: OrderStatus | string) => s === ("pendente" as any);
  // Só considera no financeiro pedidos efetivamente pagos (exclui pendentes e cancelados)
  const validOrders = filtered.filter((o) => !isCancelled(o.status) && !isPending(o.status));
  const cancelledOrders = filtered.filter((o) => isCancelled(o.status));

  const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
  const ticketMedio = validOrders.length ? totalRevenue / validOrders.length : 0;

  const byStatus = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    filtered.forEach((o) => {
      const cur = map.get(o.status) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += o.total;
      map.set(o.status, cur);
    });
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [filtered]);

  const topCustomers = useMemo(() => {
    const map = new Map<string, { name: string; email: string; orders: number; total: number }>();
    validOrders.forEach((o) => {
      const key = o.customerEmail || o.customerName;
      const cur = map.get(key) || { name: o.customerName, email: o.customerEmail, orders: 0, total: 0 };
      cur.orders += 1;
      cur.total += o.total;
      map.set(key, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total).slice(0, 10);
  }, [validOrders]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; total: number; cost: number; profit: number }>();
    validOrders.forEach((o) => {
      o.items.forEach((it) => {
        const key = it.productId || it.name;
        const c = (it.productId && costByProduct.get(it.productId)?.cost) || 0;
        const cur = map.get(key) || { name: it.name, qty: 0, total: 0, cost: 0, profit: 0 };
        const revenue = it.quantity * it.price;
        const costTotal = it.quantity * c;
        cur.qty += it.quantity;
        cur.total += revenue;
        cur.cost += costTotal;
        cur.profit += revenue - costTotal;
        map.set(key, cur);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 10);
  }, [validOrders, costByProduct]);

  const totalCost = useMemo(() => {
    let sum = 0;
    validOrders.forEach((o) => o.items.forEach((it) => {
      const c = (it.productId && costByProduct.get(it.productId)?.cost) || 0;
      sum += it.quantity * c;
    }));
    return sum;
  }, [validOrders, costByProduct]);
  const totalProfit = totalRevenue - totalCost;
  const marginPct = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  const dailySales = useMemo(() => {
    const map = new Map<string, { date: string; orders: number; total: number }>();
    validOrders.forEach((o) => {
      const d = format(new Date(o.createdAt), "yyyy-MM-dd");
      const cur = map.get(d) || { date: d, orders: 0, total: 0 };
      cur.orders += 1;
      cur.total += o.total;
      map.set(d, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [validOrders]);

  const byPayment = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    validOrders.forEach((o) => {
      const key = (o.paymentMethod || "Não informado").trim() || "Não informado";
      const cur = map.get(key) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += o.total;
      map.set(key, cur);
    });
    return Array.from(map.entries())
      .map(([method, v]) => ({ method, ...v }))
      .sort((a, b) => b.total - a.total);
  }, [validOrders]);
  const totalPaymentRevenue = byPayment.reduce((s, p) => s + p.total, 0);

  const cards = [
    { label: "Receita", value: brl(totalRevenue), icon: DollarSign, color: "text-success" },
    { label: "Pedidos", value: validOrders.length, icon: ShoppingCart, color: "text-primary" },
    { label: "Ticket Médio", value: brl(ticketMedio), icon: TrendingUp, color: "text-accent" },
    { label: "Custo Total", value: brl(totalCost), icon: Package, color: "text-muted-foreground" },
    { label: "Lucro Total", value: brl(totalProfit), icon: DollarSign, color: totalProfit >= 0 ? "text-success" : "text-destructive" },
    { label: "Margem", value: `${marginPct.toFixed(1)}%`, icon: Percent, color: "text-accent" },
    { label: "Cancelamentos", value: cancelledOrders.length, icon: XCircle, color: "text-destructive" },
  ];

  const clearCustom = () => { setFrom(undefined); setTo(undefined); };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-foreground">Financeiro</h2>
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_RANGES.map((q) => (
            <Button
              key={q.key}
              size="sm"
              variant={!from && !to && quick === q.key ? "default" : "outline"}
              onClick={() => { clearCustom(); setQuick(q.key); }}
            >
              {q.label}
            </Button>
          ))}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("justify-start text-left", !from && "text-muted-foreground")}>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {from ? format(from, "dd/MM/yyyy", { locale: ptBR }) : "De"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={from} onSelect={setFrom} initialFocus className={cn("p-3 pointer-events-auto")} />
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("justify-start text-left", !to && "text-muted-foreground")}>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {to ? format(to, "dd/MM/yyyy", { locale: ptBR }) : "Até"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={to} onSelect={setTo} initialFocus className={cn("p-3 pointer-events-auto")} />
            </PopoverContent>
          </Popover>
          {(from || to) && (
            <Button size="sm" variant="ghost" onClick={clearCustom}>Limpar</Button>
          )}
          <Button size="sm" variant="outline" onClick={() => window.print()} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" /> Imprimir
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-1 p-3">
              <CardTitle className="text-[11px] font-medium text-muted-foreground">{c.label}</CardTitle>
              <c.icon className={`h-3.5 w-3.5 ${c.color}`} />
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-base font-bold">{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="payment">Meios de Pagamento</TabsTrigger>
          <TabsTrigger value="report">Relatório de Vendas</TabsTrigger>
          <TabsTrigger value="customers">Top Clientes</TabsTrigger>
          <TabsTrigger value="products">Top Produtos</TabsTrigger>
          <TabsTrigger value="cancellations">Cancelamentos</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardHeader><CardTitle className="text-base">Resumo por Status</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Pedidos</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {byStatus.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Sem dados no período</TableCell></TableRow>
                  )}
                  {byStatus.map(([status, v]) => (
                    <TableRow key={status}>
                      <TableCell>{(orderStatusLabels as any)[status] || status}</TableCell>
                      <TableCell className="text-right">{v.count}</TableCell>
                      <TableCell className="text-right">{brl(v.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payment">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="h-4 w-4" /> Vendas por Meio de Pagamento
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Meio de Pagamento</TableHead>
                    <TableHead className="text-right">Pedidos</TableHead>
                    <TableHead className="text-right">Faturamento</TableHead>
                    <TableHead className="text-right">% do Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {byPayment.length === 0 && (
                    <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Sem vendas no período</TableCell></TableRow>
                  )}
                  {byPayment.map((p) => (
                    <TableRow key={p.method}>
                      <TableCell className="capitalize">{p.method}</TableCell>
                      <TableCell className="text-right">{p.count}</TableCell>
                      <TableCell className="text-right">{brl(p.total)}</TableCell>
                      <TableCell className="text-right">
                        {totalPaymentRevenue > 0 ? ((p.total / totalPaymentRevenue) * 100).toFixed(1) : "0.0"}%
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                {byPayment.length > 0 && (
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-bold">Total</TableCell>
                      <TableCell className="text-right font-bold">
                        {byPayment.reduce((s, p) => s + p.count, 0)}
                      </TableCell>
                      <TableCell className="text-right font-bold">{brl(totalPaymentRevenue)}</TableCell>
                      <TableCell className="text-right font-bold">100.0%</TableCell>
                    </TableRow>
                  </TableBody>
                )}
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="report">
          <Card>
            <CardHeader><CardTitle className="text-base">Vendas por Dia</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Pedidos</TableHead>
                    <TableHead className="text-right">Faturamento</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dailySales.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Sem vendas no período</TableCell></TableRow>
                  )}
                  {dailySales.map((d) => (
                    <TableRow key={d.date}>
                      <TableCell>{format(new Date(d.date + "T00:00:00"), "dd/MM/yyyy", { locale: ptBR })}</TableCell>
                      <TableCell className="text-right">{d.orders}</TableCell>
                      <TableCell className="text-right">{brl(d.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" /> Clientes que mais compram</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">Pedidos</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topCustomers.length === 0 && (
                    <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Sem dados no período</TableCell></TableRow>
                  )}
                  {topCustomers.map((c) => (
                    <TableRow key={c.email}>
                      <TableCell>{c.name}</TableCell>
                      <TableCell className="text-muted-foreground">{c.email}</TableCell>
                      <TableCell className="text-right">{c.orders}</TableCell>
                      <TableCell className="text-right">{brl(c.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Package className="h-4 w-4" /> Produtos mais vendidos</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead className="text-right">Qtd. Vendida</TableHead>
                    <TableHead className="text-right">Faturamento</TableHead>
                    <TableHead className="text-right">Custo</TableHead>
                    <TableHead className="text-right">Lucro</TableHead>
                    <TableHead className="text-right">Margem</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Sem vendas no período</TableCell></TableRow>
                  )}
                  {topProducts.map((p) => {
                    const margin = p.total > 0 ? (p.profit / p.total) * 100 : 0;
                    return (
                      <TableRow key={p.name}>
                        <TableCell>{p.name}</TableCell>
                        <TableCell className="text-right">{p.qty}</TableCell>
                        <TableCell className="text-right">{brl(p.total)}</TableCell>
                        <TableCell className="text-right text-muted-foreground">{brl(p.cost)}</TableCell>
                        <TableCell className={`text-right ${p.profit >= 0 ? "text-success" : "text-destructive"}`}>{brl(p.profit)}</TableCell>
                        <TableCell className="text-right">{margin.toFixed(1)}%</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cancellations">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <XCircle className="h-4 w-4 text-destructive" /> Relatório de Cancelamentos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Card>
                  <CardHeader className="pb-1 p-3">
                    <CardTitle className="text-[11px] font-medium text-muted-foreground">Pedidos cancelados</CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-0">
                    <div className="text-base font-bold">{cancelledOrders.length}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-1 p-3">
                    <CardTitle className="text-[11px] font-medium text-muted-foreground">Valor total cancelado</CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-0">
                    <div className="text-base font-bold text-destructive">
                      {brl(cancelledOrders.reduce((s, o) => s + o.total, 0))}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-1 p-3">
                    <CardTitle className="text-[11px] font-medium text-muted-foreground">Ticket médio cancelado</CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-0">
                    <div className="text-base font-bold">
                      {brl(cancelledOrders.length ? cancelledOrders.reduce((s, o) => s + o.total, 0) / cancelledOrders.length : 0)}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Itens</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cancelledOrders.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Nenhum cancelamento no período</TableCell></TableRow>
                  )}
                  {cancelledOrders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-mono text-xs">{o.id.slice(0, 8)}</TableCell>
                      <TableCell>
                        <div>{o.customerName}</div>
                        <div className="text-[11px] text-muted-foreground">{o.customerEmail}</div>
                      </TableCell>
                      <TableCell>{format(new Date(o.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}</TableCell>
                      <TableCell className="text-right">{o.items.reduce((s, it) => s + it.quantity, 0)}</TableCell>
                      <TableCell className="text-right text-destructive">{brl(o.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                {cancelledOrders.length > 0 && (
                  <TableBody>
                    <TableRow>
                      <TableCell colSpan={4} className="text-right font-bold">Total</TableCell>
                      <TableCell className="text-right font-bold text-destructive">
                        {brl(cancelledOrders.reduce((s, o) => s + o.total, 0))}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                )}
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
