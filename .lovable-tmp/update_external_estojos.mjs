import { createClient } from '@supabase/supabase-js';
const url = 'https://twmgmucyokzjufeuqcux.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM';
const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await supabase
  .from('products')
  .update({ category: 'instrumental' })
  .ilike('name', '%estojo%')
  .ilike('name', '%esteriliza%')
  .select('id,name,category');
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`Atualizados: ${data.length}`);
console.log(JSON.stringify(data.map(p => ({ name: p.name, category: p.category })), null, 2));
