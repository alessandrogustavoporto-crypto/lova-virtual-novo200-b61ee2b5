import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const u = 'https://www.dentalcremer.com.br/microcanula-com-agulha-auxiliar-verve-medtech-dc39637.html';
const { data, error } = await sb.from('products').select('id,name,dentalcremer_url').eq('dentalcremer_url', u);
console.log({data, error});
const { count } = await sb.from('products').select('*', { count:'exact', head:true }).ilike('name','%microc%');
console.log('microc count:', count);
