import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');

const { data: prods, error } = await sb.from('products').select('id,name,dentalcremer_url').eq('brand','SSPlus');
if(error){console.error(error);process.exit(1);}
console.log('found',prods.length,'SSPlus products');
for(const p of prods){
  if(!p.dentalcremer_url){console.log('SKIP no url:',p.name);continue;}
  try{
    const {stdout:html}=await execFileP('curl',['-sL','--max-time','30','-A','Mozilla/5.0',p.dentalcremer_url],{maxBuffer:60*1024*1024});
    // Find "Detalhes" accordion content - it's usually within product attribute description
    // Try to extract the description section
    let m = html.match(/<div[^>]+class="product attribute description"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
    if(!m) m = html.match(/<div[^>]+class="product attribute description"[^>]*>([\s\S]*?)<\/div>/i);
    if(!m){console.log('NO MATCH:',p.name);continue;}
    let inner = m[1];
    // Remove the "value" wrapper if present
    const v = inner.match(/<div[^>]+class="value"[^>]*>([\s\S]*?)<\/div>\s*$/i);
    if(v) inner = v[1];
    // Decode entities
    const decoded = inner
      .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"')
      .replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
    const cleaned = decoded.trim();
    if(!cleaned){console.log('EMPTY:',p.name);continue;}
    const {error:ue}=await sb.from('products').update({description:cleaned}).eq('id',p.id);
    if(ue){console.error('UPD ERR',p.name,ue.message);}else{console.log('OK',p.name,'-',cleaned.length,'chars');}
  }catch(e){console.error('ERR',p.name,e.message);}
}
