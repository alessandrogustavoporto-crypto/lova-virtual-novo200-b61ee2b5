import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
async function fetchHtml(url){const{stdout}=await execFileP('curl',['-sL','--max-time','30','-A','Mozilla/5.0 Chrome/120',url],{maxBuffer:60*1024*1024});return stdout;}
const html=await fetchHtml('https://www.dentalcremer.com.br/resina-z100tm-3m-solventum-dc10933.html');
const re=/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
let m;let i=0;while((m=re.exec(html))){i++;try{const j=JSON.parse(m[1].trim());console.log('---block',i,'type:',j['@type'],'keys:',Object.keys(j));}catch(e){console.log('---block',i,'PARSE ERR');}}
