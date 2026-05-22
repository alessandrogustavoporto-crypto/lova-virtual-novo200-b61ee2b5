import { createClient } from '@supabase/supabase-js';
const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);
// Search products by name/description containing ss white
const all = [];
for (let from=0;;from+=1000){
  const {data,error}=await sb.from('products').select('id,name,brand').range(from,from+999);
  if(error||!data||!data.length) break;
  all.push(...data); if(data.length<1000) break;
}
const matches = all.filter(p=>/ss[\s\-]?white/i.test(p.name||'') && p.brand!=='SS White');
console.log('total products:', all.length);
console.log('ss white name but other brand:', matches.length);
const byBrand={};
for(const m of matches){byBrand[m.brand]=(byBrand[m.brand]||0)+1;}
console.log(byBrand);
console.log(matches.slice(0,10));
