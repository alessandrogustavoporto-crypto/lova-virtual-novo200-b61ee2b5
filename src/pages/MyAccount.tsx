import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Package,
  LogOut,
  User as UserIcon,
  RefreshCw,
  Truck,
  ContactRound,
  Search,
  ChevronDown,
  Check,
  Home,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/contexts/OrdersContext";
import { orderStatusLabels } from "@/contexts/OrdersContext";
import {
  sanitizeName, validateFullName,
  onlyDigits, maskCPF, maskCNPJ, validateCPF, validateCNPJ,
  maskCEP, validateCEP, fetchAddressByCEP,
  maskPhone, validatePhone,
} from "@/lib/validation";

interface OrderItem {
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  variation_id: string | null;
  variation_name: string | null;
}

interface CustomerOrder {
  id: string;
  total: number;
  status: OrderStatus;
  created_at: string;
  order_items: OrderItem[];
}

const statusColors: Record<OrderStatus, string> = {
  pendente: "bg-yellow-100 text-yellow-800 border-yellow-300",
  pago: "bg-blue-100 text-blue-800 border-blue-300",
  em_separacao: "bg-purple-100 text-purple-800 border-purple-300",
  enviado: "bg-cyan-100 text-cyan-800 border-cyan-300",
  entregue: "bg-green-100 text-green-800 border-green-300",
  cancelado: "bg-red-100 text-red-800 border-red-300",
};

type SectionKey = "pedidos" | "acompanhamento" | "dados";

export default function MyAccount() {
  const { user, customer, loading, signOut } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [section, setSection] = useState<SectionKey>("pedidos");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");

  // Edit form state
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    cpf_cnpj: "",
    cro: "",
    address_street: "",
    address_complement: "",
    address_city: "",
    address_state: "",
    address_zip: "",
  });

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate("/auth");
      return;
    }
    // Não redirecionar quando customer ainda não chegou — pode ser delay
    // transiente após refresh. O AuthContext refaz o fetch automaticamente.
  }, [loading, user, navigate]);

  useEffect(() => {
    if (customer) {
      setEditForm({
        name: customer.name || "",
        phone: customer.phone || "",
        cpf_cnpj: customer.cpf_cnpj || "",
        cro: customer.cro || "",
        address_street: customer.address_street || "",
        address_complement: (customer as any).address_complement || "",
        address_city: customer.address_city || "",
        address_state: customer.address_state || "",
        address_zip: customer.address_zip || "",
      });
    }
  }, [customer]);

  useEffect(() => {
    if (!customer) return;

    const fetchOrders = async () => {
      const { data } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false });
      if (data) setOrders(data as any);
      setOrdersLoading(false);
    };

    fetchOrders();

    const channel = supabase
      .channel("my-orders")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `customer_id=eq.${customer.id}` },
        (payload) => {
          setOrders((prev) =>
            prev.map((o) => (o.id === payload.new.id ? { ...o, status: payload.new.status as OrderStatus } : o))
          );
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [customer]);

  const [cepLoading, setCepLoading] = useState(false);

  const handleEditCepBlur = async () => {
    if (!editForm.address_zip) return;
    const err = validateCEP(editForm.address_zip);
    if (err) { toast({ title: err, variant: "destructive" }); return; }
    setCepLoading(true);
    const result = await fetchAddressByCEP(editForm.address_zip);
    setCepLoading(false);
    if (!result) { toast({ title: "CEP não encontrado", variant: "destructive" }); return; }
    setEditForm((prev) => ({
      ...prev,
      address_street: result.street || prev.address_street,
      address_city: result.city || prev.address_city,
      address_state: result.state || prev.address_state,
    }));
  };

  const handleSaveProfile = async () => {
    if (!customer) return;
    const docDigits = onlyDigits(editForm.cpf_cnpj);
    const isJuridico = docDigits.length === 14;

    if (editForm.name.trim()) {
      if (!isJuridico) {
        const nameErr = validateFullName(editForm.name);
        if (nameErr) { toast({ title: nameErr, variant: "destructive" }); return; }
      } else if (editForm.name.trim().length < 3) {
        toast({ title: "Razão Social deve ter pelo menos 3 caracteres", variant: "destructive" });
        return;
      }
    }
    if (docDigits) {
      const docErr = isJuridico ? validateCNPJ(docDigits) : validateCPF(docDigits);
      if (docErr) { toast({ title: docErr, variant: "destructive" }); return; }
    }
    const phoneErr = validatePhone(editForm.phone, false);
    if (phoneErr) { toast({ title: phoneErr, variant: "destructive" }); return; }
    if (editForm.address_zip) {
      const cepErr = validateCEP(editForm.address_zip);
      if (cepErr) { toast({ title: cepErr, variant: "destructive" }); return; }
    }

    const cleanName = isJuridico
      ? editForm.name.trim().replace(/\s{2,}/g, " ")
      : sanitizeName(editForm.name).trim();

    setSaving(true);
    const { error } = await supabase
      .from("customers")
      .update({
        name: cleanName || editForm.name,
        phone: onlyDigits(editForm.phone) || null,
        cpf_cnpj: docDigits || null,
        cro: editForm.cro || null,
        address_street: editForm.address_street || null,
        address_complement: editForm.address_complement || null,
        address_city: editForm.address_city || null,
        address_state: editForm.address_state || null,
        address_zip: onlyDigits(editForm.address_zip) || null,
      })
      .eq("id", customer.id);
    setSaving(false);

    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Cadastro atualizado!" });
      window.location.reload();
    }
  };

  const [reordering, setReordering] = useState<string | null>(null);
  const [unavailableDialog, setUnavailableDialog] = useState<{ open: boolean; names: string[]; addedCount: number }>({
    open: false, names: [], addedCount: 0,
  });

  const handleReorder = async (order: CustomerOrder) => {
    setReordering(order.id);
    try {
      const productIds = order.order_items.map((i) => i.product_id).filter((id): id is string => !!id);
      const variationIds = order.order_items.map((i) => i.variation_id).filter((id): id is string => !!id);

      const { data: products, error } = productIds.length
        ? await supabase.from("products").select("*").in("id", productIds)
        : { data: [], error: null };
      if (error) throw error;

      const { data: variations } = variationIds.length
        ? await supabase.from("product_variations").select("*").in("id", variationIds)
        : { data: [] as any[] };

      const productMap = new Map((products || []).map((p) => [p.id, p]));
      const variationMap = new Map((variations || []).map((v: any) => [v.id, v]));
      const unavailable: string[] = [];
      let added = 0;

      for (const item of order.order_items) {
        const p = item.product_id ? productMap.get(item.product_id) : null;
        const v = item.variation_id ? variationMap.get(item.variation_id) : null;
        const productAvailable = !!p && p.visible !== false && p.in_stock === true;
        const variationAvailable = item.variation_id ? !!v && v.in_stock === true : true;
        const isAvailable = productAvailable && variationAvailable;
        if (!isAvailable) {
          unavailable.push(item.variation_name ? `${item.product_name} (${item.variation_name})` : item.product_name);
          continue;
        }
        addItem(
          {
            id: p.id, name: p.name, description: p.description,
            price: Number(p.price),
            promoPrice: p.promo_price != null ? Number(p.promo_price) : null,
            promoExpiry: p.promo_expiry, category: p.category, images: p.images,
            anvisaCode: p.anvisa_code, brand: p.brand, inStock: p.in_stock,
            expiryDate: p.expiry_date, has_variations: p.has_variations ?? false,
          },
          item.quantity,
          v ? {
            id: v.id, product_id: v.product_id, name: v.name, price: v.price,
            promo_price: v.promo_price, sku: v.sku, in_stock: v.in_stock,
            display_order: v.display_order,
          } : null
        );
        added++;
      }

      if (unavailable.length > 0) {
        setUnavailableDialog({ open: true, names: unavailable, addedCount: added });
        return;
      }

      toast({ title: "Itens no carrinho!", description: `${added} item(ns) adicionado(s) ao carrinho.` });
      navigate("/carrinho");
    } catch (e: any) {
      toast({ title: "Erro ao recomprar", description: e?.message || "Tente novamente.", variant: "destructive" });
    } finally {
      setReordering(null);
    }
  };

  // Filter orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (dateFrom) {
        const from = new Date(dateFrom + "T00:00:00");
        if (new Date(o.created_at) < from) return false;
      }
      if (dateTo) {
        const to = new Date(dateTo + "T23:59:59");
        if (new Date(o.created_at) > to) return false;
      }
      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        const matchId = o.id.toLowerCase().includes(term.replace("#", ""));
        const matchProduct = o.order_items.some((i) =>
          i.product_name.toLowerCase().includes(term)
        );
        if (!matchId && !matchProduct) return false;
      }
      return true;
    });
  }, [orders, statusFilter, dateFrom, dateTo, searchTerm]);

  const trackingOrders = orders;
  const TRACKING_PAGE_SIZE = 6;
  const [trackingPage, setTrackingPage] = useState(1);
  const trackingTotalPages = Math.max(1, Math.ceil(trackingOrders.length / TRACKING_PAGE_SIZE));
  useEffect(() => {
    if (trackingPage > trackingTotalPages) setTrackingPage(1);
  }, [trackingPage, trackingTotalPages]);
  const paginatedTrackingOrders = trackingOrders.slice(
    (trackingPage - 1) * TRACKING_PAGE_SIZE,
    trackingPage * TRACKING_PAGE_SIZE
  );

  const ORDERS_PAGE_SIZE = 6;
  const [ordersPage, setOrdersPage] = useState(1);
  const ordersTotalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PAGE_SIZE));
  useEffect(() => {
    setOrdersPage(1);
  }, [statusFilter, dateFrom, dateTo, searchTerm]);
  useEffect(() => {
    if (ordersPage > ordersTotalPages) setOrdersPage(1);
  }, [ordersPage, ordersTotalPages]);
  const paginatedOrders = filteredOrders.slice(
    (ordersPage - 1) * ORDERS_PAGE_SIZE,
    ordersPage * ORDERS_PAGE_SIZE
  );

  if (loading) return <div className="container mx-auto px-4 py-12 text-center text-muted-foreground">Carregando...</div>;
  if (!user) return null;
  if (!customer) return <div className="container mx-auto px-4 py-12 text-center text-muted-foreground">Carregando seus dados...</div>;

  const navItems: { key: SectionKey; label: string; icon: React.ElementType }[] = [
    { key: "pedidos", label: "Meus Pedidos", icon: Package },
    { key: "acompanhamento", label: "Acompanhamento", icon: Truck },
    { key: "dados", label: "Meus Dados", icon: ContactRound },
  ];

  return (
    <main className="bg-muted/40 min-h-[calc(100vh-4rem)]">
      <div className="container mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        {/* Sidebar */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <Card className="overflow-hidden">
            <div className="p-5 flex items-center gap-3 border-b">
              <div className="h-12 w-12 shrink-0 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground">
                <UserIcon className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Olá,</p>
                <p className="font-bold text-foreground truncate">{customer.name}</p>
              </div>
            </div>

            <nav className="p-2">
              {navItems.map(({ key, label, icon: Icon }) => {
                const active = section === key;
                return (
                  <button
                    key={key}
                    onClick={() => setSection(key)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors text-left relative",
                      active
                        ? "bg-secondary text-primary font-semibold"
                        : "text-foreground/80 hover:bg-muted"
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r bg-primary" />
                    )}
                    <Icon className={cn("h-4 w-4", active ? "text-primary" : "text-muted-foreground")} />
                    {label}
                  </button>
                );
              })}
            </nav>

            <div className="border-t p-2">
              <button
                onClick={() => signOut().then(() => navigate("/auth"))}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sair da Conta
              </button>
            </div>
          </Card>
        </aside>

        {/* Main */}
        <section>
          <Card className="shadow-sm">
            <CardContent className="p-6">
              {section === "pedidos" && (
                <>
                  <div className="pb-4 border-b mb-5">
                    <h1 className="text-2xl font-bold text-primary">Meus Pedidos</h1>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-wrap items-center gap-3 mb-5">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar por número do pedido e nome do produto"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9 rounded-full bg-muted/40"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-muted-foreground">De:</Label>
                      <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="w-[160px]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-muted-foreground">Até:</Label>
                      <Input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="w-[160px]"
                      />
                    </div>
                    <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
                      <SelectTrigger className="w-[180px] rounded-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos os Status</SelectItem>
                        {(Object.keys(orderStatusLabels) as OrderStatus[]).map((s) => (
                          <SelectItem key={s} value={s}>{orderStatusLabels[s]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Orders list */}
                  {ordersLoading ? (
                    <p className="text-muted-foreground py-8 text-center">Carregando pedidos...</p>
                  ) : filteredOrders.length === 0 ? (
                    <div className="py-12 text-center">
                      <Package className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                      <p className="text-muted-foreground">
                        {orders.length === 0 ? "Você ainda não tem pedidos." : "Nenhum pedido encontrado com esses filtros."}
                      </p>
                      {orders.length === 0 && (
                        <Link to="/"><Button className="mt-4">Começar a Comprar</Button></Link>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {paginatedOrders.map((order) => (
                          <OrderRow
                            key={order.id}
                            order={order}
                            reordering={reordering === order.id}
                            onReorder={() => handleReorder(order)}
                          />
                        ))}
                      </div>
                      {ordersTotalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-6 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={ordersPage === 1}
                            onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
                          >
                            Anterior
                          </Button>
                          {Array.from({ length: ordersTotalPages }, (_, i) => i + 1).map((n) => (
                            <Button
                              key={n}
                              variant={n === ordersPage ? "default" : "outline"}
                              size="sm"
                              className="w-9 h-9 p-0"
                              onClick={() => setOrdersPage(n)}
                            >
                              {n}
                            </Button>
                          ))}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={ordersPage === ordersTotalPages}
                            onClick={() => setOrdersPage((p) => Math.min(ordersTotalPages, p + 1))}
                          >
                            Próximo
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {section === "acompanhamento" && (
                <>
                  <div className="pb-4 border-b mb-5">
                    <h1 className="text-2xl font-bold text-primary">Acompanhamento</h1>
                    <p className="text-sm text-muted-foreground mt-1">Todos os seus pedidos.</p>
                  </div>
                  {trackingOrders.length === 0 ? (
                    <div className="py-12 text-center">
                      <Truck className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                      <p className="text-muted-foreground">Nenhum pedido encontrado.</p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-5">
                        {paginatedTrackingOrders.map((order) => (
                          <OrderTracking
                            key={order.id}
                            order={order}
                            reordering={reordering === order.id}
                            onReorder={() => handleReorder(order)}
                          />
                        ))}
                      </div>
                      {trackingTotalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-6 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={trackingPage === 1}
                            onClick={() => setTrackingPage((p) => Math.max(1, p - 1))}
                          >
                            Anterior
                          </Button>
                          {Array.from({ length: trackingTotalPages }, (_, i) => i + 1).map((n) => (
                            <Button
                              key={n}
                              variant={n === trackingPage ? "default" : "outline"}
                              size="sm"
                              className="w-9 h-9 p-0"
                              onClick={() => setTrackingPage(n)}
                            >
                              {n}
                            </Button>
                          ))}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={trackingPage === trackingTotalPages}
                            onClick={() => setTrackingPage((p) => Math.min(trackingTotalPages, p + 1))}
                          >
                            Próximo
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {section === "dados" && (
                <>
                  <div className="pb-4 border-b mb-5 flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-primary">Meus Dados</h1>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl">
                    <div className="space-y-1 md:col-span-2">
                      <Label>Nome</Label>
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: sanitizeName(e.target.value) })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>E-mail</Label>
                      <Input value={customer.email} disabled />
                    </div>
                    <div className="space-y-1">
                      <Label>Telefone</Label>
                      <Input
                        value={maskPhone(editForm.phone)}
                        onChange={(e) => setEditForm({ ...editForm, phone: onlyDigits(e.target.value).slice(0, 11) })}
                        inputMode="numeric"
                        maxLength={15}
                        placeholder="(71) 99999-0000"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>CPF/CNPJ</Label>
                      <Input
                        value={onlyDigits(editForm.cpf_cnpj).length > 11
                          ? maskCNPJ(editForm.cpf_cnpj)
                          : maskCPF(editForm.cpf_cnpj)}
                        onChange={(e) => setEditForm({ ...editForm, cpf_cnpj: onlyDigits(e.target.value).slice(0, 14) })}
                        inputMode="numeric"
                        maxLength={18}
                        placeholder="000.000.000-00"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>CRO</Label>
                      <Input value={editForm.cro} onChange={(e) => setEditForm({ ...editForm, cro: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label>CEP</Label>
                      <Input
                        value={maskCEP(editForm.address_zip)}
                        onChange={(e) => setEditForm({ ...editForm, address_zip: onlyDigits(e.target.value).slice(0, 8) })}
                        onBlur={handleEditCepBlur}
                        inputMode="numeric"
                        maxLength={9}
                        placeholder="40000-000"
                        disabled={cepLoading}
                      />
                      {cepLoading && <p className="text-xs text-muted-foreground">Buscando endereço...</p>}
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <Label>Endereço</Label>
                      <Input value={editForm.address_street} onChange={(e) => setEditForm({ ...editForm, address_street: e.target.value })} placeholder="Rua, número" />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <Label>Complemento</Label>
                      <Input value={editForm.address_complement} onChange={(e) => setEditForm({ ...editForm, address_complement: e.target.value })} placeholder="Apto, Sala, Bloco..." />
                    </div>
                    <div className="space-y-1">
                      <Label>Cidade</Label>
                      <Input value={editForm.address_city} onChange={(e) => setEditForm({ ...editForm, address_city: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label>Estado</Label>
                      <Input
                        value={editForm.address_state}
                        onChange={(e) => setEditForm({ ...editForm, address_state: e.target.value.replace(/[^A-Za-zÀ-ÿ]/g, "").toUpperCase() })}
                        maxLength={2}
                        placeholder="BA"
                      />
                    </div>
                    <div className="md:col-span-2 pt-2">
                      <Button onClick={handleSaveProfile} disabled={saving || !editForm.name.trim()}>
                        {saving ? "Salvando..." : "Salvar Alterações"}
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      <AlertDialog
        open={unavailableDialog.open}
        onOpenChange={(open) => setUnavailableDialog((s) => ({ ...s, open }))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Produtos indisponíveis</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  {unavailableDialog.names.length === 1
                    ? "O produto abaixo não está disponível no momento e não foi adicionado ao carrinho:"
                    : "Os produtos abaixo não estão disponíveis no momento e não foram adicionados ao carrinho:"}
                </p>
                <ul className="list-disc pl-5 text-foreground">
                  {unavailableDialog.names.map((n, i) => (<li key={i}>{n}</li>))}
                </ul>
                {unavailableDialog.addedCount > 0 && (
                  <p className="pt-2">
                    {unavailableDialog.addedCount} item(ns) disponível(is) foram adicionados ao carrinho.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => {
                setUnavailableDialog({ open: false, names: [], addedCount: 0 });
                if (unavailableDialog.addedCount > 0) navigate("/carrinho");
              }}
            >
              {unavailableDialog.addedCount > 0 ? "Ir para o carrinho" : "Entendi"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}

function OrderRow({
  order,
  reordering,
  onReorder,
}: {
  order: CustomerOrder;
  reordering: boolean;
  onReorder: () => void;
}) {
  const [open, setOpen] = useState(false);
  const shortId = `#${order.id.slice(0, 5).toUpperCase()}`;
  const dateStr = new Date(order.created_at).toLocaleDateString("pt-BR");

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="border rounded-lg bg-card hover:shadow-sm transition-shadow">
        <CollapsibleTrigger asChild>
          <button className="w-full grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-3 items-center px-5 py-4 text-left">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Pedido</p>
              <p className="font-bold text-foreground">{shortId}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Data</p>
              <p className="font-bold text-foreground">{dateStr}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</p>
              <Badge variant="outline" className={cn("rounded-full font-medium", statusColors[order.status])}>
                {orderStatusLabels[order.status]}
              </Badge>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total</p>
              <p className="font-bold text-foreground">R$ {Number(order.total).toFixed(2).replace(".", ",")}</p>
            </div>
            <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", open && "rotate-180")} />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="px-5 pb-4 border-t pt-3 space-y-1">
            {order.order_items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm gap-2">
                <span className="text-muted-foreground">
                  {item.quantity}x {item.product_name}
                  {item.variation_name && (
                    <span className="block text-xs text-muted-foreground/80 pl-4">
                      Variação: {item.variation_name}
                    </span>
                  )}
                </span>
                <span className="text-foreground whitespace-nowrap">
                  R$ {(item.quantity * item.unit_price).toFixed(2).replace(".", ",")}
                </span>
              </div>
            ))}
            <div className="pt-3 flex justify-end">
              <Button variant="outline" size="sm" disabled={reordering} onClick={onReorder}>
                <RefreshCw className={cn("h-3 w-3 mr-1", reordering && "animate-spin")} />
                {reordering ? "Criando..." : "Recomprar"}
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

function OrderTracking({
  order,
  reordering,
  onReorder,
}: {
  order: CustomerOrder;
  reordering: boolean;
  onReorder: () => void;
}) {
  const shortId = `#${order.id.slice(0, 5).toUpperCase()}`;
  const created = new Date(order.created_at);

  const fmt = (d: Date) =>
    d.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  const fmtDate = (d: Date) =>
    d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

  // Stage index reached: 0=realizado, 1=pago, 2=transporte, 3=entregue
  const stageIndex: Record<OrderStatus, number> = {
    pendente: 0,
    pago: 1,
    em_separacao: 1,
    enviado: 2,
    entregue: 3,
    cancelado: 0,
  };
  const reached = stageIndex[order.status];

  // Approximate dates per stage (real app would store events)
  const paidDate = order.status !== "pendente" ? new Date(created.getTime() + 5 * 60 * 1000) : null;
  const shippedDate =
    order.status === "enviado" || order.status === "entregue"
      ? new Date(created.getTime() + 24 * 60 * 60 * 1000)
      : null;
  const deliveredDate = order.status === "entregue" ? new Date(created.getTime() + 5 * 24 * 60 * 60 * 1000) : null;
  const expectedDelivery = new Date(created.getTime() + 5 * 24 * 60 * 60 * 1000);

  const stages = [
    { label: "Pedido Realizado", icon: Check, date: fmt(created), index: 0 },
    {
      label: "Pagamento Aprovado",
      icon: Check,
      date: paidDate ? fmt(paidDate) : "—",
      index: 1,
    },
    {
      label: "Em Transporte",
      icon: Package,
      date: shippedDate ? fmt(shippedDate) : "—",
      index: 2,
    },
    {
      label: "Entregue",
      icon: Home,
      date: deliveredDate ? fmt(deliveredDate) : `Previsto: ${fmtDate(expectedDelivery)}`,
      index: 3,
    },
  ];

  // Build updates list (most recent first)
  const updates: { date: string; text: string }[] = [];
  if (deliveredDate) updates.push({ date: fmt(deliveredDate), text: "Pedido entregue ao destinatário" });
  if (shippedDate) updates.push({ date: fmt(shippedDate), text: "Pedido saiu do centro de distribuição" });
  if (order.status === "em_separacao")
    updates.push({ date: fmt(new Date(created.getTime() + 30 * 60 * 1000)), text: "Pedido em separação no estoque" });
  if (paidDate) updates.push({ date: fmt(paidDate), text: "Pagamento confirmado" });
  updates.push({ date: fmt(created), text: "Pedido realizado com sucesso" });

  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="border rounded-lg bg-card">
        <CollapsibleTrigger asChild>
          <button className="w-full flex items-center justify-between gap-3 p-4 md:p-5 text-left">
            <div className="flex items-center gap-3 min-w-0">
              <h3 className="text-base md:text-lg font-bold text-primary truncate">
                Acompanhamento do Pedido {shortId}
              </h3>
              <Badge variant="outline" className={cn("rounded-full font-medium hidden sm:inline-flex", statusColors[order.status])}>
                {orderStatusLabels[order.status]}
              </Badge>
            </div>
            <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform shrink-0", open && "rotate-180")} />
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="px-5 md:px-6 pb-5 md:pb-6 border-t pt-5">
            {/* Timeline */}
            <div className="flex items-start justify-between gap-2 mb-6 overflow-x-auto">
              {stages.map((stage, i) => {
                const isDone = reached > stage.index;
                const isCurrent = reached === stage.index;
                const Icon = stage.icon;
                const circleClasses = cn(
                  "h-10 w-10 md:h-12 md:w-12 rounded-full flex items-center justify-center shrink-0 border-2",
                  isDone && "bg-green-500 border-green-500 text-white",
                  isCurrent && "bg-orange-500 border-orange-500 text-white",
                  !isDone && !isCurrent && "bg-muted border-border text-muted-foreground"
                );
                const nextReached = reached > stage.index;
                return (
                  <div key={i} className="flex-1 flex items-start min-w-[90px]">
                    <div className="flex flex-col items-center flex-1">
                      <div className={circleClasses}>
                        <Icon className="h-5 w-5 md:h-6 md:w-6" strokeWidth={isDone || isCurrent ? 2.5 : 2} />
                      </div>
                      <p
                        className={cn(
                          "mt-2 text-xs md:text-sm font-semibold text-center",
                          isCurrent ? "text-orange-600" : isDone ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {stage.label}
                      </p>
                      <p className="text-[10px] md:text-xs text-muted-foreground text-center mt-1">{stage.date}</p>
                    </div>
                    {i < stages.length - 1 && (
                      <div
                        className={cn(
                          "h-0.5 mt-5 md:mt-6 flex-1 min-w-[20px]",
                          nextReached ? "bg-green-500" : "bg-border"
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Updates */}
            <div className="border rounded-lg p-4 bg-muted/30">
              <h4 className="font-bold text-foreground mb-3">Últimas Atualizações</h4>
              <div className="divide-y">
                {updates.map((u, i) => (
                  <div key={i} className="py-2 text-sm">
                    <span className="font-bold text-foreground">{u.date}</span>{" "}
                    <span className="text-muted-foreground">- {u.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button variant="outline" size="sm" disabled={reordering} onClick={onReorder}>
                <RefreshCw className={cn("h-3 w-3 mr-1", reordering && "animate-spin")} />
                {reordering ? "Criando..." : "Recomprar"}
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
