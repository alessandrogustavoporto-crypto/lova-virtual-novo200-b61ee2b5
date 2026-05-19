import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

const ITEMS_PER_PAGE = 5;
import { ArrowLeft, Trash2, Plus, Minus, ShoppingBag, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useProducts } from "@/contexts/ProductsContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Cart = () => {
  const { items, updateQuantity, removeItem, totalPrice, clearCart, loading: cartLoading } = useCart();
  const { refresh: refreshProducts } = useProducts();
  const { user, customer } = useAuth();
  const navigate = useNavigate();
  const [checkingOut, setCheckingOut] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / ITEMS_PER_PAGE));
  const paginatedItems = items.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [items.length, currentPage, totalPages]);

  const handleCheckout = async () => {
    if (!user || !customer) {
      toast.error("Faça login para finalizar a compra.");
      navigate("/auth");
      return;
    }

    setCheckingOut(true);
    try {
      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          customer_id: customer.id,
          customer_name: customer.name,
          customer_email: customer.email,
          total: totalPrice,
          status: "pendente",
        })
        .select()
        .single();

      if (orderError || !order) throw new Error(orderError?.message || "Erro ao criar pedido");

      // Create order items
      const orderItems = items.map(({ product, variation, quantity }) => {
        const unitPrice = variation?.promo_price ?? variation?.price ?? product.promoPrice ?? product.price;
        return {
          order_id: order.id,
          product_id: product.id,
          product_name: product.name,
          variation_id: variation?.id ?? null,
          variation_name: variation?.name ?? null,
          quantity,
          unit_price: unitPrice,
        };
      });

      const { error: itemsError } = await supabase.from("order_items").insert(orderItems as any);
      if (itemsError) throw new Error(itemsError.message);

      clearCart();
      refreshProducts();
      toast.success("Pedido realizado com sucesso! Acompanhe em Minha Conta.");
      navigate("/minha-conta");
    } catch (err: any) {
      toast.error(err.message || "Erro ao finalizar compra.");
    } finally {
      setCheckingOut(false);
    }
  };

  if (cartLoading) {
    return (
      <main className="container mx-auto px-4 py-20 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-muted-foreground/60" />
        <p className="mt-4 text-sm text-muted-foreground">Carregando seu carrinho...</p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="container mx-auto px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-16 w-16 text-muted-foreground/40" />
        <h2 className="mt-4 text-xl font-semibold text-foreground">Seu carrinho está vazio</h2>
        <p className="mt-1 text-sm text-muted-foreground">Adicione produtos para continuar.</p>
        <Link to="/"><Button className="mt-6">Voltar à Loja</Button></Link>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-6">
      <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="h-4 w-4" /> Continuar Comprando
      </Link>

      <h1 className="text-2xl font-bold text-foreground mb-6">Carrinho de Compras</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Items */}
        <div className="space-y-4 lg:col-span-2">
          {paginatedItems.map(({ product, variation, quantity }) => {
            const price = variation?.promo_price ?? variation?.price ?? product.promoPrice ?? product.price;
            const variationId = variation?.id ?? null;
            const rowKey = `${product.id}::${variationId ?? ""}`;
            return (
              <div key={rowKey} className="flex gap-4 rounded-lg border bg-card p-4 shadow-card">
                <Link to={`/produto/${product.id}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted/30">
                  <img src={product.images[0]} alt={product.name} className="h-full w-full object-contain p-2" />
                </Link>
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <Link to={`/produto/${product.id}`} className="text-sm font-semibold text-card-foreground hover:text-primary transition-colors">
                      {product.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{product.brand}</p>
                    {variation && (
                      <p className="text-[11px] font-medium text-primary mt-0.5">
                        Variação: {variation.name}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-1 rounded-md border">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateQuantity(product.id, quantity - 1, variationId)}>
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-7 text-center text-xs font-medium">{quantity}</span>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateQuantity(product.id, quantity + 1, variationId)}>
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <span className="text-sm font-bold text-foreground">
                      R$ {(Number(price) * quantity).toFixed(2).replace(".", ",")}
                    </span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => removeItem(product.id, variationId)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <Button
                  key={page}
                  variant={page === currentPage ? "default" : "outline"}
                  size="icon"
                  className="h-8 w-8 text-xs font-semibold"
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </Button>
              ))}
            </div>
          )}

          <p className="text-center text-xs text-muted-foreground">
            Mostrando {paginatedItems.length} de {items.length} {items.length === 1 ? "item" : "itens"}
          </p>
        </div>

        {/* Summary */}
        <div className="rounded-lg border bg-card p-6 shadow-card h-fit space-y-4">
          <h3 className="text-lg font-semibold text-card-foreground">Resumo</h3>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium text-foreground">R$ {totalPrice.toFixed(2).replace(".", ",")}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Frete</span>
            <span className="text-sm text-success font-medium">{totalPrice >= 299 ? "Grátis" : "A calcular"}</span>
          </div>
          <div className="border-t pt-4 flex justify-between">
            <span className="font-semibold text-foreground">Total</span>
            <span className="text-xl font-bold text-primary">R$ {totalPrice.toFixed(2).replace(".", ",")}</span>
          </div>

          {customer && (
            <div className="border-t pt-3 text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground text-sm">Entregar para:</p>
              <p>{customer.name}</p>
              {customer.address_street && <p>{customer.address_street}</p>}
              {(customer.address_city || customer.address_state) && (
                <p>{[customer.address_city, customer.address_state].filter(Boolean).join(" - ")}</p>
              )}
              {customer.address_zip && <p>CEP: {customer.address_zip}</p>}
            </div>
          )}

          <Button size="lg" className="w-full font-semibold" onClick={handleCheckout} disabled={checkingOut}>
            {checkingOut ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processando...</> : "Finalizar Compra"}
          </Button>
          <Button variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={clearCart}>
            Limpar Carrinho
          </Button>
        </div>
      </div>
    </main>
  );
};

export default Cart;
