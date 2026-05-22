import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const items = JSON.parse(readFileSync('.lovable-tmp/_print_targets.json','utf8'));
// add the Kit Clareador (remove promo)
items.push({id:'48da4bab-f058-41b7-af51-5a7b631345f7',name:'Kit Clareador Power Bleaching Office 37% BM4 - Maquira',price:70.9,has_variations:false,target:70.9,clearPromo:true});

for(const it of items){
  const ratio = it.target / it.price;
  if(it.has_variations){
    const {data:vars}=await sb.from('product_variations').select('id,name,price').eq('product_id',it.id);
    for(const v of vars||[]){
      const np = Math.round(Number(v.price)*ratio*100)/100;
      await sb.from('product_variations').update({price:np}).eq('id',v.id);
    }
    await sb.from('products').update({price:it.target, promo_price:null}).eq('id',it.id);
    console.log(`VAR ${it.name}: ratio=${ratio.toFixed(3)} ${vars?.length||0} variações | base ${it.price}->${it.target}`);
  } else {
    const upd = {price:it.target};
    if(it.clearPromo) upd.promo_price = null;
    else upd.promo_price = null;
    await sb.from('products').update(upd).eq('id',it.id);
    console.log(`PROD ${it.name}: ${it.price}->${it.target}`);
  }
}
console.log('OK');
