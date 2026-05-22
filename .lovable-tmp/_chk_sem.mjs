import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const all=[];
for(let f=0;;f+=1000){const {data}=await sb.from('products').select('id,name,brand').range(f,f+999); if(!data||!data.length)break; all.push(...data); if(data.length<1000)break;}
const sem=all.filter(p=>String(p.brand||'').trim().toLowerCase()==='sem marca');
console.log('count sem marca:', sem.length);
console.log('distinct cases:', [...new Set(sem.map(p=>p.brand))]);
