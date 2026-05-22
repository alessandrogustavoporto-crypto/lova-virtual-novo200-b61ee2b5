import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const h=fs.readFileSync('/tmp/m.html','utf8');
function dec(s){return s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ');}
const re=/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;let m,ld;
while((m=re.exec(h))){try{const j=JSON.parse(m[1].trim());if(j['@type']==='ProductGroup'){ld=j;break;}}catch(e){}}
const variants=Object.values(ld.hasVariant||{});
const inStock=variants.filter(v=>{const o=Array.isArray(v.offers)?v.offers[0]:v.offers;return (o?.availability||'').includes('InStock');});
console.log('in stock variants:',inStock.length);
function price(o){let p=parseFloat(o.price||'0');if(Array.isArray(o.priceSpecification)){const i=o.priceSpecification.find(x=>/Installment/i.test(x.priceComponentType||''));if(i?.price)p=parseFloat(i.price);}return p;}
const first=Array.isArray(inStock[0].offers)?inStock[0].offers[0]:inStock[0].offers;
const basePrice=price(first);
const md=h.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
const desc=md?dec(md[1]):ld.description;
const sm=h.match(/class="product attribute overview"[\s\S]*?<h2[^>]*class="value"[^>]*>([\s\S]*?)<\/h2>/i);
let sub=sm?dec(sm[1].replace(/<[^>]+>/g,'')).trim():null;
if(sub){sub=sub.replace(/\s*Ref[\.\:°º\s][\s\S]*$/i,'').replace(/[\s\-–—.,;:]+$/,'').trim();}
const av=(desc.match(/ANVISA[^0-9]*([0-9][0-9\.\-\/]{4,})/i)||[])[1]?.replace(/[^0-9]/g,'')||null;
const imgs=new Set([ld.image]);const ir=/https:\/\/cdn\.dentalcremer\.com\.br\/produtos\/[0-9_\/a-z\-]+\.(?:jpg|jpeg|png|webp)/gi;let im;while((im=ir.exec(h)))imgs.add(im[0]);
const payload={name:ld.name,description:desc,subtitle:sub,price:basePrice,category:'descartavel',brand:'SSPlus',anvisa_code:av,images:[...imgs].slice(0,8),in_stock:true,has_variations:inStock.length>1,dentalcremer_url:'https://www.dentalcremer.com.br/mascara-cirurgica-descartavel-ssplus-dc26643.html',visible:true};
console.log('payload:',{...payload,images:payload.images.length});
const {data,error}=await sb.from('products').insert(payload).select('id').single();
if(error){console.error(error);process.exit(1);}
console.log('product id',data.id);
if(inStock.length>1){
  const rows=inStock.map((v,i)=>{const o=Array.isArray(v.offers)?v.offers[0]:v.offers;return{product_id:data.id,name:v.color||v.name,sku:v.sku||null,price:price(o)||basePrice,display_order:i,in_stock:true};});
  const {error:ve}=await sb.from('product_variations').insert(rows);
  if(ve)console.error(ve);else console.log('variations:',rows.length);
}
