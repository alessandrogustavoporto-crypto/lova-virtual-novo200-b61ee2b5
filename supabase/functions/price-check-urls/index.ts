// Fetches a list of Dental Cremer product URLs directly and extracts price/stock.
// Used as fallback for products whose brand scan doesn't return them
// (e.g. brand="Sem marca" or items missing from the Smarthint hotsite).
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';

async function fetchPrice(url: string): Promise<{ price: number | null; inStock: boolean; name: string | null }> {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) return { price: null, inStock: false, name: null };
    const html = await res.text();
    const inStock = /"availability"\s*:\s*"https?:\/\/schema\.org\/InStock"/i.test(html) || /InStock/.test(html);

    // Try JSON-LD price first (lowest among offers)
    let price: number | null = null;
    const offers = [...html.matchAll(/"price"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?/g)].map(m => parseFloat(m[1])).filter(p => p > 0);
    if (offers.length) price = Math.min(...offers);

    // Fallback: data-price-amount (final price)
    if (price == null) {
      const dpa = [...html.matchAll(/data-price-amount="([0-9.]+)"/g)].map(m => parseFloat(m[1])).filter(p => p > 0);
      if (dpa.length) price = Math.min(...dpa);
    }

    const nameM = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i) || html.match(/<title>([^<]+)<\/title>/i);
    const name = nameM ? nameM[1].replace(/\s*-\s*Dental Cremer.*$/i, '').trim() : null;
    return { price: price, inStock, name };
  } catch {
    return { price: null, inStock: false, name: null };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const body = await req.json().catch(() => ({}));
    const urls: string[] = Array.isArray(body.urls) ? body.urls.filter((u: any) => typeof u === 'string' && u) : [];
    const out: Record<string, { price: number | null; inStock: boolean; name: string | null }> = {};

    // Concurrency limit
    const CONCURRENCY = 8;
    let i = 0;
    async function worker() {
      while (i < urls.length) {
        const idx = i++;
        const url = urls[idx];
        out[url] = await fetchPrice(url);
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker));

    return new Response(JSON.stringify({ ok: true, results: out }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
