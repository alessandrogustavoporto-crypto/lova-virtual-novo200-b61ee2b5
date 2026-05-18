import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';
async function fetchHtml(u){ const {stdout}=await execFileP('curl',['-sL','--max-time','35','-A',UA,u],{maxBuffer:80*1024*1024}); return stdout; }
function parseBalancedObject(html, marker){
  const s=html.indexOf(marker); if(s<0) return null;
  let i=html.indexOf('{',s); if(i<0) return null;
  let depth=0, inStr=false, esc=false;
  for(let j=i;j<html.length;j++){
    const c=html[j];
    if(inStr){ if(esc) esc=false; else if(c==='\\') esc=true; else if(c==='"') inStr=false; continue; }
    if(c==='"') inStr=true;
    else if(c==='{') depth++;
    else if(c==='}'){ depth--; if(depth===0){ try{return JSON.parse(html.slice(i,j+1));}catch(e){ return null; } } }
  }
  return null;
}
function parseSpConfig(html){ return parseBalancedObject(html, '"spConfig":') || parseBalancedObject(html, 'spConfig'); }
function parseJsonLd(html){
 const re=/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi; const out=[]; let m;
 while((m=re.exec(html))){ try{ out.push(JSON.parse(m[1].trim())); }catch{} }
 return out;
}
function flattenLd(block){
 if(!block) return [];
 if(Array.isArray(block)) return block.flatMap(flattenLd);
 if(block['@graph']) return flattenLd(block['@graph']);
 return [block];
}
function skuByIdFromJsonLd(html){
 const map=new Map();
 for(const b of parseJsonLd(html).flatMap(flattenLd)){
  const vars=Array.isArray(b?.hasVariant) ? b.hasVariant : [];
  for(const v of vars){
   const id=(v.url||'').match(/-(\d+)\.html/)?.[1] || v.sku;
   if(id) map.set(String(id), v.sku || null);
  }
 }
 return map;
}
function priceFrom(pr, fallback){
 const old = pr?.oldPrice?.amount ?? pr?.basePrice?.amount ?? pr?.finalPrice?.amount ?? fallback ?? null;
 const fin = pr?.finalPrice?.amount ?? old;
 return { price: old, promo_price: (fin != null && old != null && Number(fin) < Number(old)) ? fin : null };
}
function actualVariations(cfg, skuMap, fallbackPrice){
 if(!cfg?.attributes) return [];
 const attrEntries = Object.entries(cfg.attributes);
 if(attrEntries.length === 0) return [];
 const attr = attrEntries[0][1];
 const opts = (attr.options || []).filter(o => Array.isArray(o.products) && o.products.length > 0);
 return opts.map((o, idx) => {
  const pid = String((o.products || [])[0] || '');
  const pr = cfg.optionPrices?.[pid];
  const prices = priceFrom(pr, fallbackPrice);
  return { name: String(o.label || '').trim(), sku: skuMap.get(pid) || pid || null, ...prices, in_stock: true, display_order: idx };
 }).filter(v => v.name);
}
const { data: products, error } = await sb.from('products').select('id,name,brand,price,promo_price,has_variations,dentalcremer_url').or('brand.ilike.%DFL%,name.ilike.%DFL%,dentalcremer_url.ilike.%dfl%').order('name');
if(error) throw error;
for(const p of products || []){
 const { data: current } = await sb.from('product_variations').select('name,price,promo_price,sku,in_stock,display_order').eq('product_id', p.id).order('display_order');
 if(!p.dentalcremer_url) continue;
 const html = await fetchHtml(p.dentalcremer_url);
 const cfg = parseSpConfig(html);
 const actual = actualVariations(cfg, skuByIdFromJsonLd(html), p.price);
 if((current?.length || 0) > 0 || actual.length > 0 || p.has_variations){
  console.log('\n###', p.name, '| has=', p.has_variations, '| current=', current?.length || 0, '| actual=', actual.length);
  console.log('URL:', p.dentalcremer_url);
  console.log('CURRENT:', JSON.stringify(current || [], null, 2));
  console.log('ACTUAL :', JSON.stringify(actual, null, 2));
 }
}
