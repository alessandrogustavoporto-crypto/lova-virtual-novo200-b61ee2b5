import { createClient } from '@supabase/supabase-js';
const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);
const { data } = await sb.from('products').select('*').or('name.ilike.%blanc%,name.ilike.%clarea%');
console.log(JSON.stringify(data, null, 2));
for (const p of data || []) {
  const { data: v } = await sb.from('product_variations').select('*').eq('product_id', p.id);
  console.log('VARS for', p.name, JSON.stringify(v, null, 2));
}
