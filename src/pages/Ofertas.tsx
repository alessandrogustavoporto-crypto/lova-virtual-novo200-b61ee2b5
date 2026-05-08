import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useProducts } from "@/contexts/ProductsContext";
import ProductCard from "@/components/ProductCard";
import HeroBanner from "@/components/HeroBanner";

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|--+$/g, "");

const Ofertas = () => {
  const { products, loading } = useProducts();
  const { marca } = useParams<{ marca?: string }>();
  const [brandName, setBrandName] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0];

  const activePromos = useMemo(
    () =>
      products.filter(
        (p) => p.promoPrice != null && (!p.promoExpiry || p.promoExpiry >= today),
      ),
    [products, today],
  );

  const brands = useMemo(() => {
    const set = new Set(activePromos.map((p) => p.brand).filter(Boolean));
    return Array.from(set).sort();
  }, [activePromos]);

  // Resolve brand from URL slug
  useEffect(() => {
    if (marca) {
      const match = brands.find((b) => slugify(b) === marca.toLowerCase());
      setBrandName(match ?? null);
    } else {
      setBrandName(null);
    }
  }, [marca, brands]);

  const filtered = useMemo(() => {
    if (!brandName) return activePromos;
    return activePromos.filter(
      (p) => p.brand?.toLowerCase() === brandName.toLowerCase(),
    );
  }, [activePromos, brandName]);

  const title = brandName ? `Ofertas ${brandName}` : "Ofertas";
  const subtitle = brandName
    ? `Veja as ofertas ativas da marca ${brandName}.`
    : "Todas as ofertas ativas.";

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <HeroBanner page="ofertas" brand={brandName} />
      </div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma oferta ativa encontrada
          {brandName ? ` para a marca "${brandName}"` : ""}.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Ofertas;
