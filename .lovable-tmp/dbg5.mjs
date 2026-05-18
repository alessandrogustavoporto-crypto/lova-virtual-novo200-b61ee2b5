import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const results = JSON.parse(fs.readFileSync('.lovable-tmp/agulha_results.json','utf8'));
let exists=0, missing=0;
for (const r of results) {
  const { data } = await sb.from('products').select('id').eq('dentalcremer_url', r.url).limit(1);
  if (data && data.length) exists++; else missing++;
}
console.log('In DB:', exists, 'Missing:', missing);
