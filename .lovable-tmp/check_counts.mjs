import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const { count: total } = await sb.from('products').select('*', { count: 'exact', head: true });
const { count: withUrl } = await sb.from('products').select('*', { count: 'exact', head: true }).not('dentalcremer_url','is',null);
const { count: withoutUrl } = await sb.from('products').select('*', { count: 'exact', head: true }).is('dentalcremer_url',null);
const { count: withSub } = await sb.from('products').select('*', { count: 'exact', head: true }).not('subtitle','is',null);
console.log({ total, withUrl, withoutUrl, withSub });
