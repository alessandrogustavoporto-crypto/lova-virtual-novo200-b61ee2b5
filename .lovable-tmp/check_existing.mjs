import { createClient } from '@supabase/supabase-js';
const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);
const { data, error } = await sb.from('products').select('name,dentalcremer_url').eq('brand','DFL');
if(error){console.error(error);process.exit(1);}
console.log('count:',data.length);
for(const r of data) console.log(r.dentalcremer_url, '|', r.name);
