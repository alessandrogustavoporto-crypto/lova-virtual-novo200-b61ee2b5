import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const {data}=await sb.from('categories').select('key,label').order('label');
console.log(data);
const {data:b}=await sb.from('brands').select('name').ilike('name','%3m%');
console.log('3m brand:',b);
const {data:b2}=await sb.from('brands').select('name').ilike('name','%solv%');
console.log('solv brand:',b2);
