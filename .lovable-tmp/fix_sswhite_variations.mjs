import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const UA='Mozilla/5.0';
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
function priceFrom(pr, fallback){
  const old = pr?.oldPrice?.amount ?? pr?.basePrice?.amount ?? pr?.finalPrice?.amount ?? fallback ?? null;
  const fin = pr?.finalPrice?.amount ?? old;
  return { price: old, promo_price: (fin != null && old != null && Number(fin) < Number(old)) ? fin : null };
}

const { data: prods } = await sb.from('products').select('id,name,price,dentalcremer_url').eq('brand','SS White').eq('has_variations',true);
for (const p of prods||[]){
  if (!p.dentalcremer_url) continue;
  const html = await fetchHtml(p.dentalcremer_url);
  const cfg = parseBalancedObject(html, '"spConfig":') || parseBalancedObject(html, 'spConfig');
  if (!cfg?.attributes){ console.log('no spConfig', p.name); continue; }
  const attr = Object.values(cfg.attributes)[0];
  const opts = (attr?.options||[]).filter(o => Array.isArray(o.products) && o.products.length>0);
  if (!opts.length){ console.log('no opts', p.name); continue; }
  const newRows = opts.map((o,idx) => {
    const pid = String(o.products[0]);
    const pr = cfg.optionPrices?.[pid];
    const prices = priceFrom(pr, p.price);
    return { product_id: p.id, name: String(o.label||'').trim(), sku: pid, ...prices, in_stock: true, display_order: idx };
  });
  await sb.from('product_variations').delete().eq('product_id', p.id);
  const { error } = await sb.from('product_variations').insert(newRows);
  console.log(p.name, '->', newRows.map(r=>r.name).join(' | '), error?.message||'OK');
}
