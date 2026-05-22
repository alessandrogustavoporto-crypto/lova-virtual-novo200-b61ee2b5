import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const {data}=await sb.from('products').select('id,name,price,has_variations,dentalcremer_url').ilike('name','%Power Bleaching Office%');
console.log(JSON.stringify(data,null,2));
const {data:v}=await sb.from('product_variations').select('id,name,price,product_id').gte('price',27.98).lte('price',28.0);
console.log('vars near 27.99:',JSON.stringify(v,null,2));
