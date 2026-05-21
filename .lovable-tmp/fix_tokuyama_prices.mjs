import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');

async function fetchHtml(url){
  const { stdout } = await execFileP('curl',['-sL','--max-time','30','-A','Mozilla/5.0',url],{maxBuffer:60*1024*1024});
  return stdout;
}
function readJsonObj(s, start){
  let depth=0,inStr=false,esc=false;
  for(let i=start;i<s.length;i++){const c=s[i];
    if(inStr){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inStr=false;}
    else{if(c==='"')inStr=true;else if(c==='{')depth++;else if(c==='}'){depth--;if(depth===0)return s.slice(start,i+1);}}
  }
  return null;
}
function parseSpConfig(html){
  const key='"spConfig":';
  const idx=html.indexOf(key); if(idx<0)return null;
  const objStart=html.indexOf('{',idx+key.length);
  const raw=readJsonObj(html,objStart); if(!raw)return null;
  try{return JSON.parse(raw);}catch(e){return null;}
}

// Returns { skuToPrice: {sku: {price, oldPrice}}, defaultPrice: {price, oldPrice} }
function extractPrices(html){
  const sp = parseSpConfig(html);
  const skuToPrice = {};
  if (sp?.optionPrices){
    for (const [pid, info] of Object.entries(sp.optionPrices)){
      // find sku for pid
      const attrs = sp.attributes || {};
      let sku = null;
      for (const a of Object.values(attrs)){
        if (a.skus && a.skus[pid]){ sku = a.skus[pid]; break; }
      }
      const price = info?.finalPrice?.amount ?? info?.basePrice?.amount;
      const oldPrice = info?.oldPrice?.amount;
      if (sku && price != null) skuToPrice[String(sku)] = { price, oldPrice };
    }
  }
  // default product price from JSON-LD or meta
  let defaultPrice = null, defaultOld = null;
  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const m of ldMatches){
    try {
      const j = JSON.parse(m[1]);
      const arr = Array.isArray(j) ? j : [j];
      for (const it of arr){
        if (it['@type']==='Product' || it['@type']==='ProductGroup'){
          const offers = it.offers;
          if (offers){
            const ofs = Array.isArray(offers) ? offers : (offers['@type']==='AggregateOffer' && offers.offers) ? offers.offers : [offers];
            for (const of of ofs){
              const p = parseFloat(of.price);
              if (!isNaN(p) && (defaultPrice==null || p < defaultPrice)) defaultPrice = p;
            }
          }
        }
      }
    } catch{}
  }
  return { skuToPrice, defaultPrice };
}

const { data: prods } = await sb.from('products').select('id,name,price,has_variations,dentalcremer_url').ilike('brand','tokuyama').order('name');
console.log(`Produtos: ${prods.length}`);

let updP=0, updV=0;
for (const p of prods){
  if(!p.dentalcremer_url){console.log(`SKIP no url: ${p.name}`);continue;}
  const html = await fetchHtml(p.dentalcremer_url);
  const { skuToPrice, defaultPrice } = extractPrices(html);

  if (p.has_variations){
    const { data: vars } = await sb.from('product_variations').select('id,name,sku,price').eq('product_id',p.id);
    let prices = [];
    for (const v of vars||[]){
      const info = skuToPrice[String(v.sku)];
      if (!info) { console.log(`  ?sku ${v.sku} sem preço`); continue; }
      if (Number(v.price) !== Number(info.price)){
        const { error } = await sb.from('product_variations').update({ price: info.price }).eq('id',v.id);
        if (!error) updV++; else console.error(error.message);
      }
      prices.push(info.price);
    }
    // Update product base price to min of variations
    if (prices.length){
      const minP = Math.min(...prices);
      if (Number(p.price) !== minP){
        await sb.from('products').update({ price: minP }).eq('id',p.id);
        updP++;
      }
      console.log(`${p.name}: base R$${p.price} → R$${minP} | ${vars.length} var, ${prices.length} com preço`);
    }
  } else {
    if (defaultPrice && Number(p.price) !== defaultPrice){
      await sb.from('products').update({ price: defaultPrice }).eq('id',p.id);
      updP++;
      console.log(`${p.name}: R$${p.price} → R$${defaultPrice}`);
    } else {
      console.log(`${p.name}: ok (R$${p.price})`);
    }
  }
}
console.log(`\nProdutos atualizados: ${updP} | Variações atualizadas: ${updV}`);
