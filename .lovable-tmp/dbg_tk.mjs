import { execFile } from 'child_process';
import { promisify } from 'util';
import { createClient } from '@supabase/supabase-js';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const url='https://www.dentalcremer.com.br/resina-palfique-lx5-tokuyama-dc25223.html';
const { stdout: html } = await execFileP('curl',['-sL','--max-time','30','-A','Mozilla/5.0',url],{maxBuffer:60*1024*1024});
const key='"spConfig":';
const idx=html.indexOf(key);
console.log('spConfig idx=',idx);
const objStart=html.indexOf('{', idx+key.length);
// balanced
let depth=0,inStr=false,esc=false,end=-1;
for(let i=objStart;i<html.length;i++){const c=html[i];if(inStr){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inStr=false;}else{if(c==='"')inStr=true;else if(c==='{')depth++;else if(c==='}'){depth--;if(depth===0){end=i;break;}}}}
const raw=html.slice(objStart,end+1);
console.log('raw length',raw.length);
try{const sp=JSON.parse(raw);const attrs=sp.attributes||{};const a=Object.values(attrs)[0];console.log('options sample:',a.options.slice(0,3));console.log('skus keys sample:',Object.entries(a.skus).slice(0,5));}catch(e){console.log('parse err',e.message);console.log(raw.slice(0,500));}

const { data: p } = await sb.from('products').select('id').eq('dentalcremer_url',url).single();
const { data: vars } = await sb.from('product_variations').select('id,name,sku').eq('product_id',p.id).limit(5);
console.log('DB vars sample:',vars);
