import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);

const data = JSON.parse(fs.readFileSync('.lovable-tmp/subtitles.json', 'utf8'));
const entries = Object.entries(data);
console.log(`Aplicando ${entries.length} subtitles...`);
let ok = 0, fail = 0;
for (const [id, subtitle] of entries) {
  const { error } = await sb.from('products').update({ subtitle }).eq('id', id);
  if (error) { fail++; if (fail <= 3) console.error(error.message); } else ok++;
}
console.log(`ok=${ok} fail=${fail}`);
