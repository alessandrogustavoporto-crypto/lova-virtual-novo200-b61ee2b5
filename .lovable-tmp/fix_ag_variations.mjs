import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const UA='Mozilla/5.0';

async function fetchHtml(u){ const {stdout}=await execFileP('curl',['-sL','--max-time','30','-A',UA,u],{maxBuffer:60*1024*1024}); return stdout; }
function parseSpConfig(html){
  const s=html.indexOf('"spConfig":'); if(s<0) return null;
  let i=html.indexOf('{',s), depth=0, end=-1;
  for(let j=i;j<html.length;j++){const c=html[j]; if(c==='{')depth++; else if(c==='}'){depth--; if(depth===0){end=j+1;break}}}
  try { return JSON.parse(html.slice(i,end)); } catch { return null; }
}

const { data: products } = await sb.from('products').select('id,name,brand,dentalcremer_url,has_variations,price').ilike('name','Agulha Gengival%');

for (const p of products){
  if(!p.dentalcremer_url){ console.log('skip (no url):', p.name); continue; }
  let html; try { html = await fetchHtml(p.dentalcremer_url); } catch(e){ console.log('fetch err', p.name); continue; }
  const cfg = parseSpConfig(html);
  // delete existing variations
  await sb.from('product_variations').delete().eq('product_id', p.id);

  if (!cfg || !cfg.attributes || !Object.keys(cfg.attributes).length){
    await sb.from('products').update({ has_variations:false }).eq('id', p.id);
    console.log(`[no var] ${p.name}`);
    continue;
  }
  // Use first attribute (usually only one: tamanho/medida)
  const attrId = Object.keys(cfg.attributes)[0];
  const attr = cfg.attributes[attrId];
  const opts = (attr.options || []).filter(o => Array.isArray(o.products) && o.products.length > 0);
  const prices = cfg.optionPrices || {};
  const rows = [];
  for (let idx=0; idx<opts.length; idx++){
    const o = opts[idx];
    const pid = (o.products||[])[0];
    const pr = pid ? prices[pid] : null;
    const base = pr?.oldPrice?.amount ?? pr?.basePrice?.amount ?? pr?.finalPrice?.amount ?? p.price;
    const final = pr?.finalPrice?.amount ?? base;
    const promo = (final != null && base != null && final < base) ? final : null;
    rows.push({
      product_id: p.id,
      name: o.label,
      price: base,
      promo_price: promo,
      in_stock: true,
      display_order: idx,
    });
  }
  if (rows.length === 0){
    await sb.from('products').update({ has_variations:false }).eq('id', p.id);
    console.log(`[empty] ${p.name}`);
    continue;
  }
  if (rows.length === 1){
    // collapse to single
    await sb.from('products').update({ has_variations:false, price: rows[0].price, promo_price: rows[0].promo_price }).eq('id', p.id);
    console.log(`[single→base] ${p.name} : ${rows[0].name}`);
    continue;
  }
  const { error } = await sb.from('product_variations').insert(rows);
  if (error){ console.log('ins err', p.name, error.message); continue; }
  // update base price to min of variations
  const minP = Math.min(...rows.map(r=>r.promo_price ?? r.price));
  await sb.from('products').update({ has_variations:true, price: minP, promo_price:null }).eq('id', p.id);
  console.log(`[${rows.length} var] ${p.name}`);
  rows.forEach(r=>console.log(`   - ${r.name}  R$${r.price}${r.promo_price?` promo R$${r.promo_price}`:''}`));
}
