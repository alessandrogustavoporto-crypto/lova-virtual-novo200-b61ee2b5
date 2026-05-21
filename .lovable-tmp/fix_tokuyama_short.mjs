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
function buildSkuToShade(sp){
  const out={};
  const attrs=sp?.attributes||{};
  const first=Object.values(attrs)[0];
  if(!first)return out;
  const skuMap=first.skus||{};
  for(const opt of first.options||[]){
    for(const pid of opt.products||[]){
      const sku=skuMap[pid];
      if(sku) out[String(sku)]=opt.label;
    }
  }
  return out;
}

const { data: prods } = await sb.from('products').select('id,name,dentalcremer_url').ilike('brand','tokuyama').eq('has_variations',true);
console.log(`Produtos: ${prods.length}`);
let totalUpd=0;
for(const p of prods){
  if(!p.dentalcremer_url){console.log(`SKIP no url: ${p.name}`);continue;}
  const html=await fetchHtml(p.dentalcremer_url);
  const sp=parseSpConfig(html);
  if(!sp){console.log(`SKIP no spConfig: ${p.name}`);continue;}
  const map=buildSkuToShade(sp);
  const { data: vars } = await sb.from('product_variations').select('id,name,sku').eq('product_id',p.id);
  let upd=0;
  for(const v of vars||[]){
    const shade=map[String(v.sku)];
    if(!shade)continue;
    if(shade===v.name)continue;
    const { error } = await sb.from('product_variations').update({name:shade}).eq('id',v.id);
    if(!error) upd++; else console.error('err',error.message);
  }
  totalUpd+=upd;
  console.log(`${p.name}: ${upd}/${vars?.length||0} renomeadas`);
}
console.log(`Total: ${totalUpd}`);
