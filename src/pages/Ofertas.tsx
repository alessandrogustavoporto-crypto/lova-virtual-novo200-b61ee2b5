import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useProducts } from "@/contexts/ProductsContext";
import ProductCard from "@/components/ProductCard";

const Ofertas = () => {
  const { products, loading } = useProducts();
  const [query, setQuery] = useState("");

  const today = new Date().toISOString().split("T")[0];

  const activePromos = useMemo(
    () =>
      products.filter(
        (p) =>
          p.promoPrice != null &&
          (!p.promoExpiry || p.promoExpiry >= today),
      ),
    [products, today],
  );

  const brands = useMemo(() => {
    const set = new Set(activePromos.map((p) => p.brand).filter(Boolean));
    return Array.from(set).sort();
  }, [activePromos]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activePromos;
    return activePromos.filter((p) => p.brand?.toLowerCase().includes(q));
  }, [activePromos, query]);

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Ofertas</h1>
        <p className="text-sm text-muted-foreground">
          Busque por marca e veja apenas as ofertas ativas.
        </p>
      </div>

      <form
        onSubmit={(e) => e.preventDefault()}
        className="mb-6 max-w-xl"
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            list="ofertas-brands"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar marca..."
            className="w-full rounded-lg border bg-muted/50 py-2 pl-10 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <datalist id="ofertas-brands">
            {brands.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
        </div>
        {brands.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setQuery("")}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                query === "" ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"
              }`}
            >
              Todas
            </button>
            {brands.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setQuery(b)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  query.toLowerCase() === b.toLowerCase()
                    ? "bg-primary text-primary-foreground"
                    : "bg-card hover:bg-muted"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        )}
      </form>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma oferta ativa encontrada{query ? ` para "${query}"` : ""}.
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
