import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useProducts } from "@/contexts/ProductsContext";
import ProductCard from "@/components/ProductCard";
import HeroBanner from "@/components/HeroBanner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|--+$/g, "");

const discountPct = (p: any) => {
  if (p.promoPrice == null || !p.price) return 0;
  return Math.round(((p.price - p.promoPrice) / p.price) * 100);
};

const Ofertas = () => {
  const { products, loading } = useProducts();
  const { marca } = useParams<{ marca?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [brandName, setBrandName] = useState<string | null>(null);

  const sortParam = searchParams.get("ordenar") || "relevancia";
  const descontoParam = searchParams.get("desconto") || "todos";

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

  useEffect(() => {
    if (marca) {
      const match = brands.find((b) => slugify(b) === marca.toLowerCase());
      setBrandName(match ?? null);
    } else {
      setBrandName(null);
    }
  }, [marca, brands]);

  const filtered = useMemo(() => {
    let result = activePromos;
    if (brandName) {
      result = result.filter((p) => p.brand?.toLowerCase() === brandName.toLowerCase());
    }
    if (descontoParam !== "todos") {
      result = result.filter((p) => {
        const d = discountPct(p);
        if (descontoParam === "1-5") return d >= 1 && d <= 5;
        if (descontoParam === "6-10") return d >= 6 && d <= 10;
        if (descontoParam === "11-20") return d >= 11 && d <= 20;
        if (descontoParam === "21+") return d >= 21;
        return true;
      });
    }
    if (sortParam === "preco-asc") {
      result = [...result].sort((a, b) => (a.promoPrice ?? a.price) - (b.promoPrice ?? b.price));
    } else if (sortParam === "preco-desc") {
      result = [...result].sort((a, b) => (b.promoPrice ?? b.price) - (a.promoPrice ?? a.price));
    } else if (sortParam === "desconto-desc") {
      result = [...result].sort((a, b) => discountPct(b) - discountPct(a));
    }
    return result;
  }, [activePromos, brandName, descontoParam, sortParam]);

  const updateParam = (key: string, value: string, defaultValue: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === defaultValue) next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const title = brandName ? `Ofertas ${brandName}` : "Ofertas";
  const subtitle = brandName
    ? `Veja as ofertas ativas da marca ${brandName}.`
    : "Todas as ofertas ativas.";

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <HeroBanner page="ofertas" brand={brandName} />
      </div>
      <div className="mb-6 flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={descontoParam} onValueChange={(v) => updateParam("desconto", v, "todos")}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Desconto" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os descontos</SelectItem>
              <SelectItem value="1-5">1% a 5%</SelectItem>
              <SelectItem value="6-10">6% a 10%</SelectItem>
              <SelectItem value="11-20">11% a 20%</SelectItem>
              <SelectItem value="21+">A partir de 21%</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortParam} onValueChange={(v) => updateParam("ordenar", v, "relevancia")}>
            <SelectTrigger className="w-52">
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevancia">Relevância</SelectItem>
              <SelectItem value="preco-asc">Preço: mais barato</SelectItem>
              <SelectItem value="preco-desc">Preço: mais caro</SelectItem>
              <SelectItem value="desconto-desc">Maior desconto</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma oferta encontrada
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
