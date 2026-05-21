import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
async function fetchHtml(url){const{stdout}=await execFileP('curl',['-sL','--max-time','30','-A','Mozilla/5.0 Chrome/120',url],{maxBuffer:60*1024*1024});return stdout;}
const html=await fetchHtml('https://www.dentalcremer.com.br/resina-z100tm-3m-solventum-dc10933.html');
const i=html.indexOf('"spConfig"');
console.log('spConfig at',i);
console.log(html.slice(i,i+200));
