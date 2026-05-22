import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');

function htmlToText(h){
  let s = h.replace(/<\s*br\s*\/?>/gi,'\n').replace(/<\/(p|div|h[1-6]|li|tr)>/gi,'\n')
    .replace(/<li[^>]*>/gi,'• ').replace(/<h[1-6][^>]*>/gi,'\n').replace(/<[^>]+>/g,'')
    .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'")
    .replace(/&lt;/g,'<').replace(/&gt;/g,'>');
  return s.split('\n').map(l=>l.replace(/[ \t]+/g,' ').trim()).filter(Boolean).join('\n').trim();
}

const {data}=await sb.from('products').select('id,name,dentalcremer_url').ilike('name','Kit 3M%Express%Pasta Densa%');
console.log('found',data?.length);
for(const p of data||[]){
  const {stdout:html}=await execFileP('curl',['-sL','-A','Mozilla/5.0',p.dentalcremer_url],{maxBuffer:60*1024*1024});
  // Try greedy with broader pattern
  const m = html.match(/class="product attribute description"[\s\S]*?<div[^>]*class="value"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
  if(!m){console.log('still no match',p.name);continue;}
  const text = htmlToText(m[1]);
  console.log('len',text.length);
  const {error}=await sb.from('products').update({description:text}).eq('id',p.id);
  console.log(error?error.message:'OK '+p.name);
}
