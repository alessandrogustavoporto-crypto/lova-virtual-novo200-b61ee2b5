import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, Search, ShoppingCart, Plus, Minus, Trash2, ArrowLeft, CheckCircle2, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useProducts, type Product, type ProductVariation } from "@/contexts/ProductsContext";
import { getEffectivePrice } from "@/data/products";
import dentalMullerLogo from "@/assets/dental-muller-logo.png";
import { normalizeText } from "@/lib/utils";

interface PDVCartItem {
  key: string;
  productId: string;
  name: string;
  variationId: string | null;
  variationName: string | null;
  unitPrice: number;
  quantity: number;
}

interface CustomerLite {
  id: string;
  name: string;
  email: string;
  cpf_cnpj: string | null;
  phone: string | null;
}

type PaymentMethod = "dinheiro" | "pix" | "credito" | "debito";
const paymentLabels: Record<PaymentMethod, string> = {
  dinheiro: "Dinheiro",
  pix: "PIX",
  credito: "Cartão de Crédito",
  debito: "Cartão de Débito",
};

function brl(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function PDV() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { products, loading: loadingProducts, refresh: refreshProducts } = useProducts();

  const [authChecking, setAuthChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<PDVCartItem[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>("dinheiro");
  const [discountType, setDiscountType] = useState<"valor" | "percent">("valor");
  const [discountInput, setDiscountInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Customer search
  const [customers, setCustomers] = useState<CustomerLite[]>([]);
  const [customerQuery, setCustomerQuery] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerLite | null>(null);
  const customerWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { navigate("/admin"); return; }
      const { data: isAdmin } = await (supabase as any).rpc("has_role", {
        _user_id: session.user.id,
        _role: "admin",
      });
      if (!isAdmin) { navigate("/admin"); return; }
      setAllowed(true);
      setAuthChecking(false);

      const { data: cust } = await supabase
        .from("customers")
        .select("id, name, email, cpf_cnpj, phone")
        .order("name", { ascending: true });
      if (cust) setCustomers(cust as CustomerLite[]);
    })();
  }, [navigate]);

  // Close dropdown on outside click
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (customerWrapRef.current && !customerWrapRef.current.contains(e.target as Node)) {
        setShowCustomerDropdown(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = normalizeText(customerQuery.trim());
    if (!q) return customers.slice(0, 8);
    const onlyDigits = customerQuery.replace(/\D/g, "");
    return customers.filter((c) => {
      const cpf = (c.cpf_cnpj || "").replace(/\D/g, "");
      return (
        normalizeText(c.name).includes(q) ||
        normalizeText(c.email).includes(q) ||
        (onlyDigits && cpf.includes(onlyDigits))
      );
    }).slice(0, 10);
  }, [customers, customerQuery]);

  const filteredProducts = useMemo(() => {
    const q = normalizeText(search.trim());
    const list = products.filter((p) => p.inStock);
    if (!q) return list;
    return list.filter((p) =>
      normalizeText(p.name).includes(q) ||
      normalizeText(p.brand ?? "").includes(q) ||
      normalizeText(((p as any).barcode ?? "").toString()).includes(q) ||
      normalizeText(p.anvisaCode ?? "").includes(q)
    );
  }, [products, search]);

  const PRODUCTS_PER_PAGE = 10;
  const [productPage, setProductPage] = useState(1);
  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE));
  useEffect(() => { setProductPage(1); }, [search]);
  useEffect(() => { if (productPage > totalProductPages) setProductPage(1); }, [productPage, totalProductPages]);
  const pagedProducts = filteredProducts.slice((productPage - 1) * PRODUCTS_PER_PAGE, productPage * PRODUCTS_PER_PAGE);

  function addToCart(product: Product, variation?: ProductVariation | null) {
    const unitPrice = getEffectivePrice(product, variation);
    const variationId = variation?.id ?? null;
    const variationName = variation?.name ?? null;
    const key = `${product.id}::${variationId ?? "_"}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, {
        key, productId: product.id, name: product.name,
        variationId, variationName, unitPrice, quantity: 1,
      }];
    });
  }

  function changeQty(key: string, delta: number) {
    setCart((prev) =>
      prev.flatMap((i) => {
        if (i.key !== key) return [i];
        const q = i.quantity + delta;
        return q <= 0 ? [] : [{ ...i, quantity: q }];
      })
    );
  }
  function removeItem(key: string) {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }

  function pickCustomer(c: CustomerLite) {
    setSelectedCustomer(c);
    setCustomerQuery("");
    setShowCustomerDropdown(false);
  }
  function clearCustomer() {
    setSelectedCustomer(null);
  }

  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
  const discountValue = (() => {
    const n = parseFloat(discountInput.replace(",", ".")) || 0;
    if (n <= 0) return 0;
    if (discountType === "percent") return Math.min(subtotal, subtotal * (n / 100));
    return Math.min(subtotal, n);
  })();
  const total = Math.max(0, subtotal - discountValue);

  async function finalize() {
    if (!selectedCustomer) {
      toast({ title: "Cliente obrigatório", description: "Selecione um cliente para finalizar a venda.", variant: "destructive" });
      return;
    }
    if (cart.length === 0) {
      toast({ title: "Carrinho vazio", description: "Adicione produtos para finalizar.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const sellerEmail = sess.session?.user?.email ?? null;
      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .insert({
          customer_id: selectedCustomer?.id ?? null,
          customer_name: selectedCustomer?.name || "Consumidor",
          customer_email: selectedCustomer?.email || "pdv@balcao.local",
          total,
          status: "pago",
          source: "pdv",
          payment_method: paymentLabels[payment],
          discount: discountValue,
          seller_email: sellerEmail,
        } as any)
        .select()
        .single();
      if (orderErr || !order) throw orderErr || new Error("Falha ao criar pedido");

      const items = cart.map((i) => ({
        order_id: order.id,
        product_id: i.productId,
        product_name: i.name,
        quantity: i.quantity,
        unit_price: i.unitPrice,
        variation_id: i.variationId,
        variation_name: i.variationName,
      }));
      const { error: itemsErr } = await supabase.from("order_items").insert(items as any);
      if (itemsErr) throw itemsErr;

      toast({
        title: "Venda registrada!",
        description: `Pedido #${order.id.slice(0, 8)} • ${brl(total)} • ${paymentLabels[payment]}`,
      });
      setCart([]);
      setSelectedCustomer(null);
      setPayment("dinheiro");
      setDiscountInput("");
      refreshProducts();
    } catch (e: any) {
      toast({ title: "Erro ao finalizar", description: e?.message || "Tente novamente", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  if (authChecking || !allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/70">
        <div className="flex h-16 items-center gap-4 px-4 md:px-6">
          <Link to="/admin" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Admin</span>
          </Link>
          <Separator orientation="vertical" className="h-8" />
          <div className="flex items-center gap-3">
            <img src={dentalMullerLogo} alt="Dental Muller" className="h-9 w-auto" />
            <div className="hidden md:block">
              <div className="text-base font-bold leading-tight text-foreground">PDV</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Ponto de Venda</div>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="secondary" className="hidden sm:inline-flex">
              <ShoppingCart className="mr-1 h-3 w-3" />
              {totalItems} {totalItems === 1 ? "item" : "itens"}
            </Badge>
            <Badge className="hero-gradient text-primary-foreground border-0 text-sm px-3 py-1">
              {brl(total)}
            </Badge>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_640px] gap-4 p-4 md:p-6">
        {/* Products */}
        <section className="space-y-4">
          {/* Customer search */}
          <div ref={customerWrapRef} className="relative">
            {selectedCustomer ? (
              <div className="flex items-center gap-3 p-3 rounded-md border bg-primary/5 border-primary/30">
                <div className="h-9 w-9 rounded-full bg-primary/15 flex items-center justify-center">
                  <User className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{selectedCustomer.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {selectedCustomer.email}
                    {selectedCustomer.cpf_cnpj ? ` • ${selectedCustomer.cpf_cnpj}` : ""}
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={clearCustomer} className="text-muted-foreground">
                  <X className="h-4 w-4 mr-1" /> Trocar
                </Button>
              </div>
            ) : (
              <>
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={customerQuery}
                  onChange={(e) => { setCustomerQuery(e.target.value); setShowCustomerDropdown(true); }}
                  onFocus={() => setShowCustomerDropdown(true)}
                  placeholder="Buscar cliente por nome, e-mail ou CPF/CNPJ…"
                  className="pl-10 h-12 text-base"
                />
                {showCustomerDropdown && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-40 rounded-md border bg-popover shadow-lg max-h-72 overflow-auto">
                    {filteredCustomers.length === 0 ? (
                      <div className="p-4 text-sm text-muted-foreground text-center">Nenhum cliente encontrado.</div>
                    ) : (
                      filteredCustomers.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => pickCustomer(c)}
                          className="w-full text-left px-3 py-2 hover:bg-accent transition-colors border-b last:border-b-0"
                        >
                          <div className="text-sm font-medium">{c.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {c.email}{c.cpf_cnpj ? ` • ${c.cpf_cnpj}` : ""}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Product search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, marca, código ANVISA ou código de barras…"
              className="pl-10 h-12 text-base"
            />
          </div>

          {loadingProducts ? (
            <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : filteredProducts.length === 0 ? (
            <Card className="p-12 text-center text-muted-foreground">Nenhum produto encontrado.</Card>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                {pagedProducts.map((p) => {
                  const hasVar = p.has_variations && (p.variations?.length ?? 0) > 0;
                  const price = getEffectivePrice(p);
                  return (
                    <Card
                      key={p.id}
                      className="group cursor-pointer overflow-hidden hover:shadow-md hover:border-primary/40 transition-all"
                      onClick={() => !hasVar && addToCart(p)}
                    >
                      <div className="aspect-square bg-muted/30 overflow-hidden">
                        {p.images?.[0] ? (
                          <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-muted-foreground text-xs">sem imagem</div>
                        )}
                      </div>
                      <div className="p-2 space-y-1">
                        <div className="text-xs font-medium line-clamp-2 min-h-[2.25rem]">{p.name}</div>
                        <div className="text-sm font-bold text-primary">{brl(price)}</div>
                        {hasVar ? (
                          <Select onValueChange={(vId) => {
                            const v = p.variations?.find((x) => x.id === vId);
                            if (v) addToCart(p, v);
                          }}>
                            <SelectTrigger className="h-7 text-xs" onClick={(e) => e.stopPropagation()}>
                              <SelectValue placeholder="Variação..." />
                            </SelectTrigger>
                            <SelectContent>
                              {p.variations!.filter((v) => v.in_stock).map((v) => (
                                <SelectItem key={v.id} value={v.id} className="text-xs">
                                  {v.name} — {brl(getEffectivePrice(p, v))}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Button size="sm" variant="secondary" className="w-full h-7 text-xs">
                            <Plus className="h-3 w-3 mr-1" /> Adicionar
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>

              {totalProductPages > 1 && (
                <div className="flex items-center justify-center gap-1 flex-wrap pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 px-3"
                    disabled={productPage === 1}
                    onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                  >
                    Anterior
                  </Button>
                  {(() => {
                    const WINDOW = 10;
                    let start = Math.max(1, productPage - Math.floor(WINDOW / 2));
                    let end = Math.min(totalProductPages, start + WINDOW - 1);
                    start = Math.max(1, end - WINDOW + 1);
                    return Array.from({ length: end - start + 1 }, (_, i) => start + i).map((n) => (
                      <Button
                        key={n}
                        size="sm"
                        variant={n === productPage ? "default" : "outline"}
                        className="h-8 w-8 p-0"
                        onClick={() => setProductPage(n)}
                      >
                        {n}
                      </Button>
                    ));
                  })()}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 px-3"
                    disabled={productPage === totalProductPages}
                    onClick={() => setProductPage((p) => Math.min(totalProductPages, p + 1))}
                  >
                    Próxima
                  </Button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Cart panel - bigger */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <Card className="flex flex-col h-[calc(100vh-7rem)] shadow-lg border-primary/10">
            <div className="p-4 border-b bg-muted/30">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold flex items-center gap-2 text-lg">
                  <ShoppingCart className="h-5 w-5 text-primary" /> Comanda
                </h2>
                {cart.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setCart([])} className="h-7 text-xs text-muted-foreground">
                    Limpar
                  </Button>
                )}
              </div>
              {selectedCustomer && (
                <div className="mt-2 text-xs text-muted-foreground truncate">
                  Cliente: <span className="font-medium text-foreground">{selectedCustomer.name}</span>
                </div>
              )}
            </div>

            <ScrollArea className="flex-1">
              <div className="p-4 space-y-2">
                {cart.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">Nenhum item adicionado.</p>
                ) : (
                  cart.map((i) => (
                    <div key={i.key} className="flex items-center gap-2 p-2.5 rounded-md border bg-card">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium line-clamp-2">{i.name}</div>
                        {i.variationName && <div className="text-[11px] text-muted-foreground">{i.variationName}</div>}
                      </div>
                      <Input
                        type="number"
                        min={1}
                        value={i.quantity}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (!isNaN(v) && v > 0) setCart((prev) => prev.map((it) => it.key === i.key ? { ...it, quantity: v } : it));
                        }}
                        className="h-8 w-14 text-center text-sm px-1"
                      />
                      <div className="text-xs text-muted-foreground w-20 text-right tabular-nums">{brl(i.unitPrice)}</div>
                      <div className="text-sm font-semibold text-primary w-24 text-right tabular-nums">{brl(i.unitPrice * i.quantity)}</div>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive shrink-0" onClick={() => removeItem(i.key)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>

            <div className="p-4 border-t space-y-3 bg-muted/20">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Forma de pagamento</label>
                  <Select value={payment} onValueChange={(v) => setPayment(v as PaymentMethod)}>
                    <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(paymentLabels).map(([k, l]) => (
                        <SelectItem key={k} value={k}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Desconto</label>
                  <div className="flex gap-1.5">
                    <Select value={discountType} onValueChange={(v) => setDiscountType(v as "valor" | "percent")}>
                      <SelectTrigger className="h-10 w-16 px-2"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="valor">R$</SelectItem>
                        <SelectItem value="percent">%</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder={discountType === "percent" ? "0%" : "0,00"}
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      className="h-10 flex-1"
                    />
                  </div>
                </div>
              </div>

              <Separator />
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Subtotal</span>
                <span>{brl(subtotal)}</span>
              </div>
              {discountValue > 0 && (
                <div className="flex items-center justify-between text-sm text-destructive">
                  <span>Desconto{discountType === "percent" ? ` (${discountInput}%)` : ""}</span>
                  <span>- {brl(discountValue)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-lg">
                <span className="font-semibold">Total</span>
                <span className="font-bold text-primary text-2xl">{brl(total)}</span>
              </div>

              <Button
                onClick={finalize}
                disabled={submitting || cart.length === 0 || !selectedCustomer}
                className="w-full h-12 text-base font-semibold hero-gradient text-primary-foreground border-0 hover:opacity-90"
                title={!selectedCustomer ? "Selecione um cliente para finalizar" : undefined}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : (<><CheckCircle2 className="h-5 w-5 mr-2" /> {selectedCustomer ? "Finalizar Venda" : "Selecione um cliente"}</>)}
              </Button>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
