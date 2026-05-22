import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXdtZ211Y3lva3pqdWZldXFjdXgiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc3Njg5NDI0MSwiZXhwIjoyMDkyNDcwMjQxfQ.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'.replace(/^.*$/,'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'));
const { data, error } = await sb.from('brands').update({name:'Tokuyama'}).eq('name','TOKUYAMA').select();
console.log(data, error);
// Also check all brands for case mismatches
const { data: brands } = await sb.from('brands').select('name');
const all=[];
for(let f=0;;f+=1000){const{data:d}=await sb.from('products').select('brand').range(f,f+999);if(!d||!d.length)break;all.push(...d);if(d.length<1000)break;}
const pset = new Set(all.map(r=>r.brand));
const bset = new Set(brands.map(b=>b.name));
const mismatches = [];
for (const p of pset) {
  if (!bset.has(p)) {
    const ci = [...bset].find(b => b.toLowerCase() === (p||'').toLowerCase());
    if (ci) mismatches.push({product:p, brand:ci});
  }
}
console.log('case mismatches:', mismatches);
