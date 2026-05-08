import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import dentalMullerLogo from "@/assets/dental-muller-logo.png";

const Header = () => {
  const { totalItems } = useCart();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<[string, string][]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    supabase
      .from("categories")
      .select("key, label")
      .eq("active", true)
      .order("display_order")
      .then(({ data }) => {
        if (data) setCategories(data.map((c) => [c.key, c.label] as [string, string]));
      });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/?busca=${encodeURIComponent(search.trim())}`);
      setSearch("");
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      {/* Top bar */}
      <div className="hero-gradient px-4 py-1.5 text-center text-xs font-medium text-primary-foreground">
        🦷 Frete grátis para Salvador e região metropolitana em compras acima de R$ 199
      </div>

      <div className="container mx-auto flex items-center justify-between gap-4 px-4 py-0.5">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink min-w-0">
          <img
            src={dentalMullerLogo}
            alt="Dental Müller - Materiais Odontológicos"
            className="h-[2.88rem] sm:h-16 md:h-[5.6rem] w-auto object-contain"
            loading="eager"
            decoding="async"
          />
        </Link>

        {/* Search */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar produtos, marcas, código de barras..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border bg-muted/50 py-2 pl-10 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-md bg-transparent text-foreground outline-none focus:outline-none focus-visible:outline-none active:bg-transparent"
            style={{ WebkitTapHighlightColor: "transparent" }}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Buscar"
            aria-pressed={mobileOpen}
          >
            <Search className="h-5 w-5" />
          </button>
          <Link to={user ? "/minha-conta" : "/auth"}>
            <Button variant="ghost" size="icon">
              <User className="h-5 w-5" />
            </Button>
          </Link>
          <Link to="/carrinho">
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-promo text-[10px] font-bold text-promo-foreground">
                  {totalItems}
                </span>
              )}
            </Button>
          </Link>
        </div>
      </div>

      {/* Category nav */}
      <nav className="border-t bg-card">
        <div
          className="container mx-auto flex items-center gap-1 overflow-x-auto px-4 py-1 [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <Link to="/" className="shrink-0">
            <Button variant="ghost" size="sm" className="text-sm font-medium">
              Todos
            </Button>
          </Link>
          {categories.map(([key, label]) => (
            <Link key={key} to={`/?categoria=${key}`} className="shrink-0">
              <Button variant="ghost" size="sm" className="text-sm whitespace-nowrap">
                {label}
              </Button>
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile search */}
      {mobileOpen && (
        <div className="md:hidden border-t bg-card animate-slide-in">
          <form onSubmit={handleSearch} className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                autoFocus
                type="text"
                placeholder="Buscar produtos, marca ou código de barras..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border bg-muted/50 py-2 pl-10 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </form>
        </div>
      )}
    </header>
  );
};

export default Header;
