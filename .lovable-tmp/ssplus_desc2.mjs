import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');

function htmlToText(h){
  let s = h;
  // line-break tags
  s = s.replace(/<\s*br\s*\/?>/gi,'\n');
  s = s.replace(/<\/(p|div|h[1-6]|li|tr)>/gi,'\n');
  s = s.replace(/<li[^>]*>/gi,'• ');
  s = s.replace(/<h[1-6][^>]*>/gi,'\n');
  // strip all remaining tags
  s = s.replace(/<[^>]+>/g,'');
  // decode entities
  s = s.replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"')
       .replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&aacute;/g,'á');
  // collapse whitespace
  s = s.split('\n').map(l=>l.replace(/[ \t]+/g,' ').trim()).filter(Boolean).join('\n');
  return s.trim();
}

const { data: prods } = await sb.from('products').select('id,name,dentalcremer_url').eq('brand','SSPLUS');
for(const p of prods){
  if(!p.dentalcremer_url){continue;}
  try{
    const {stdout:html}=await execFileP('curl',['-sL','--max-time','30','-A','Mozilla/5.0',p.dentalcremer_url],{maxBuffer:60*1024*1024});
    let m = html.match(/<div[^>]+class="product attribute description"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
    if(!m) m = html.match(/<div[^>]+class="product attribute description"[^>]*>([\s\S]*?)<\/div>/i);
    if(!m){console.log('NO MATCH:',p.name);continue;}
    const text = htmlToText(m[1]);
    if(!text){console.log('EMPTY:',p.name);continue;}
    const {error:ue}=await sb.from('products').update({description:text}).eq('id',p.id);
    if(ue)console.error('UPD ERR',p.name,ue.message);else console.log('OK',p.name,'-',text.length,'chars');
  }catch(e){console.error('ERR',p.name,e.message);}
}
