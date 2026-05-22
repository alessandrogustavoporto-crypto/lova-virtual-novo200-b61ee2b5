import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');

function htmlToText(h){
  let s = h;
  s = s.replace(/<\s*br\s*\/?>/gi,'\n');
  s = s.replace(/<\/(p|div|h[1-6]|li|tr)>/gi,'\n');
  s = s.replace(/<li[^>]*>/gi,'• ');
  s = s.replace(/<h[1-6][^>]*>/gi,'\n');
  s = s.replace(/<[^>]+>/g,'');
  s = s.replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"')
       .replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>')
       .replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCharCode(parseInt(h,16)))
       .replace(/&#(\d+);/g,(_,d)=>String.fromCharCode(parseInt(d,10)));
  s = s.split('\n').map(l=>l.replace(/[ \t]+/g,' ').trim()).filter(Boolean).join('\n');
  return s.trim();
}

// Check both possible brand spellings
const brands = ['3M','SOLVENTUM','Solventum','3M Solventum'];
let prods = [];
for (const b of brands){
  const { data } = await sb.from('products').select('id,name,brand,dentalcremer_url').eq('brand',b);
  if (data?.length) prods = prods.concat(data);
}
// dedupe
const seen = new Set();
prods = prods.filter(p=>{ if(seen.has(p.id))return false; seen.add(p.id); return true; });
console.log('Found',prods.length,'Solventum/3M products');

let ok=0, fail=0;
for(const p of prods){
  if(!p.dentalcremer_url){console.log('SKIP no url:',p.name);continue;}
  try{
    const {stdout:html}=await execFileP('curl',['-sL','--max-time','30','-A','Mozilla/5.0',p.dentalcremer_url],{maxBuffer:60*1024*1024});
    let m = html.match(/<div[^>]+class="product attribute description"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
    if(!m) m = html.match(/<div[^>]+class="product attribute description"[^>]*>([\s\S]*?)<\/div>/i);
    if(!m){console.log('NO MATCH:',p.name);fail++;continue;}
    const text = htmlToText(m[1]);
    if(!text){console.log('EMPTY:',p.name);fail++;continue;}
    const {error:ue}=await sb.from('products').update({description:text}).eq('id',p.id);
    if(ue){console.error('UPD ERR',p.name,ue.message);fail++;}else{console.log('OK',p.name,'-',text.length,'chars');ok++;}
  }catch(e){console.error('ERR',p.name,e.message);fail++;}
}
console.log(`Done: ok=${ok} fail=${fail}`);
