import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);
const UA='Mozilla/5.0';
const url='https://www.dentalcremer.com.br/clareador-total-blanc-home-c-nova-dfl-dc10403.html';
const { stdout: html } = await execFileP('curl',['-sL','--max-time','35','-A',UA,url],{maxBuffer:80*1024*1024});

function parseBalanced(html, marker){
  const s=html.indexOf(marker); if(s<0)return null;
  const fb=html.indexOf('{',s); if(fb<0)return null;
  let d=0,inS=false,esc=false;
  for(let i=fb;i<html.length;i++){const c=html[i];
    if(inS){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inS=false;continue;}
    if(c==='"')inS=true;else if(c==='{')d++;else if(c==='}'){d--;if(d===0)return html.slice(fb,i+1);}}
  return null;
}
// JSON-LD
const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || [];
let descr=null, anvisa=null, name=null, brand=null;
for (const m of ldMatch) {
  try {
    const j = JSON.parse(m.replace(/<script[^>]*>/,'').replace(/<\/script>/,''));
    if (j['@type']==='Product') {
      name = j.name;
      descr = j.description;
      brand = j.brand?.name || j.brand;
    }
  } catch {}
}
// anvisa from page text
const aM = html.match(/Registro\s*Anvisa[^0-9]*([0-9]{6,})/i) || html.match(/ANVISA[^0-9]*([0-9]{8,})/i);
if (aM) anvisa = aM[1];
// images
const imgs = [...html.matchAll(/https:\/\/cdn\.dentalcremer\.com\.br\/produtos\/(?:210|550)\/[a-z0-9\-]+\.jpg/gi)].map(m=>m[0]);
const uniqImgs = [...new Set(imgs)];
// spConfig
const sp = parseBalanced(html, 'spConfig');
let variations = [];
if (sp) {
  // sanitize: spConfig is JSON-ish, but values might be quoted
  try {
    const cfg = JSON.parse(sp);
    const attrKey = Object.keys(cfg.attributes||{})[0];
    const attr = cfg.attributes[attrKey];
    const opts = (attr.options||[]).filter(o => Array.isArray(o.products) && o.products.length>0);
    for (const o of opts) {
      const pid = o.products[0];
      const op = cfg.optionPrices?.[pid] || {};
      const oldP = op.oldPrice?.amount;
      const finP = op.finalPrice?.amount;
      const sku = (attr.skus?.[pid]) || (cfg.skus?.[pid]);
      variations.push({ name: o.label, price: oldP, promo_price: finP < oldP ? finP : null, sku: String(sku||'') });
    }
  } catch(e){ console.error('spConfig parse err', e.message); }
}
console.log('NAME:', name);
console.log('BRAND:', brand);
console.log('ANVISA:', anvisa);
console.log('DESCR:', descr?.slice(0,300));
console.log('IMAGES:', uniqImgs);
console.log('VARIATIONS:', JSON.stringify(variations,null,2));
