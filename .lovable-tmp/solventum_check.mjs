import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const {data}=await sb.from('products').select('dentalcremer_url').ilike('name','Kit 3M%Express%Pasta Densa%');
console.log('URL:',data[0].dentalcremer_url);
const {stdout:html}=await execFileP('curl',['-sLI','-A','Mozilla/5.0',data[0].dentalcremer_url]);
console.log(html.split('\n').slice(0,5).join('\n'));
