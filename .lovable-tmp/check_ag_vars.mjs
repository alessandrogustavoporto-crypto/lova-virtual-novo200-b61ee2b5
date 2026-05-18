import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const { data } = await sb.from('products').select('id,name,brand,price,dentalcremer_url,has_variations').ilike('name','Agulha Gengival%').order('brand');
for (const p of data) {
  const { data: vars } = await sb.from('product_variations').select('name,price,promo_price,in_stock,sku').eq('product_id', p.id).order('display_order');
  console.log(`\n[${p.brand}] ${p.name} | hasVar=${p.has_variations} | base=R$${p.price}`);
  console.log(`  URL: ${p.dentalcremer_url}`);
  vars?.forEach(v => console.log(`   - "${v.name}" R$${v.price} promo=${v.promo_price} stk=${v.in_stock} sku=${v.sku||'-'}`));
}
