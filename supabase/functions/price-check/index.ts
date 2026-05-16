// Scrapes Smarthint hotsite (shared by dentalcremer/golgran) for given brands
// and returns normalized name -> price map per brand for comparison.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const SHCODE = 'SH-743969';

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\bgolgran\b|\bmillennium\b|\bmillenium\b|\bvigodent\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchBrand(brandSlug: string) {
  const items: { name: string; price: number; link: string }[] = [];
  const seen = new Set<string>();
  for (let offset = 0; offset < 1200; offset += 42) {
    const url = `https://searches.smarthint.co/v3/hotsite?shcode=${SHCODE}&url=${encodeURIComponent(brandSlug)}&from=${offset}&size=42`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) break;
    const json = await res.json();
    const sr = json.SearchResult || {};
    const prods: any[] = sr.Products || [];
    if (prods.length === 0) break;
    for (const p of prods) {
      const id = p.Id || p.ProductId;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const avail = (p.Availability || '').toString().toLowerCase().replace(/\s+/g, '');
      if (avail !== 'instock') continue;
      const sale = Number(p.SalePrice || 0);
      const price = Number(p.Price || 0);
      const finalPrice = sale > 0 && sale < price ? sale : price;
      if (!finalPrice) continue;
      items.push({ name: p.Title, price: finalPrice, link: (p.Link || '').replace(/^\/\//, 'https://') });
    }
    if (prods.length < 42) break;
  }
  return items;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const body = await req.json().catch(() => ({}));
    const brands: string[] = Array.isArray(body.brands) && body.brands.length > 0
      ? body.brands
      : ['golgran'];

    const result: Record<string, { name: string; price: number; link: string }[]> = {};
    for (const b of brands) {
      const slug = b.toLowerCase().trim();
      try {
        result[b] = await fetchBrand(slug);
      } catch (e) {
        console.error('brand failed', b, e);
        result[b] = [];
      }
    }

    // Build normalized index
    const index: Record<string, Record<string, { price: number; link: string; name: string }>> = {};
    for (const [b, list] of Object.entries(result)) {
      index[b] = {};
      for (const it of list) {
        const k = norm(it.name);
        if (!index[b][k] || it.price < index[b][k].price) {
          index[b][k] = { price: it.price, link: it.link, name: it.name };
        }
      }
    }

    return new Response(JSON.stringify({ ok: true, index, counts: Object.fromEntries(Object.entries(result).map(([k, v]) => [k, v.length])) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
