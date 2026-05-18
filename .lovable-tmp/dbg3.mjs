import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const since = new Date(Date.now() - 30*60*1000).toISOString();
const { data, count } = await sb.from('products').select('id,name,brand,dentalcremer_url', { count:'exact'}).gte('created_at', since).order('created_at',{ascending:false}).limit(150);
console.log('count last 30min:', count);
data?.slice(0,15).forEach(p=>console.log(' -', p.name, '|', p.brand, '|', p.dentalcremer_url));
