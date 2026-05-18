import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const { data } = await sb.from('products').select('id,name,brand,category,anvisa_code,subtitle,price,dentalcremer_url,has_variations').ilike('name','Agulha Gengival%').order('brand');
console.log('Total Agulha Gengival na DB:', data?.length);
for (const p of data) {
  const { count } = await sb.from('product_variations').select('*',{count:'exact',head:true}).eq('product_id', p.id);
  console.log(` - [${p.brand}] ${p.name} | cat=${p.category} | anvisa=${p.anvisa_code||'-'} | sub="${p.subtitle||'-'}" | R$${p.price} | vars=${count}`);
}
