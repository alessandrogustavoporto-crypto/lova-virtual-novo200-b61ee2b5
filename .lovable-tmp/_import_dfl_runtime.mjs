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
const BRAND = 'DFL';

function decode(s){return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCharCode(parseInt(d,10)));}

async function fetchHtml(url){
  const { stdout } = await execFileP('curl',['-sL','--max-time','30','-A',UA,url],{ maxBuffer:60*1024*1024 });
  return stdout;
}

async function collectUrls(){ return ["https://www.dentalcremer.com.br/adesivo-vega-ortho-uv-alpha-etch-dfl-109847.html","https://www.dentalcremer.com.br/anestesico-prilonest-3-dfl-237634.html","https://www.dentalcremer.com.br/barreira-gengival-total-blanc-dfl-117678.html","https://www.dentalcremer.com.br/dessensibilizante-total-blanc-office-2-dfl-394733.html","https://www.dentalcremer.com.br/fluor-em-gel-flugel-dfl-375732.html","https://www.dentalcremer.com.br/fluor-em-gel-fluor-gel-dfl-375718.html","https://www.dentalcremer.com.br/ionomero-de-vidro-restaurador-vitro-molar-dfl-480115.html","https://www.dentalcremer.com.br/resina-orion-dfl-dc26637.html","https://www.dentalcremer.com.br/resina-sigma-flow-dfl-dc26638.html","https://www.dentalcremer.com.br/resina-sirius-z-dfl-dc26639.html","https://www.dentalcremer.com.br/tira-de-lixa-de-aco-dfl-dc25874.html","https://www.dentalcremer.com.br/grampo-para-isolamento-ks-dent-dfl-dc27362.html","https://www.dentalcremer.com.br/clareador-total-blanc-home-c-nova-dfl-dc10403.html"]; }

function categoryFromName(name){
  const n = name.toLowerCase();
  if (/(anest[eé]sic|agulha gengival|articaine|lidoca|mepi|alphacaine|benzotop)/.test(n)) return 'anestesicos';
  if (/(alginato|silicone (de )?condensa|moldagem|moldeer|godiva|hidrocol|alginat)/.test(n)) return 'nao_sei';
  if (/(resina|cimento|adesivo|verniz|fluor|fl[uú]or|clareador|condicionador|[áa]cido|composit|profilaxia|sealant|dentina|esmalte)/.test(n)) return 'dentistica_estetica';
  if (/(luva|m[áa]scara|touca|campo|barreira|esterili|prote[cç][aã]o)/.test(n)) return 'descartavel';
  if (/(broca|ponta diamantada|disco)/.test(n)) return 'broca';
  if (/(alicate|forceps|fórceps|bisturi|cirurg)/.test(n)) return 'cirurgia';
  if (/(bracket|ortod|elast[ií]stico ortod)/.test(n)) return 'ortodontia';
  return 'sem_categoria';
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

function extractAllJsonLd(html){
  const re = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  const out = [];
  let m;
  while ((m = re.exec(html))){
    try { out.push(JSON.parse(m[1].trim())); } catch {}
  }
  return out;
}

function pickProductOrGroup(blocks){
  for (const b of blocks){
    if (b && (b['@type'] === 'ProductGroup' || b['@type'] === 'Product')) return b;
  }
  return null;
}

function extractImages(html, fallback){
  const set = new Set();
  if (fallback) {
    if (Array.isArray(fallback)) fallback.forEach(x => x && set.add(x));
    else set.add(fallback);
  }
  const re = /https:\/\/cdn\.dentalcremer\.com\.br\/produtos\/[0-9_\/a-z\-]+\.(?:jpg|jpeg|png|webp)/gi;
  let m; while((m = re.exec(html))) set.add(m[0]);
  return [...set].slice(0, 8);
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

function offerOf(item){
  const o = item?.offers;
  if (!o) return null;
  return Array.isArray(o) ? o[0] : o;
}

function offerPrice(offer){
  if (!offer) return 0;
  let price = parseFloat(offer.price || '0');
  if (Array.isArray(offer.priceSpecification)){
    const inst = offer.priceSpecification.find(x => /Installment/i.test(x.priceComponentType||''));
    if (inst?.price) price = parseFloat(inst.price);
  }
  return price;
}

function variantLabel(v){
  const ignore = new Set(['@type','sku','name','url','image','isVariantOf','offers','description','gtin','mpn','brand']);
  const parts = [];
  for (const k of Object.keys(v)){
    if (ignore.has(k)) continue;
    const val = v[k];
    if (typeof val === 'string') parts.push(val);
  }
  return parts.join(' / ') || v.name || 'Variação';
}

async function processUrl(url){
  const html = await fetchHtml(url);
  const blocks = extractAllJsonLd(html);
  const ld = pickProductOrGroup(blocks);
  if (!ld) return { url, skip: 'no_ld' };

  const brand = ld.brand?.name || '';
  if (brand.toUpperCase() !== BRAND) return { url, skip: `brand=${brand}` };

  const metaDesc = extractMetaDesc(html);
  if (nearExpiry(metaDesc)) return { url, skip: 'near_expiry' };

  const subtitle = extractSubtitle(html);
  const anvisa = extractAnvisa(metaDesc) || extractAnvisa(html);
  const name = (ld.name || '').trim();
  if (!name) return { url, skip: 'no_name' };

  if (ld['@type'] === 'ProductGroup'){
    const variants = Array.isArray(ld.hasVariant) ? ld.hasVariant : [];
    const inStock = variants.filter(v => {
      const o = offerOf(v);
      return (o?.availability || '').toLowerCase().includes('instock');
    });
    if (inStock.length === 0) return { url, skip: 'out_of_stock' };

    const firstOffer = offerOf(inStock[0]);
    const basePrice = offerPrice(firstOffer);
    if (!basePrice) return { url, skip: 'no_price' };

    const images = extractImages(html, ld.image || inStock.map(v=>v.image));

    return {
      url,
      type: 'group',
      name,
      description: metaDesc || ld.description || name,
      subtitle,
      price: basePrice,
      images: images.length ? images : ['/placeholder.svg'],
      anvisa,
      category: categoryFromName(name),
      variations: inStock.map((v,i) => ({
        name: variantLabel(v),
        sku: v.sku || null,
        price: offerPrice(offerOf(v)) || basePrice,
        display_order: i,
        in_stock: true,
      })),
    };
  }

  const offer = offerOf(ld);
  const availability = (offer?.availability || '').toLowerCase();
  if (!availability.includes('instock')) return { url, skip: 'out_of_stock' };
  const price = offerPrice(offer);
  if (!price) return { url, skip: 'no_price' };
  const images = extractImages(html, ld.image);
  return {
    url, type: 'simple', name,
    description: metaDesc || ld.description || name,
    subtitle, price,
    images: images.length ? images : ['/placeholder.svg'],
    anvisa,
    category: categoryFromName(name),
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
      if ((i+1)%10===0) console.log(`[${i+1}/${todo.length}] ok=${results.length} skip=${skipped.length}`);
    } catch(e){ skipped.push({url:todo[i], skip:'error:'+String(e).slice(0,80)}); }
  }
}
await Promise.all(Array.from({length:CONC}, worker));

fs.writeFileSync('.lovable-tmp/dfl_results.json', JSON.stringify(results,null,2));
fs.writeFileSync('.lovable-tmp/dfl_skipped.json', JSON.stringify(skipped,null,2));
console.log(`Parse: ok=${results.length} skipped=${skipped.length}`);
console.log('Skip reasons:', skipped.reduce((a,s)=>{a[s.skip]=(a[s.skip]||0)+1;return a;},{}));

let ins=0, fail=0, vins=0;
for (const r of results){
  const payload = {
    name: r.name,
    description: r.description,
    subtitle: r.subtitle,
    price: r.price,
    category: r.category,
    brand: 'DFL',
    anvisa_code: r.anvisa,
    images: r.images,
    in_stock: true,
    has_variations: r.type === 'group',
    dentalcremer_url: r.url,
    visible: true,
  };
  const { data, error } = await sb.from('products').insert(payload).select('id').single();
  if (error){ fail++; if(fail<=5) console.error(error.message, '|', r.name); continue; }
  ins++;
  if (r.type === 'group' && r.variations?.length){
    const rows = r.variations.map(v => ({ ...v, product_id: data.id }));
    const { error: ve } = await sb.from('product_variations').insert(rows);
    if (ve) console.error('var err:', ve.message, '|', r.name);
    else vins += rows.length;
  }
}
console.log(`Inseridos: ${ins} | variações: ${vins} | falhas: ${fail}`);
