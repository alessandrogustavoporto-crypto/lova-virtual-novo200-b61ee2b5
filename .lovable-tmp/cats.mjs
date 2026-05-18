import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const { data } = await sb.from('categories').select('key,label,active').order('display_order');
console.log(data);
const { data: byCat } = await sb.from('products').select('category').limit(2000);
const counts = {};
for (const r of byCat||[]) counts[r.category]=(counts[r.category]||0)+1;
console.log('product cats:', counts);
