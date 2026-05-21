import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');

const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
async function fetchHtml(url){const {stdout}=await execFileP('curl',['-sL','--max-time','40','-A',UA,url],{maxBuffer:80*1024*1024});return stdout;}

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

// Extract offers.price from JSON-LD Product blocks
function extractJsonLdPrice(html){
  const re=/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
  let m, prices=[];
  while((m=re.exec(html))){
    try{
      const j=JSON.parse(m[1].trim());
      const arr=Array.isArray(j)?j:[j];
      for(const it of arr){
        if(it['@type']!=='Product') continue;
        const offers=it.offers;
        if(!offers) continue;
        const list=Array.isArray(offers)?offers:[offers];
        for(const of of list){
          const p=parseFloat(of.price);
          if(!isNaN(p)) prices.push(p);
        }
      }
    }catch{}
  }
  return prices.length?Math.max(...prices):null; // pick highest to avoid installment leaks
}

const {data:prods}=await sb.from('products').select('id,name,price,has_variations,dentalcremer_url').ilike('brand','%tokuyama%').order('name');
let updP=0,updV=0;
for(const p of prods){
  if(!p.dentalcremer_url){console.log('SKIP',p.name);continue;}
  const html=await fetchHtml(p.dentalcremer_url);
  const sp=parseSpConfig(html);
  const ldPrice=extractJsonLdPrice(html);

  if(p.has_variations && sp?.optionPrices){
    // Build sku->price map
    const skuToPrice={};
    const attrs=sp.attributes||{};
    for(const [pid,info] of Object.entries(sp.optionPrices)){
      let sku=null;
      for(const a of Object.values(attrs)){if(a.skus && a.skus[pid]){sku=a.skus[pid];break;}}
      const price=info?.finalPrice?.amount ?? info?.basePrice?.amount;
      if(sku && price!=null) skuToPrice[String(sku)]={price};
    }
    const {data:vars}=await sb.from('product_variations').select('id,name,sku,price').eq('product_id',p.id);
    const prs=[];
    for(const v of vars||[]){
      const e=v.sku?skuToPrice[String(v.sku)]:null;
      if(e && Math.abs((v.price||0)-e.price)>0.01){
        await sb.from('product_variations').update({price:e.price}).eq('id',v.id);
        updV++;
      }
      if(e) prs.push(e.price); else if(v.price) prs.push(v.price);
    }
    if(prs.length){
      const minP=Math.min(...prs);
      if(Math.abs((p.price||0)-minP)>0.01){await sb.from('products').update({price:minP}).eq('id',p.id);updP++;console.log('PROD',p.name,p.price,'->',minP);}
    }
  } else if(ldPrice!=null){
    if(Math.abs((p.price||0)-ldPrice)>0.01){await sb.from('products').update({price:ldPrice}).eq('id',p.id);updP++;console.log('PROD',p.name,p.price,'->',ldPrice);}
  } else {
    console.log('NO PRICE',p.name);
  }
}
console.log({updP,updV});
