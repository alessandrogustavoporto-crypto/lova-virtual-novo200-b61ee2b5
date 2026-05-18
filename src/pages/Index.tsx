import { useSearchParams, useNavigationType } from "react-router-dom";
import { useMemo, useEffect, useState, useRef } from "react";
import HeroBanner from "@/components/HeroBanner";

import MiniBanners from "@/components/MiniBanners";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/contexts/ProductsContext";
import { supabase } from "@/integrations/supabase/client";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { normalizeText } from "@/lib/utils";

const PAGE_SIZE = 24;
const PROMO_PAGE_SIZE = 12;

const Index = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFilter = searchParams.get("categoria");
  const searchQuery = normalizeText(searchParams.get("busca") ?? "");
  const pageParam = parseInt(searchParams.get("p") || "1", 10);
  const promoPageParam = parseInt(searchParams.get("pp") || "1", 10);
  const sortParam = searchParams.get("ordenar") || "relevancia";
  const promoDiscount = searchParams.get("desconto") || "todos";
  const { products } = useProducts();
  const navigationType = useNavigationType();
  const [categoryLabels, setCategoryLabels] = useState<Record<string, string>>({});
  const allProductsRef = useRef<HTMLElement | null>(null);
  const promosRef = useRef<HTMLElement | null>(null);

  // When returning (POP) from a product detail, scroll directly to the clicked card.
  // This is robust to layout shifts (banner cycling, image loading, products hydrating).
  useEffect(() => {
    if (navigationType !== "POP") return;
    const targetId = sessionStorage.getItem("lastProductClickId");
    if (!targetId) return;

    let cancelled = false;
    const start = Date.now();
    const TIMEOUT = 4000;

    const tryScroll = () => {
      if (cancelled) return false;
      const el = document.querySelector(
        `[data-product-id="${CSS.escape(targetId)}"]`
      ) as HTMLElement | null;
      if (!el) return false;
      const header = document.querySelector("header");
      const headerH = header ? (header as HTMLElement).getBoundingClientRect().height : 0;
      const rect = el.getBoundingClientRect();
      const target =
        rect.top + window.scrollY - (window.innerHeight / 2 - rect.height / 2);
      window.scrollTo({ top: Math.max(0, target), behavior: "auto" });
      return true;
    };

    if (tryScroll()) {
      sessionStorage.removeItem("lastProductClickId");
      return;
    }

    // Card not in DOM yet (products still hydrating). Watch for it.
    const mo = new MutationObserver(() => {
      if (tryScroll()) {
        sessionStorage.removeItem("lastProductClickId");
        cleanup();
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    const stopTimer = window.setTimeout(() => {
      sessionStorage.removeItem("lastProductClickId");
      cleanup();
    }, TIMEOUT);

    // Re-try once on full window load (covers image-driven layout shift)
    const onLoad = () => tryScroll();
    window.addEventListener("load", onLoad);

    const cleanup = () => {
      cancelled = true;
      mo.disconnect();
      window.clearTimeout(stopTimer);
      window.removeEventListener("load", onLoad);
    };

    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigationType, products.length]);

  useEffect(() => {
    supabase.from("categories").select("key, label").then(({ data }) => {
      if (data) {
        const map: Record<string, string> = {};
        data.forEach((c) => { map[c.key] = c.label; });
        setCategoryLabels(map);
      }
    });
  }, []);

  const filtered = useMemo(() => {
    let result = products.filter((p) => (p as any).visible !== false);
    if (categoryFilter) {
      result = result.filter((p) => p.category === categoryFilter);
    }
    if (searchQuery) {
      result = result.filter(
        (p) =>
          normalizeText(p.name).includes(searchQuery) ||
          normalizeText(p.brand).includes(searchQuery) ||
          normalizeText(((p as any).barcode ?? "").toString()).includes(searchQuery)
      );
    }
    if (sortParam === "preco-asc") {
      result = [...result].sort((a, b) => (a.promoPrice ?? a.price) - (b.promoPrice ?? b.price));
    } else if (sortParam === "preco-desc") {
      result = [...result].sort((a, b) => (b.promoPrice ?? b.price) - (a.promoPrice ?? a.price));
    }
    return result;
  }, [categoryFilter, searchQuery, sortParam, products]);

  const promos = useMemo(() => {
    const base = products.filter((p) => p.promoPrice != null && (p as any).visible !== false);
    if (promoDiscount === "todos") return base;
    return base.filter((p) => {
      const d = p.price ? Math.round(((p.price - (p.promoPrice as number)) / p.price) * 100) : 0;
      if (promoDiscount === "1-5") return d >= 1 && d <= 5;
      if (promoDiscount === "6-10") return d >= 6 && d <= 10;
      if (promoDiscount === "11-20") return d >= 11 && d <= 20;
      if (promoDiscount === "21+") return d >= 21;
      return true;
    });
  }, [products, promoDiscount]);

  const showPromos = !categoryFilter && !searchQuery;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, pageParam), totalPages);
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  );

  // Clean up ?p when out of range or =1 (keeps URL tidy)
  useEffect(() => {
    if (pageParam > totalPages || pageParam < 1) {
      const next = new URLSearchParams(searchParams);
      next.delete("p");
      setSearchParams(next, { replace: true });
    }
  }, [pageParam, totalPages, searchParams, setSearchParams]);

  // Build page numbers list with ellipsis
  const pageNumbers = useMemo<(number | "ellipsis")[]>(() => {
    const pages: (number | "ellipsis")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (currentPage > 3) pages.push("ellipsis");
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  }, [totalPages, currentPage]);

  const goTo = (p: number) => {
    const next = new URLSearchParams(searchParams);
    if (p <= 1) next.delete("p");
    else next.set("p", String(p));
    setSearchParams(next);
    // Wait for the re-render so the new (possibly shorter) page layout is in the DOM
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = allProductsRef.current;
        if (!el) return;
        const header = document.querySelector("header");
        const headerH = header ? (header as HTMLElement).getBoundingClientRect().height : 0;
        const top = el.getBoundingClientRect().top + window.scrollY - headerH - 8;
        window.scrollTo({ top, behavior: "smooth" });
      });
    });
  };

  return (
    <main className="container mx-auto space-y-4 sm:space-y-10 px-4 py-6">
      {showPromos && <HeroBanner />}
      {showPromos && <MiniBanners />}

      {showPromos && promos.length > 0 && (() => {
        const promoTotalPages = Math.max(1, Math.ceil(promos.length / PROMO_PAGE_SIZE));
        const promoCurrentPage = Math.min(Math.max(1, promoPageParam), promoTotalPages);
        const promosPaginated = promos.slice(
          (promoCurrentPage - 1) * PROMO_PAGE_SIZE,
          promoCurrentPage * PROMO_PAGE_SIZE
        );
        const promoPages: (number | "ellipsis")[] = [];
        if (promoTotalPages <= 7) {
          for (let i = 1; i <= promoTotalPages; i++) promoPages.push(i);
        } else {
          promoPages.push(1);
          if (promoCurrentPage > 3) promoPages.push("ellipsis");
          const s = Math.max(2, promoCurrentPage - 1);
          const e = Math.min(promoTotalPages - 1, promoCurrentPage + 1);
          for (let i = s; i <= e; i++) promoPages.push(i);
          if (promoCurrentPage < promoTotalPages - 2) promoPages.push("ellipsis");
          promoPages.push(promoTotalPages);
        }
        const goToPromo = (p: number) => {
          const next = new URLSearchParams(searchParams);
          if (p <= 1) next.delete("pp");
          else next.set("pp", String(p));
          setSearchParams(next);
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              const el = promosRef.current;
              if (!el) return;
              const header = document.querySelector("header");
              const headerH = header ? (header as HTMLElement).getBoundingClientRect().height : 0;
              const top = el.getBoundingClientRect().top + window.scrollY - headerH - 8;
              window.scrollTo({ top, behavior: "smooth" });
            });
          });
        };
        return (
          <section ref={promosRef} className="scroll-mt-20">
            <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
              <h2 className="text-xl font-bold text-foreground">🔥 Promoções em Destaque</h2>
              <Select
                value={promoDiscount}
                onValueChange={(v) => {
                  const next = new URLSearchParams(searchParams);
                  if (v === "todos") next.delete("desconto");
                  else next.set("desconto", v);
                  next.delete("pp");
                  setSearchParams(next);
                }}
              >
                <SelectTrigger className="w-48">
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
            </div>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {promosPaginated.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {promoTotalPages > 1 && (
              <Pagination className="mt-6">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (promoCurrentPage > 1) goToPromo(promoCurrentPage - 1);
                      }}
                      className={promoCurrentPage === 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                  {promoPages.map((p, idx) =>
                    p === "ellipsis" ? (
                      <PaginationItem key={`pe-${idx}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={`pp-${p}`}>
                        <PaginationLink
                          href="#"
                          isActive={p === promoCurrentPage}
                          onClick={(e) => {
                            e.preventDefault();
                            goToPromo(p);
                          }}
                        >
                          {p}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  )}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (promoCurrentPage < promoTotalPages) goToPromo(promoCurrentPage + 1);
                      }}
                      className={promoCurrentPage === promoTotalPages ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </section>
        );
      })()}

      <section ref={allProductsRef} className="scroll-mt-20">
        <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-xl font-bold text-foreground">
            {categoryFilter
              ? categoryLabels[categoryFilter] ?? "Produtos"
              : searchQuery
              ? `Resultados para "${searchQuery}"`
              : "Todos os Produtos"}
          </h2>
          <Select
            value={sortParam}
            onValueChange={(v) => {
              const next = new URLSearchParams(searchParams);
              if (v === "relevancia") next.delete("ordenar");
              else next.set("ordenar", v);
              next.delete("p");
              setSearchParams(next);
            }}
          >
            <SelectTrigger className="w-52">
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevancia">Relevância</SelectItem>
              <SelectItem value="preco-asc">Preço: mais barato</SelectItem>
              <SelectItem value="preco-desc">Preço: mais caro</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {filtered.length === 0 ? (
          <p className="text-muted-foreground py-12 text-center">Nenhum produto encontrado.</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {paginated.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>

            {totalPages > 1 && (
              <Pagination className="mt-6 mb-6">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage > 1) goTo(currentPage - 1);
                      }}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>

                  {pageNumbers.map((p, idx) =>
                    p === "ellipsis" ? (
                      <PaginationItem key={`e-${idx}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={p}>
                        <PaginationLink
                          href="#"
                          isActive={p === currentPage}
                          onClick={(e) => {
                            e.preventDefault();
                            goTo(p);
                          }}
                        >
                          {p}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  )}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage < totalPages) goTo(currentPage + 1);
                      }}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </>
        )}
      </section>
      {showPromos && (
        <div className="-mb-6">
          <MiniBanners position="footer" />
        </div>
      )}
    </main>
  );
};

export default Index;
