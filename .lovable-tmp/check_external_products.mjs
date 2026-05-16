import { createClient } from '@supabase/supabase-js';
const url = 'https://twmgmucyokzjufeuqcux.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM';
const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await supabase
  .from('products')
  .select('id,name,category,brand,in_stock,expiry_date')
  .ilike('name', '%estojo%')
  .order('name')
  .limit(200);
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(JSON.stringify(data, null, 2));
