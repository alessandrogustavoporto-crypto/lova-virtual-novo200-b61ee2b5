import { useMemo, useState } from "react";
import { useProducts } from "@/contexts/ProductsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, RefreshCw, ExternalLink, Search, Link2, Link2Off } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const SHCODE = "SH-743969";

const BRAND_ALIASES: Record<string, { terms: string[]; brands: string[] }> = {
  dentsply: {
    terms: ["dentsply-sirona", "sirona", "maillefer"],
    brands: ["dentsply", "dentsply sirona", "maillefer"],
  },
  "3m": {
    terms: ["3m-espe", "solventum", "filtek", "relyx", "single bond", "sof-lex", "scotchbond", "vitremer", "express xt"],
    brands: ["3m", "3m espe", "solventum"],
  },
  golgran: {
    terms: ["golgran", "millennium", "millenium", "ice"],
    brands: ["golgran", "millennium", "millenium", "ice"],
  },
  tdv: {
    terms: ["septodont-e-tdv", "tdv-dental", "tdv"],
    brands: ["tdv"],
  },
  jet: {
    terms: ["jet", "brocas-jet"],
    brands: ["jet"],
  },
};

function compactText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

function brandConfig(brandRaw: string) {
  const key = compactText(brandRaw);
  const aliases = BRAND_ALIASES[key];
  const terms = Array.from(new Set([...(aliases?.terms ?? []), brandRaw, slugifyBrand(brandRaw), slugifyBrand(brandRaw).split("-")[0]])).filter(Boolean);
  const brands = Array.from(new Set([brandRaw, ...(aliases?.brands ?? [])].map(compactText))).filter(Boolean);
  return { terms, acceptedBrands: new Set(brands) };
}

function pushProduct(
  p: any,
  seen: Set<string>,
  items: { name: string; price: number; link: string }[],
  acceptedBrands?: Set<string>,
) {
  const id = p.Id || p.ProductId;
  if (!id || seen.has(id)) return;
  const avail = (p.Availability || "").toString().toLowerCase().replace(/\s+/g, "");
  if (avail !== "instock") return;
  if (acceptedBrands?.size) {
    const brandKey = compactText((p.Brand || "").toString());
    const accepted = [...acceptedBrands].some((b) => brandKey.includes(b) || b.includes(brandKey));
    if (!accepted) return;
  }
  const sale = Number(p.SalePrice || 0);
  const price = Number(p.Price || 0);
  const finalPrice = sale > 0 && sale < price ? sale : price;
  if (!finalPrice) return;
  let link = (p.Link || "").toString();
  if (link.startsWith("//")) link = "https:" + link;
  seen.add(id);
  items.push({ name: p.Title, price: finalPrice, link });
}

function slugifyBrand(brand: string): string {
  return brand
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function brandSearchTerm(brand: string): string {
  return brand
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

async function fetchBrandFromSmarthint(brandRaw: string) {
  const items: { name: string; price: number; link: string }[] = [];
  const seen = new Set<string>();
  const { terms, acceptedBrands } = brandConfig(brandRaw);

  // 1) Hotsite/category endpoints. Some brands use different public slugs (DENTSPLY => dentsply-sirona).
  for (const term of terms) {
    const slug = term.includes(" ") ? slugifyBrand(term) : term.toLowerCase().trim();
    for (let offset = 0; offset < 1200; offset += 42) {
      const url = `https://searches.smarthint.co/v3/hotsite?shcode=${SHCODE}&url=${encodeURIComponent(slug)}&from=${offset}&size=42`;
      const res = await fetch(url);
      if (!res.ok) break;
      const json = await res.json();
      const prods: any[] = json?.SearchResult?.Products || [];
      if (prods.length === 0) break;
      for (const p of prods) pushProduct(p, seen, items, acceptedBrands);
      if (prods.length < 42) break;
    }
  }

  // 2) Search endpoint. It works better for brands that do not have a hotsite URL (LYSANDA, VDW, ZHERMACK).
  for (const rawTerm of terms) {
    const term = brandSearchTerm(rawTerm);
    try {
      const res = await fetch(
        `https://searches.smarthint.co/v3/Search/GetSuggestionTerms?shcode=${SHCODE}&sizeTerms=0&sizeProducts=500&term=${encodeURIComponent(term)}`,
      );
      if (res.ok) {
        const json = await res.json();
        const prods: any[] = json?.Products || [];
        for (const p of prods) {
          pushProduct(p, seen, items, acceptedBrands);
        }
      }
    } catch (e) {
      console.error("suggestion fallback failed", rawTerm, e);
    }
  }
  return items;
}

function termsFromDentalCremerUrl(url: string, fallbackName: string): string[] {
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    const slug = decodeURIComponent(parsed.pathname.split("/").pop() || "").replace(/\.html$/i, "");
    const code = slug.match(/(?:^|-)(dc\d+|\d{5,})(?:$|-)/i)?.[1];
    return Array.from(new Set([code, slug.replace(/-/g, " "), fallbackName].filter(Boolean) as string[]));
  } catch {
    return [fallbackName];
  }
}

async function fetchBySmarthintSearch(term: string) {
  const items: { name: string; price: number; link: string }[] = [];
  const seen = new Set<string>();
  const res = await fetch(
    `https://searches.smarthint.co/v3/Search/GetSuggestionTerms?shcode=${SHCODE}&sizeTerms=0&sizeProducts=20&term=${encodeURIComponent(term)}`,
  );
  if (!res.ok) return items;
  const json = await res.json();
  const prods: any[] = json?.Products || [];
  for (const p of prods) pushProduct(p, seen, items);
  return items;
}

async function findManualUrlMatch(row: Pick<Row, "name" | "manualUrl">) {
  if (!row.manualUrl) return undefined;
  for (const term of termsFromDentalCremerUrl(row.manualUrl, row.name)) {
    try {
      const candidates = await fetchBySmarthintSearch(term);
      const byUrl = candidates.find((item) => normUrl(item.link) === normUrl(row.manualUrl!));
      if (byUrl) return byUrl;
      const byName = findBestNameMatch(row.name, candidates);
      if (byName) return byName;
    } catch (e) {
      console.error("manual URL search failed", term, e);
    }
  }
  return undefined;
}



function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[™®]/g, " ")
    .replace(/\bdentsply sirona\b|\bdentsply\b|\bsirona\b|\bmaillefer\b|\bsolventum\b|\b3m espe\b|\b3m\b/g, "")
    .replace(/\bzhermack\b|\blysanda\b|\bvdw\b|\bfgm\b|\bmaquira\b|\bgolgran\b|\bvigodent\b|\bice\b/g, "")
    .replace(/\bmillennium\b|\bmillenium\b|\bvenc\b|\bvalidade\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const GENERIC_MATCH_WORDS = new Set(["de", "da", "do", "das", "dos", "para", "com", "sem", "tipo", "kit", "refil", "und", "unid", "n", "no"]);

function tokens(value: string): string[] {
  return norm(value)
    .split(" ")
    .filter((word) => word.length > 1 && !GENERIC_MATCH_WORDS.has(word));
}

function tokenScore(a: string, b: string): number {
  const left = new Set(tokens(a));
  const right = new Set(tokens(b));
  if (left.size === 0 || right.size === 0) return 0;
  let hits = 0;
  left.forEach((word) => {
    if (right.has(word)) hits += 1;
  });
  const coverage = hits / left.size;
  const precision = hits / right.size;
  return coverage * 0.7 + precision * 0.3;
}

function findBestNameMatch(name: string, candidates: { price: number; link: string; name: string }[]) {
  let best: { item: { price: number; link: string; name: string }; score: number } | null = null;
  for (const item of candidates) {
    const score = tokenScore(name, item.name);
    if (!best || score > best.score || (score === best.score && item.price < best.item.price)) {
      best = { item, score };
    }
  }
  return best && best.score >= 0.78 ? best.item : undefined;
}

function normUrl(u: string): string {
  if (!u) return "";
  try {
    const url = new URL(u.startsWith("http") ? u : "https://" + u);
    return (url.hostname + url.pathname).toLowerCase().replace(/\/+$/, "");
  } catch {
    return u.toLowerCase().replace(/^https?:\/\//, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
  }
}

type Row = {
  id: string;
  name: string;
  brand: string;
  myPrice: number;
  theirPrice: number | null;
  diff: number | null;
  diffPct: number | null;
  link: string | null;
  matchName: string | null;
  manualUrl: string | null;
  matchedBy: "url" | "name" | null;
};

export default function AdminPriceCheck() {
  const { products, refresh } = useProducts();
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<"all" | "higher" | "lower" | "missing" | "linked">("all");
  const [search, setSearch] = useState("");
  const [lastRun, setLastRun] = useState<Date | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<{ id: string; name: string; url: string } | null>(null);
  const [savingLink, setSavingLink] = useState(false);

  const brands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.brand && set.add(p.brand));
    return [...set];
  }, [products]);

  const runScan = async () => {
    setLoading(true);
    try {
      const idxName: Record<string, Record<string, { price: number; link: string; name: string }>> = {};
      const candidatesByBrand: Record<string, { price: number; link: string; name: string }[]> = {};
      const idxUrl: Record<string, { price: number; link: string; name: string }> = {};
      const countsLocal: Record<string, number> = {};
      await Promise.all(
        brands.map(async (brandRaw) => {
          const slug = brandRaw.toLowerCase();
          try {
            const list = await fetchBrandFromSmarthint(brandRaw);
            countsLocal[slug] = list.length;
            candidatesByBrand[slug] = list;
            const m: Record<string, { price: number; link: string; name: string }> = {};
            for (const it of list) {
              const k = norm(it.name);
              if (!m[k] || it.price < m[k].price) {
                m[k] = { price: it.price, link: it.link, name: it.name };
              }
              const uk = normUrl(it.link);
              if (uk && (!idxUrl[uk] || it.price < idxUrl[uk].price)) {
                idxUrl[uk] = { price: it.price, link: it.link, name: it.name };
              }
            }
            idxName[slug] = m;
          } catch (e) {
            console.error("brand failed", slug, e);
            idxName[slug] = {};
            countsLocal[slug] = 0;
          }
        })
      );
      setCounts(countsLocal);

      const out: Row[] = products
        .filter((p) => (p as any).visible !== false)
        .map((p) => {
          const brandKey = p.brand.toLowerCase();
          const manualUrl = ((p as any).dentalcremer_url as string | null) || null;
          let match: { price: number; link: string; name: string } | undefined;
          let matchedBy: "url" | "name" | null = null;
          if (manualUrl) {
            match = idxUrl[normUrl(manualUrl)];
            if (match) matchedBy = "url";
          }
          if (!match) {
            match = idxName[brandKey]?.[norm(p.name)];
            if (match) matchedBy = "name";
          }
          if (!match) {
            match = findBestNameMatch(p.name, candidatesByBrand[brandKey] ?? []);
            if (match) matchedBy = "name";
          }
          const myPrice = p.promoPrice ?? p.price;
          const theirPrice = match?.price ?? null;
          const diff = theirPrice != null ? myPrice - theirPrice : null;
          const diffPct = theirPrice != null && theirPrice > 0 ? (diff! / theirPrice) * 100 : null;
          return {
            id: p.id,
            name: p.name,
            brand: p.brand,
            myPrice,
            theirPrice,
            diff,
            diffPct,
            link: match?.link ?? manualUrl ?? null,
            matchName: match?.name ?? null,
            manualUrl,
            matchedBy,
          };
        });

      // Fallback: para itens com URL manual que não casou, busca a página direto
      const unmatched = out.filter((r) => r.theirPrice == null && r.manualUrl);
      if (unmatched.length > 0) {
        try {
          const urls = Array.from(new Set(unmatched.map((r) => r.manualUrl!)));
          // Em lotes de 40 URLs por chamada para não estourar timeout
          const batchSize = 40;
          const urlMap: Record<string, { price: number | null; inStock: boolean; name: string | null }> = {};
          // A edge function vive no Lovable Cloud (projeto diferente do Supabase externo do app)
          const FN_URL = "https://psdemrltqmncgtlxijtm.supabase.co/functions/v1/price-check-urls";
          const FN_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzZGVtcmx0cW1uY2d0bHhpanRtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxODkzODYsImV4cCI6MjA5Mzc2NTM4Nn0.ws_7nnF6r-LJkJBSHBVoVzQ4MtGoBt8Hu7fixZhMshg";
          for (let i = 0; i < urls.length; i += batchSize) {
            const slice = urls.slice(i, i + batchSize);
            const res = await fetch(FN_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json", "Authorization": `Bearer ${FN_KEY}`, "apikey": FN_KEY },
              body: JSON.stringify({ urls: slice }),
            });
            if (!res.ok) throw new Error(`price-check-urls ${res.status}`);
            const data = await res.json();
            Object.assign(urlMap, data?.results || {});
          }
          for (const r of out) {
            if (r.theirPrice != null || !r.manualUrl) continue;
            const hit = urlMap[r.manualUrl];
            if (hit && hit.price != null && hit.inStock) {
              r.theirPrice = hit.price;
              r.diff = r.myPrice - hit.price;
              r.diffPct = hit.price > 0 ? (r.diff / hit.price) * 100 : null;
              r.link = r.manualUrl;
              r.matchName = hit.name;
              r.matchedBy = "url";
            }
          }
        } catch (e) {
          console.error("URL fallback failed", e);
        }
      }

      setRows(out);
      setLastRun(new Date());
      toast.success(`Varredura concluída: ${out.filter((r) => r.theirPrice != null).length} produtos comparados`);
    } catch (e: any) {
      toast.error(`Erro: ${e.message || e}`);
    } finally {
      setLoading(false);
    }
  };

  const saveManualLink = async () => {
    if (!editing) return;
    setSavingLink(true);
    const url = editing.url.trim() || null;
    const { error } = await supabase.from("products").update({ dentalcremer_url: url } as any).eq("id", editing.id);
    setSavingLink(false);
    if (error) {
      toast.error("Erro ao salvar link: " + error.message);
      return;
    }
    toast.success(url ? "Link vinculado" : "Link removido");
    // Update local row immediately
    setRows((rs) => rs.map((r) => (r.id === editing.id ? { ...r, manualUrl: url } : r)));
    setEditing(null);
    await refresh();
  };

  const filtered = useMemo(() => {
    let list = rows;
    if (filter === "higher") list = list.filter((r) => r.diff != null && r.diff > 0);
    else if (filter === "lower") list = list.filter((r) => r.diff != null && r.diff < 0);
    else if (filter === "missing") list = list.filter((r) => r.theirPrice == null);
    else if (filter === "linked") list = list.filter((r) => !!r.manualUrl);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((r) => r.name.toLowerCase().includes(q) || r.brand.toLowerCase().includes(q));
    }
    // Sort: do maior para o menor % de diferença (absoluto), sem correspondência ao final
    list = [...list].sort((a, b) => {
      if (a.diffPct == null && b.diffPct == null) return 0;
      if (a.diffPct == null) return 1;
      if (b.diffPct == null) return -1;
      return Math.abs(b.diffPct) - Math.abs(a.diffPct);
    });
    return list;
  }, [rows, filter, search]);

  const stats = useMemo(() => {
    const compared = rows.filter((r) => r.theirPrice != null);
    return {
      total: rows.length,
      compared: compared.length,
      higher: compared.filter((r) => (r.diff ?? 0) > 0).length,
      lower: compared.filter((r) => (r.diff ?? 0) < 0).length,
      equal: compared.filter((r) => (r.diff ?? 0) === 0).length,
      missing: rows.length - compared.length,
    };
  }, [rows]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Verificar Preços</h2>
          <p className="text-sm text-muted-foreground">
            Compara os preços dos seus produtos com os da Dental Cremer.
          </p>
        </div>
        <Button onClick={runScan} disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          {loading ? "Varrendo..." : "Fazer Varredura"}
        </Button>
      </div>

      {lastRun && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
          <div className="rounded-lg border bg-card p-3">
            <div className="text-muted-foreground text-xs">Comparados</div>
            <div className="text-lg font-bold">{stats.compared}/{stats.total}</div>
          </div>
          <div className="rounded-lg border bg-card p-3">
            <div className="text-muted-foreground text-xs">Meus mais caros</div>
            <div className="text-lg font-bold text-destructive">{stats.higher}</div>
          </div>
          <div className="rounded-lg border bg-card p-3">
            <div className="text-muted-foreground text-xs">Meus mais baratos</div>
            <div className="text-lg font-bold text-green-600">{stats.lower}</div>
          </div>
          <div className="rounded-lg border bg-card p-3">
            <div className="text-muted-foreground text-xs">Iguais</div>
            <div className="text-lg font-bold">{stats.equal}</div>
          </div>
          <div className="rounded-lg border bg-card p-3">
            <div className="text-muted-foreground text-xs">Sem correspondência</div>
            <div className="text-lg font-bold text-muted-foreground">{stats.missing}</div>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar produto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
            <SelectTrigger className="w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="higher">Meu preço mais caro</SelectItem>
              <SelectItem value="lower">Meu preço mais barato</SelectItem>
              <SelectItem value="missing">Sem correspondência</SelectItem>
              <SelectItem value="linked">Com link manual</SelectItem>
            </SelectContent>
          </Select>
          {lastRun && (
            <span className="text-xs text-muted-foreground ml-auto">
              Última varredura: {lastRun.toLocaleString("pt-BR")}
            </span>
          )}
        </div>
      )}

      {rows.length === 0 && !loading && (
        <div className="rounded-lg border bg-card p-12 text-center text-muted-foreground">
          Clique em <strong>Fazer Varredura</strong> para comparar os preços com a Dental Cremer.
        </div>
      )}

      {rows.length > 0 && (
        <div className="rounded-lg border bg-card text-xs">
          <Table>
            <TableHeader>
              <TableRow className="h-8">
                <TableHead className="py-1">Produto</TableHead>
                <TableHead className="py-1 w-[100px]">Meu preço</TableHead>
                <TableHead className="py-1 w-[120px]">Dental Cremer</TableHead>
                <TableHead className="py-1 w-[120px]">Diferença</TableHead>
                <TableHead className="py-1 w-[90px] text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.slice(0, 500).map((r) => (
                <TableRow key={r.id} className="h-9">
                  <TableCell className="py-1">
                    <div className="leading-tight">
                      <p className="font-medium truncate max-w-md flex items-center gap-1" title={r.name}>
                        {r.name}
                        {r.matchedBy === "url" && (
                          <span title="Vinculado manualmente"><Link2 className="h-3 w-3 text-primary inline" /></span>
                        )}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {r.brand}
                        {r.matchName && r.matchName.toLowerCase() !== r.name.toLowerCase() && (
                          <span className="ml-1 italic">→ {r.matchName}</span>
                        )}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="py-1 whitespace-nowrap">R$ {r.myPrice.toFixed(2)}</TableCell>
                  <TableCell className="py-1 whitespace-nowrap">
                    {r.theirPrice != null ? `R$ ${r.theirPrice.toFixed(2)}` : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="py-1 whitespace-nowrap">
                    {r.diff == null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : r.diff === 0 ? (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Igual</Badge>
                    ) : r.diff > 0 ? (
                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                        +R$ {r.diff.toFixed(2)} ({r.diffPct!.toFixed(1)}%)
                      </Badge>
                    ) : (
                      <Badge className="text-[10px] px-1.5 py-0 bg-green-600 hover:bg-green-700">
                        −R$ {Math.abs(r.diff).toFixed(2)} ({r.diffPct!.toFixed(1)}%)
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="py-1 text-right whitespace-nowrap">
                    {r.link && (
                      <a href={r.link} target="_blank" rel="noreferrer" title={r.matchName ?? "Ver na Dental Cremer"} className="inline-block mr-1.5">
                        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground inline" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditing({ id: r.id, name: r.name, url: r.manualUrl ?? "" })}
                      title={r.manualUrl ? "Editar vínculo manual" : "Vincular URL da Dental Cremer"}
                      className="inline-flex"
                    >
                      {r.manualUrl ? (
                        <Link2 className="h-3.5 w-3.5 text-primary hover:opacity-80 inline" />
                      ) : (
                        <Link2Off className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground inline" />
                      )}
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {filtered.length > 500 && (
            <div className="p-3 text-center text-xs text-muted-foreground">
              Mostrando 500 de {filtered.length} resultados. Refine a busca.
            </div>
          )}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Vincular produto à Dental Cremer</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground line-clamp-2">{editing.name}</p>
              <div className="space-y-1">
                <label className="text-xs font-medium">URL do produto na Dental Cremer</label>
                <Input
                  placeholder="https://www.dentalcremer.com.br/produto..."
                  value={editing.url}
                  onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                  autoFocus
                />
                <p className="text-[11px] text-muted-foreground">
                  Use quando o nome do produto não bate automaticamente (ex.: gramaturas/quantidades diferentes).
                  Deixe em branco para remover o vínculo.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={savingLink}>
              Cancelar
            </Button>
            <Button onClick={saveManualLink} disabled={savingLink}>
              {savingLink && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
