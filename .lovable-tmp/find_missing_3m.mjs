import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const UA='Mozilla/5.0 Chrome/120.0';
async function fetchHtml(url){const{stdout}=await execFileP('curl',['-sL','--max-time','30','-A',UA,url],{maxBuffer:60*1024*1024});return stdout;}

const set=new Set();
for(const q of ['solventum','3m']){
  for(let p=1;p<=15;p++){
    const html=await fetchHtml(`https://www.dentalcremer.com.br/catalogsearch/result/?q=${q}&product_list_limit=96&p=${p}`);
    const matches=html.match(/href="(https:\/\/www\.dentalcremer\.com\.br\/[a-z0-9\-]+\.html)"/gi)||[];
    let added=0;
    for(const m of matches){
      const url=m.slice(6,-1);
      // Product links appear twice (image + name); just dedupe
      if(!set.has(url)){
        // Filter: must look like product (not category page). All product pages end in .html with slug
        set.add(url);added++;
      }
    }
    console.log(`q=${q} p=${p} novos=${added} total=${set.size}`);
    if(added===0&&p>1) break;
  }
}

// Filter only those likely 3M/solventum branded - keep all for now and check brand on fetch
const urls=[...set];
console.log('Total URLs únicas:',urls.length);

// Check which are in DB
const inDb=new Set();
for(let from=0;;from+=1000){
  const{data}=await sb.from('products').select('dentalcremer_url').not('dentalcremer_url','is',null).range(from,from+999);
  if(!data||!data.length)break;
  for(const r of data) inDb.add(r.dentalcremer_url);
  if(data.length<1000)break;
}
const missing=urls.filter(u=>!inDb.has(u));
console.log('Em DB:',urls.length-missing.length,'Faltando:',missing.length);
import fs from 'fs';
fs.writeFileSync('/tmp/missing_3m_urls.json',JSON.stringify(missing,null,2));
console.log('Primeiras 20 faltantes:');
missing.slice(0,20).forEach(u=>console.log(' ',u));
