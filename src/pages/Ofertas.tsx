import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useProducts } from "@/contexts/ProductsContext";
import ProductCard from "@/components/ProductCard";

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const Ofertas = () => {
  const { products, loading } = useProducts();
  const { marca } = useParams<{ marca?: string }>();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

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

  // Sync query with URL param
  useEffect(() => {
    if (marca) {
      const match = brands.find((b) => slugify(b) === marca.toLowerCase());
      setQuery(match ?? marca);
    } else {
      setQuery("");
    }
  }, [marca, brands]);

  const selectBrand = (b: string | null) => {
    if (!b) navigate("/ofertas");
    else navigate(`/ofertas/${slugify(b)}`);
  };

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
        onSubmit={(e) => {
          e.preventDefault();
          const match = brands.find((b) => b.toLowerCase() === query.trim().toLowerCase());
          selectBrand(match ?? (query.trim() ? query.trim() : null));
        }}
        className="mb-6 max-w-xl"
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            list="ofertas-brands"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => {
              const match = brands.find((b) => b.toLowerCase() === query.trim().toLowerCase());
              if (match) selectBrand(match);
            }}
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
              onClick={() => selectBrand(null)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                !marca ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"
              }`}
            >
              Todas
            </button>
            {brands.map((b) => {
              const active = marca && slugify(b) === marca.toLowerCase();
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => selectBrand(b)}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    active ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"
                  }`}
                >
                  {b}
                </button>
              );
            })}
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
