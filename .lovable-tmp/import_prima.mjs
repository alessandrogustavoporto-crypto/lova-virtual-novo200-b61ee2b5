import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const UA='Mozilla/5.0';
const skipped = JSON.parse(fs.readFileSync('.lovable-tmp/angelus_skipped.json','utf8'));
const urls = skipped.filter(s=>s.skip==='brand=prima dental').map(s=>s.url);
console.log('Prima dental urls:', urls.length);

function decode(s){return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCharCode(parseInt(d,10)));}
async function fetchHtml(url){const {stdout}=await execFileP('curl',['-sL','--max-time','35','-A',UA,url],{maxBuffer:80*1024*1024});return stdout;}
function htmlToText(h){let s=h.replace(/<\s*br\s*\/?>/gi,'\n').replace(/<\/(p|div|h[1-6]|li|tr)>/gi,'\n').replace(/<li[^>]*>/gi,'• ').replace(/<h[1-6][^>]*>/gi,'\n').replace(/<[^>]+>/g,'');s=decode(s);return s.split('\n').map(l=>l.replace(/[ \t]+/g,' ').trim()).filter(Boolean).join('\n').trim();}
function extractDetalhes(html){let m=html.match(/<div[^>]+class="product attribute description"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);if(!m)m=html.match(/<div[^>]+class="product attribute description"[^>]*>([\s\S]*?)<\/div>/i);if(!m)return null;const t=htmlToText(m[1]);return t||null;}
function extractSubtitle(html){const m=html.match(/class="product attribute overview"[\s\S]*?<h2[^>]*class="value"[^>]*>([\s\S]*?)<\/h2>/i);if(!m)return null;let t=decode(m[1].replace(/<[^>]+>/g,'')).trim();t=t.replace(/\s*Ref[\.\:°º\s][\s\S]*$/i,'').trim();t=t.replace(/[\s\-–—.,;:]+$/,'').trim();return t||null;}
function extractMetaDesc(html){const m=html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);return m?decode(m[1]).trim():null;}
function extractAnvisa(text){if(!text)return null;const m=text.match(/ANVISA[^0-9]*([0-9][0-9\.\-\/]{4,})/i);return m?m[1].replace(/[^0-9]/g,''):null;}
function extractAllJsonLd(html){const re=/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;const out=[];let m;while((m=re.exec(html))){try{out.push(JSON.parse(m[1].trim()));}catch{}}return out;}
function pickProductOrGroup(blocks){for(const b of blocks){if(b&&(b['@type']==='ProductGroup'||b['@type']==='Product'))return b;}return null;}
function extractImages(html,fallback){const set=new Set();if(fallback){if(Array.isArray(fallback))fallback.forEach(x=>x&&set.add(x));else set.add(fallback);}const re=/https:\/\/cdn\.dentalcremer\.com\.br\/produtos\/[0-9_\/a-z\-]+\.(?:jpg|jpeg|png|webp)/gi;let m;while((m=re.exec(html)))set.add(m[0]);return [...set].slice(0,8);}
function nearExpiry(text){if(!text)return false;if(/vencendo|venc\.|pr[oó]ximo (do |ao )?vencimento/i.test(text))return true;const m=text.match(/[Vv]alidade[^0-9]{0,30}(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(!m)return false;const d=parseInt(m[1]),mo=parseInt(m[2])-1;let y=parseInt(m[3]);if(y<100)y+=2000;const dt=new Date(y,mo,d).getTime();return (dt-Date.now())/(1000*60*60*24)<90;}
function offerOf(item){const o=item?.offers;if(!o)return null;return Array.isArray(o)?o[0]:o;}
function offerPrice(offer){if(!offer)return 0;let price=parseFloat(offer.price||'0');if(Array.isArray(offer.priceSpecification)){const inst=offer.priceSpecification.find(x=>/Installment/i.test(x.priceComponentType||''));if(inst?.price)price=parseFloat(inst.price);}return price;}
function parseBalancedObject(html,marker){const s=html.indexOf(marker);if(s<0)return null;let i=html.indexOf('{',s);if(i<0)return null;let depth=0,inStr=false,esc=false;for(let j=i;j<html.length;j++){const c=html[j];if(inStr){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inStr=false;continue;}if(c==='"')inStr=true;else if(c==='{')depth++;else if(c==='}'){depth--;if(depth===0){try{return JSON.parse(html.slice(i,j+1));}catch{return null;}}}}return null;}
function variationsFromSpConfig(html,fallbackPrice){const cfg=parseBalancedObject(html,'"spConfig":')||parseBalancedObject(html,'spConfig');if(!cfg?.attributes)return null;const attr=Object.values(cfg.attributes)[0];const opts=(attr?.options||[]).filter(o=>Array.isArray(o.products)&&o.products.length>0);if(!opts.length)return null;return opts.map((o,i)=>{const pid=String(o.products[0]);const pr=cfg.optionPrices?.[pid];const old=pr?.oldPrice?.amount??pr?.basePrice?.amount??pr?.finalPrice?.amount??fallbackPrice??null;const fin=pr?.finalPrice?.amount??old;const promo=(fin!=null&&old!=null&&Number(fin)<Number(old))?Number(fin):null;return{name:String(o.label||'').trim()||`Opção ${i+1}`,sku:pid,price:old!=null?Number(old):(fallbackPrice??0),promo_price:promo,in_stock:true,display_order:i};});}
function categoryFromName(n){n=n.toLowerCase();if(/(broca|ponta diamantada|disco|multilaminada|carbide|diamantada)/.test(n))return 'broca';if(/kit/.test(n))return 'sem_categoria';return 'sem_categoria';}

async function processUrl(url){
  const html=await fetchHtml(url);
  const blocks=extractAllJsonLd(html);
  const ld=pickProductOrGroup(blocks);
  if(!ld)return {url,skip:'no_ld'};
  const metaDesc=extractMetaDesc(html);
  const detalhes=extractDetalhes(html);
  const fullText=`${metaDesc||''}\n${detalhes||''}`;
  if(nearExpiry(fullText))return {url,skip:'near_expiry'};
  const subtitle=extractSubtitle(html);
  const anvisa=extractAnvisa(detalhes)||extractAnvisa(metaDesc)||extractAnvisa(html);
  const name=(ld.name||'').trim();
  if(!name)return {url,skip:'no_name'};
  const description=detalhes||metaDesc||ld.description||name;
  if(ld['@type']==='ProductGroup'){
    const variants=Array.isArray(ld.hasVariant)?ld.hasVariant:[];
    const inStock=variants.filter(v=>(offerOf(v)?.availability||'').toLowerCase().includes('instock'));
    if(inStock.length===0)return {url,skip:'out_of_stock'};
    const basePrice=offerPrice(offerOf(inStock[0]));
    if(!basePrice)return {url,skip:'no_price'};
    const images=extractImages(html,ld.image||inStock.map(v=>v.image));
    const spVars=variationsFromSpConfig(html,basePrice);
    const variations=spVars&&spVars.length?spVars:inStock.map((v,i)=>({name:(v.name||`Opção ${i+1}`).trim(),sku:v.sku||null,price:offerPrice(offerOf(v))||basePrice,promo_price:null,in_stock:true,display_order:i}));
    return {url,type:'group',name,description,subtitle,price:basePrice,images:images.length?images:['/placeholder.svg'],anvisa,category:categoryFromName(name),variations};
  }
  const offer=offerOf(ld);
  if(!(offer?.availability||'').toLowerCase().includes('instock'))return {url,skip:'out_of_stock'};
  const price=offerPrice(offer);
  if(!price)return {url,skip:'no_price'};
  const images=extractImages(html,ld.image);
  return {url,type:'simple',name,description,subtitle,price,images:images.length?images:['/placeholder.svg'],anvisa,category:categoryFromName(name),sku:ld.sku||null};
}

const existing=new Set();
for(let from=0;;from+=1000){const {data,error}=await sb.from('products').select('dentalcremer_url').not('dentalcremer_url','is',null).range(from,from+999);if(error||!data||!data.length)break;for(const r of data)existing.add(r.dentalcremer_url);if(data.length<1000)break;}
const todo=urls.filter(u=>!existing.has(u));
console.log(`A processar: ${todo.length}`);

const results=[],skipped2=[];
let cursor=0;const CONC=6;
async function worker(){while(cursor<todo.length){const i=cursor++;try{const r=await processUrl(todo[i]);if(r.skip)skipped2.push(r);else results.push(r);}catch(e){skipped2.push({url:todo[i],skip:'error:'+String(e).slice(0,80)});}}}
await Promise.all(Array.from({length:CONC},worker));
console.log(`Parse ok=${results.length} skip=${skipped2.length}`);

let ins=0,fail=0,vins=0;
for(const r of results){
  const payload={name:r.name,description:r.description,subtitle:r.subtitle,price:r.price,category:r.category,brand:'Angelus',anvisa_code:r.anvisa,images:r.images,in_stock:true,has_variations:r.type==='group',dentalcremer_url:r.url,visible:true};
  const {data,error}=await sb.from('products').insert(payload).select('id').single();
  if(error){fail++;if(fail<=5)console.error(error.message,'|',r.name);continue;}
  ins++;
  if(r.type==='group'&&r.variations?.length){const rows=r.variations.map(v=>({...v,product_id:data.id}));const {error:ve}=await sb.from('product_variations').insert(rows);if(ve)console.error('var err:',ve.message);else vins+=rows.length;}
}
console.log(`Inseridos: ${ins} | variações: ${vins} | falhas: ${fail}`);
fs.writeFileSync('.lovable-tmp/prima_results.json',JSON.stringify(results,null,2));
fs.writeFileSync('.lovable-tmp/prima_skipped.json',JSON.stringify(skipped2,null,2));
