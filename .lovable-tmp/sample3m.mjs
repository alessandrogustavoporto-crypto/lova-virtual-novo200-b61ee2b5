import { createClient } from '@supabase/supabase-js';
const sb=createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const {data}=await sb.from('products').select('name,id').eq('brand','3M').eq('has_variations',true).limit(6);
for(const p of data){
  const {data:vs}=await sb.from('product_variations').select('name,sku').eq('product_id',p.id).order('display_order');
  console.log('\n'+p.name);
  for(const v of vs) console.log('  -',v.name,'(sku:',v.sku+')');
}
