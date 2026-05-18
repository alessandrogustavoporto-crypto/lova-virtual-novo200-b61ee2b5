import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);

const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';

async function fetchHtml(url) {
  const { stdout } = await execFileP('curl', ['-sL', '--max-time', '35', '-A', UA, url], { maxBuffer: 80 * 1024 * 1024 });
  return stdout;
}

function parseBalancedObject(html, marker) {
  const start = html.indexOf(marker);
  if (start < 0) return null;
  const firstBrace = html.indexOf('{', start);
  if (firstBrace < 0) return null;
  let depth = 0, inString = false, escaped = false;
  for (let i = firstBrace; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try { return JSON.parse(html.slice(firstBrace, i + 1)); } catch { return null; }
      }
    }
  }
  return null;
}

function parseSpConfig(html) {
  return parseBalancedObject(html, '"spConfig":') || parseBalancedObject(html, 'spConfig');
}

function variationRowsFromConfig(cfg, productId, fallbackPrice) {
  if (!cfg?.attributes || Object.keys(cfg.attributes).length === 0) return [];
  const attr = cfg.attributes[Object.keys(cfg.attributes)[0]];
  const skuMap = attr.skus || {};
  const opts = (attr.options || []).filter((option) => Array.isArray(option.products) && option.products.length > 0);

  return opts.map((option, index) => {
    const pid = String(option.products[0]);
    const prices = cfg.optionPrices?.[pid] || {};
    const oldPrice = prices.oldPrice?.amount ?? prices.basePrice?.amount ?? prices.finalPrice?.amount ?? fallbackPrice;
    const finalPrice = prices.finalPrice?.amount ?? prices.basePrice?.amount ?? oldPrice;
    return {
      product_id: productId,
      name: String(option.label || '').trim(),
      price: oldPrice == null ? fallbackPrice : Number(oldPrice),
      promo_price: finalPrice != null && oldPrice != null && Number(finalPrice) < Number(oldPrice) ? Number(finalPrice) : null,
      sku: skuMap[pid] || null,
      in_stock: true,
      display_order: index,
    };
  }).filter((row) => row.name);
}

const { data: products, error } = await sb
  .from('products')
  .select('id,name,brand,price,promo_price,has_variations,dentalcremer_url')
  .or('brand.ilike.%DFL%,name.ilike.%DFL%,dentalcremer_url.ilike.%dfl%')
  .order('name');
if (error) throw error;

const changed = [];
const skipped = [];
for (const product of products || []) {
  if (!product.dentalcremer_url) {
    skipped.push({ name: product.name, reason: 'sem URL' });
    continue;
  }

  const html = await fetchHtml(product.dentalcremer_url);
  const cfg = parseSpConfig(html);
  const rows = variationRowsFromConfig(cfg, product.id, product.price);
  const { data: current } = await sb
    .from('product_variations')
    .select('id,name,price,promo_price,sku,in_stock,display_order')
    .eq('product_id', product.id)
    .order('display_order');

  if (rows.length === 0) {
    if (product.has_variations || (current?.length || 0) > 0) {
      skipped.push({ name: product.name, reason: 'não encontrei spConfig ativo no site', current: current?.length || 0 });
    }
    continue;
  }

  const normalizedCurrent = (current || []).map(({ id, ...rest }) => rest);
  const normalizedRows = rows.map(({ product_id, ...rest }) => rest);
  if (JSON.stringify(normalizedCurrent) === JSON.stringify(normalizedRows) && product.has_variations === true) {
    continue;
  }

  await sb.from('product_variations').delete().eq('product_id', product.id);
  const { error: insertError } = await sb.from('product_variations').insert(rows);
  if (insertError) {
    skipped.push({ name: product.name, reason: insertError.message });
    continue;
  }

  const effectivePrices = rows.map((row) => row.promo_price ?? row.price).filter((value) => value != null).map(Number);
  const minEffective = effectivePrices.length ? Math.min(...effectivePrices) : Number(product.price);
  const { error: updateError } = await sb
    .from('products')
    .update({ has_variations: true, price: minEffective, promo_price: null })
    .eq('id', product.id);
  if (updateError) {
    skipped.push({ name: product.name, reason: updateError.message });
    continue;
  }
  changed.push({ name: product.name, variations: rows.map((r) => ({ name: r.name, price: r.price, promo_price: r.promo_price, sku: r.sku })) });
}

console.log(JSON.stringify({ changed, skipped }, null, 2));
