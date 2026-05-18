import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ShoppingCart, Plus, Minus, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useProducts } from "@/contexts/ProductsContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getEffectivePrice } from "@/data/products";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products } = useProducts();
  const product = products.find((p) => p.id === id);
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [catLabel, setCatLabel] = useState("");
  const [selectedVariationId, setSelectedVariationId] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null);

  const handleZoomMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  useEffect(() => {
    if (product?.category) {
      supabase.from("categories").select("label").eq("key", product.category).single().then(({ data }) => {
        if (data) setCatLabel(data.label);
      });
    }
  }, [product?.category]);

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">Produto não encontrado.</p>
        <Link to="/"><Button variant="link" className="mt-4">Voltar à loja</Button></Link>
      </div>
    );
  }

  const variations = product.variations ?? [];
  const usesVariations = !!product.has_variations && variations.length > 0;
  const selectedVariation = usesVariations
    ? variations.find((v) => v.id === selectedVariationId) ?? null
    : null;

  const finalPrice = getEffectivePrice(product, selectedVariation);
  const hasPromo = selectedVariation
    ? selectedVariation.promo_price != null
    : product.promoPrice != null;
  const basePrice = selectedVariation?.price ?? product.price;

  const variationInStock = selectedVariation ? selectedVariation.in_stock : true;
  const canAdd = product.inStock && (!usesVariations || (!!selectedVariation && variationInStock));

  const handleAdd = () => {
    if (usesVariations && !selectedVariation) {
      toast.error("Selecione uma variação antes de adicionar.");
      return;
    }
    addItem(product, qty, selectedVariation);
    setQty(1);
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Voltar
      </button>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Images */}
        <div className="space-y-2">
          <div
            className="relative flex items-center justify-center rounded-xl border bg-card p-6 aspect-square overflow-hidden cursor-zoom-in group"
            onMouseEnter={(e) => handleZoomMove(e)}
            onMouseMove={handleZoomMove}
            onMouseLeave={() => setZoomPos(null)}
          >
            <img
              src={product.images[activeImage] ?? product.images[0]}
              alt={product.name}
              className="max-h-60 object-contain transition-opacity"
              style={{ opacity: zoomPos ? 0 : 1 }}
            />
            {zoomPos && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage: `url(${product.images[activeImage] ?? product.images[0]})`,
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "160%",
                  backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
                }}
              />
            )}
            {!zoomPos && (
              <span className="absolute bottom-2 right-2 rounded bg-background/80 px-2 py-0.5 text-[9px] text-muted-foreground border opacity-0 group-hover:opacity-100 transition-opacity">
                🔍 Passe o mouse para ampliar
              </span>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    "h-16 w-16 shrink-0 rounded-md border bg-card p-1 transition-colors",
                    i === activeImage ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/60"
                  )}
                >
                  <img src={img} alt={`${product.name} ${i + 1}`} className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-3">
          <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            {product.brand} • {catLabel || product.category}
          </span>
          <h1 className="text-xl font-bold text-foreground md:text-2xl">{product.name}</h1>
          {(product as any).subtitle && (
            <p className="text-sm text-muted-foreground leading-snug">{(product as any).subtitle}</p>
          )}

          <div className="flex items-baseline gap-3">
            {hasPromo ? (
              <>
                <span className="text-2xl font-bold text-primary">R$ {finalPrice.toFixed(2).replace(".", ",")}</span>
                <span className="text-sm text-muted-foreground line-through">R$ {Number(basePrice).toFixed(2).replace(".", ",")}</span>
              </>
            ) : (
              <span className="text-2xl font-bold text-primary">R$ {finalPrice.toFixed(2).replace(".", ",")}</span>
            )}
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">{product.description}</p>

          {product.anvisaCode && (
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <Shield className="h-3.5 w-3.5 text-success" />
              Registro ANVISA: {product.anvisaCode}
            </div>
          )}

          {/* Variations selector */}
          {usesVariations && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-medium text-foreground">Escolha uma opção:</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {variations.map((v) => {
                  const isSelected = v.id === selectedVariationId;
                  const disabled = !v.in_stock;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedVariationId(v.id)}
                      title={v.name}
                      className={cn(
                        "h-9 w-full rounded-md border px-2 text-xs font-medium text-center truncate transition-colors",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:border-primary/60",
                        disabled && "opacity-40 line-through cursor-not-allowed"
                      )}
                    >
                      {v.name}
                      {!v.in_stock && <span className="ml-1 text-[9px]">(esgotado)</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + add to cart */}
          <div className="flex items-center gap-3 pt-3">
            <div className="flex items-center gap-1.5 rounded-lg border px-1.5">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQty(Math.max(1, qty - 1))}>
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="w-7 text-center text-xs font-medium">{qty}</span>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQty(qty + 1)}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Button
              size="sm"
              className="flex-1 gap-2 text-xs h-9"
              disabled={!canAdd}
              onClick={handleAdd}
            >
              <ShoppingCart className="h-4 w-4" />
              {!product.inStock
                ? "Indisponível"
                : usesVariations && !selectedVariation
                ? "Escolha uma opção"
                : `Adicionar • R$ ${(finalPrice * qty).toFixed(2).replace(".", ",")}`}
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
};

export default ProductDetail;
