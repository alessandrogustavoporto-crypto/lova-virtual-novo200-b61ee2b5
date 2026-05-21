import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const UA='Mozilla/5.0 Chrome/120.0';

async function fetchHtml(url){const{stdout}=await execFileP('curl',['-sL','--max-time','30','-A',UA,url],{maxBuffer:60*1024*1024});return stdout;}

function buildSkuToLabel(html){
  // find spConfig JSON
  const m = html.match(/"spConfig":\s*(\{[\s\S]*?\})\s*,\s*"template"/);
  if (!m) return null;
  let cfg;
  try { cfg = JSON.parse(m[1]); } catch { return null; }
  const attrs = cfg.attributes || {};
  // map: childProductId -> [labels per attr]
  const prodLabels = {};
  for (const aid of Object.keys(attrs)){
    const a = attrs[aid];
    for (const opt of (a.options||[])){
      for (const pid of (opt.products||[])){
        if (!prodLabels[pid]) prodLabels[pid]=[];
        prodLabels[pid].push(opt.label);
      }
    }
    // collect sku map (same across attrs)
    var skuMap = a.skus || skuMap || {};
  }
  // skuMap: childProductId -> SKU string
  const skuToLabel = {};
  for (const pid of Object.keys(prodLabels)){
    const sku = skuMap?.[pid];
    if (sku) skuToLabel[String(sku)] = prodLabels[pid].join(' / ');
  }
  return skuToLabel;
}

const { data: prods } = await sb.from('products')
  .select('id,name,dentalcremer_url')
  .eq('brand','3M')
  .eq('has_variations', true)
  .not('dentalcremer_url','is',null);

console.log('Produtos 3M com variações:', prods.length);

let updated=0, noMap=0, noMatch=0;
for (const p of prods){
  try {
    const html = await fetchHtml(p.dentalcremer_url);
    const skuToLabel = buildSkuToLabel(html);
    if (!skuToLabel || !Object.keys(skuToLabel).length){ noMap++; console.log('SEM MAPA:', p.name); continue; }
    const { data: vars } = await sb.from('product_variations').select('id,name,sku').eq('product_id', p.id);
    for (const v of vars){
      const label = v.sku ? skuToLabel[String(v.sku)] : null;
      if (label && label !== v.name){
        await sb.from('product_variations').update({ name: label }).eq('id', v.id);
        updated++;
      } else if (!label){
        noMatch++;
      }
    }
  } catch(e){ console.error('err', p.name, String(e).slice(0,100)); }
}
console.log({ updated, noMap, noMatch });
