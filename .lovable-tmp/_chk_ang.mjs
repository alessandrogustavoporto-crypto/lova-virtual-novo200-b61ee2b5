import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const { data: b } = await sb.from('brands').select('name').ilike('name','%angel%');
console.log('brands:', b);
const all=[];
for(let f=0;;f+=1000){const{data}=await sb.from('products').select('brand').ilike('brand','%angel%').range(f,f+999);if(!data||!data.length)break;all.push(...data);if(data.length<1000)break;}
const map={};for(const r of all)map[r.brand]=(map[r.brand]||0)+1;
console.log('product brand variants:', map, 'total:', all.length);
