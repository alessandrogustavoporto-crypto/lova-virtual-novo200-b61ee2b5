import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import type { Product } from "@/data/products";

interface ProductCardProps {
  product: Product;
}

const ProductCard = ({ product }: ProductCardProps) => {
  const { addItem } = useCart();
  const navigate = useNavigate();
  const hasVariations = !!product.has_variations && (product.variations?.length ?? 0) > 0;
  const hasPromo = product.promoPrice != null;
  const discount = hasPromo ? Math.round(((product.price - product.promoPrice!) / product.price) * 100) : 0;

  const rememberClick = () => {
    try {
      sessionStorage.setItem("lastProductClickId", product.id);
    } catch {}
  };

  return (
    <div
      data-product-id={product.id}
      className="group relative flex flex-col overflow-hidden rounded-md border bg-card shadow-card transition-all duration-300 hover:shadow-card-hover hover:-translate-y-1 text-[11px]"
    >
      {/* Promo badge */}
      {hasPromo && (
        <span className="absolute left-2 top-2 z-10 rounded bg-promo px-1.5 py-0.5 text-[9px] font-bold text-promo-foreground">
          -{discount}%
        </span>
      )}
      {!product.inStock && (
        <span className="absolute right-2 top-2 z-10 rounded bg-muted px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
          Indisponível
        </span>
      )}

      {/* Image */}
      <Link to={`/produto/${product.id}`} onClick={rememberClick} className="relative aspect-[4/3] overflow-hidden bg-muted/30">
        <img
          src={product.images[0]}
          alt={product.name}
          className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
        />
      </Link>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-1 p-2">
        <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
          {product.brand}
        </span>
        <Link to={`/produto/${product.id}`} onClick={rememberClick}>
          <h3 className="text-[13px] font-semibold leading-snug text-card-foreground line-clamp-2 hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto pt-1">
          {hasPromo ? (
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-bold text-primary">
                R$ {product.promoPrice!.toFixed(2).replace(".", ",")}
              </span>
              <span className="text-[9px] text-muted-foreground line-through">
                R$ {product.price.toFixed(2).replace(".", ",")}
              </span>
            </div>
          ) : (
            <span className="text-sm font-bold text-primary">
              R$ {product.price.toFixed(2).replace(".", ",")}
            </span>
          )}
        </div>

        <Button
          size="sm"
          className="mt-1 w-full gap-1 text-[10px] h-7 px-2"
          disabled={!product.inStock}
          onClick={() => {
            if (hasVariations) {
              rememberClick();
              navigate(`/produto/${product.id}`);
            } else {
              addItem(product);
            }
          }}
        >
          {hasVariations ? <Settings2 className="h-3 w-3" /> : <ShoppingCart className="h-3 w-3" />}
          {hasVariations ? "Escolher opção" : "Adicionar"}
        </Button>
      </div>
    </div>
  );
};

export default ProductCard;
