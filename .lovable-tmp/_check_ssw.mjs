import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const { data: prods } = await sb.from('products').select('id,name,has_variations,dentalcremer_url').eq('brand','SS White').eq('has_variations',true);
for (const p of prods||[]) {
  const { data: v } = await sb.from('product_variations').select('id,name,display_order').eq('product_id',p.id).order('display_order');
  console.log('\n##', p.name);
  console.log('URL:', p.dentalcremer_url);
  v?.forEach(x=>console.log(' -', JSON.stringify(x.name)));
}
