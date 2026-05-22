import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const { data: brands } = await sb.from('brands').select('name').order('name');
console.log('brands:', brands.map(b=>b.name));
const all=[];
for(let f=0;;f+=1000){const {data}=await sb.from('products').select('brand').range(f,f+999); if(!data||!data.length)break; all.push(...data); if(data.length<1000)break;}
const map=new Map();
for(const r of all){const k=r.brand===null?'<NULL>':JSON.stringify(r.brand);map.set(k,(map.get(k)||0)+1);}
const brandNames=new Set(brands.map(b=>b.name.trim().toLowerCase()));
console.log('total products:', all.length);
const unmatched=[...map.entries()].filter(([k,v])=>{if(k==='<NULL>')return true; const v2=JSON.parse(k); return !brandNames.has(String(v2).trim().toLowerCase());});
console.log('unmatched brand values:', unmatched);
