import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
const execFileP = promisify(execFile);

const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const BRAND = 'FAVA';

function decode(s){return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCharCode(parseInt(d,10)));}

async function fetchHtml(url){
  const { stdout } = await execFileP('curl',['-sL','--max-time','25','-A',UA,url],{ maxBuffer:40*1024*1024 });
  return stdout;
}

async function collectUrls(){
  const set = new Set();
  for (let p=1; p<=6; p++){
    const html = await fetchHtml(`https://www.dentalcremer.com.br/catalogsearch/result/?q=fava&product_list_limit=96&p=${p}`);
    const matches = html.match(/href="https:\/\/www\.dentalcremer\.com\.br\/[a-z0-9\-]+\.html"/gi) || [];
    let added = 0;
    for (const m of matches){
      const url = m.slice(6,-1);
      if (/-fava[\-\.]/i.test(url) && !set.has(url)) { set.add(url); added++; }
    }
    console.log(`p=${p} novos=${added} total=${set.size}`);
    if (added === 0 && p>1) break;
  }
  return [...set];
}

function categoryFromName(name){
  const n = name.toLowerCase();
  if (/(alicate|fio ortod|ortod|bracket|banda|elast)/.test(n)) return 'ortodontia';
  if (/(broca)/.test(n)) return 'broca';
  if (/(cirurgi|alavanca|forceps|fórceps|sindesm|seldin|heidbrink|bisturi|elev|destacador|alveolot)/.test(n)) return 'cirurgia';
  if (/(prevenc|profilaxia|escova)/.test(n)) return 'prevencao';
  if (/(estoj|bandeja|caixa|colgadura)/.test(n)) return 'descartavel';
  return 'instrumental';
}

function extractSubtitle(html){
  const m = html.match(/class="product attribute overview"[\s\S]*?<h2[^>]*class="value"[^>]*>([\s\S]*?)<\/h2>/i);
  if(!m) return null;
  let t = decode(m[1].replace(/<[^>]+>/g,'')).trim();
  t = t.replace(/\s*Ref[\.\:°º\s][\s\S]*$/i,'').trim();
  t = t.replace(/[\s\-–—.,;:]+$/,'').trim();
  return t || null;
}

function extractMetaDesc(html){
  const m = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
  return m ? decode(m[1]).trim() : null;
}

function extractAnvisa(text){
  if (!text) return null;
  const m = text.match(/ANVISA[^0-9]*([0-9][0-9\.\-\/]{4,})/i);
  return m ? m[1].replace(/[^0-9]/g,'') : null;
}

function extractJsonLdProduct(html){
  const re = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))){
    const s = m[1].trim();
    if (!s.includes('"Product"')) continue;
    try { return JSON.parse(s); } catch { return null; }
  }
  return null;
}

function extractImages(html, fallback){
  const set = new Set();
  if (fallback) set.add(fallback);
  const re = /https:\/\/cdn\.dentalcremer\.com\.br\/produtos\/[0-9_]+\.(?:jpg|jpeg|png|webp)/gi;
  let m; while((m = re.exec(html))) set.add(m[0]);
  return [...set].slice(0, 6);
}

function nearExpiry(text){
  if (!text) return false;
  const m = text.match(/[Vv]alidade[^0-9]{0,30}(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (!m) return false;
  const d = parseInt(m[1]), mo = parseInt(m[2])-1; let y = parseInt(m[3]);
  if (y < 100) y += 2000;
  const dt = new Date(y, mo, d).getTime();
  const days = (dt - Date.now())/(1000*60*60*24);
  return days < 90;
}

async function processUrl(url){
  const html = await fetchHtml(url);
  const ld = extractJsonLdProduct(html);
  if (!ld) return { url, skip: 'no_ld' };
  const brand = ld.brand?.name || '';
  if (brand.toUpperCase() !== BRAND) return { url, skip: `brand=${brand}` };
  const offer = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers;
  const availability = (offer?.availability || '').toLowerCase();
  if (!availability.includes('instock')) return { url, skip: 'out_of_stock' };
  const metaDesc = extractMetaDesc(html);
  if (nearExpiry(metaDesc)) return { url, skip: 'near_expiry' };
  const subtitle = extractSubtitle(html);
  const anvisa = extractAnvisa(metaDesc) || extractAnvisa(html);
  const images = extractImages(html, ld.image);
  let price = parseFloat(offer?.price || '0');
  if (Array.isArray(offer?.priceSpecification)){
    const inst = offer.priceSpecification.find(x => /Installment/i.test(x.priceComponentType||''));
    if (inst?.price) price = parseFloat(inst.price);
  }
  if (!price || !ld.name) return { url, skip: 'no_price_or_name' };
  return {
    url,
    name: ld.name.trim(),
    description: metaDesc || ld.description || ld.name,
    subtitle,
    price,
    images: images.length ? images : ['/placeholder.svg'],
    anvisa,
    category: categoryFromName(ld.name),
    sku: ld.sku || null,
  };
}

const urls = await collectUrls();
console.log(`URLs únicas: ${urls.length}`);

const existing = new Set();
for (let from=0;;from+=1000){
  const { data, error } = await sb.from('products').select('dentalcremer_url').not('dentalcremer_url','is',null).range(from, from+999);
  if (error || !data || !data.length) break;
  for (const r of data) existing.add(r.dentalcremer_url);
  if (data.length < 1000) break;
}
const todo = urls.filter(u => !existing.has(u));
console.log(`Já existem: ${urls.length - todo.length}. A processar: ${todo.length}`);

const results = [];
const skipped = [];
let cursor=0;
const CONC=6;
async function worker(){
  while (cursor < todo.length){
    const i = cursor++;
    try {
      const r = await processUrl(todo[i]);
      if (r.skip) skipped.push(r);
      else results.push(r);
      if ((i+1)%20===0) console.log(`[${i+1}/${todo.length}] ok=${results.length} skip=${skipped.length}`);
    } catch(e){ skipped.push({url:todo[i], skip:'error:'+String(e).slice(0,80)}); }
  }
}
await Promise.all(Array.from({length:CONC}, worker));

fs.writeFileSync('.lovable-tmp/fava_results.json', JSON.stringify(results,null,2));
fs.writeFileSync('.lovable-tmp/fava_skipped.json', JSON.stringify(skipped,null,2));
console.log(`Parse: ok=${results.length} skipped=${skipped.length}`);

let ins=0, fail=0;
for (const r of results){
  const payload = {
    name: r.name,
    description: r.description,
    subtitle: r.subtitle,
    price: r.price,
    category: r.category,
    brand: 'FAVA',
    anvisa_code: r.anvisa,
    images: r.images,
    in_stock: true,
    has_variations: false,
    dentalcremer_url: r.url,
    visible: true,
  };
  const { error } = await sb.from('products').insert(payload);
  if (error){ fail++; if(fail<=5) console.error(error.message, '|', r.name); }
  else ins++;
}
console.log(`Inseridos: ${ins} | falhas: ${fail}`);
