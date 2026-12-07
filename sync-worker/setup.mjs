import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {readFileSync,writeFileSync,lstatSync,chmodSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {syncAccessSecret} from '../device-sync.js';

const folder=fileURLToPath(new URL('.',import.meta.url));
const path=join(homedir(),'.fuel-and-flow-private-sync-key');
function wrangler(args,input){
 const result=spawnSync('npx',['--yes','wrangler@4.170.0',...args],{cwd:folder,input,stdio:[input?'pipe':'inherit','inherit','inherit']});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error('Wrangler did not complete. Fix the error above, then rerun this setup.');
}
try{
 try{writeFileSync(path,randomBytes(32).toString('hex')+'\n',{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
 if(!lstatSync(path).isFile())throw Error('The private key path is not a regular file. Stop and inspect it.');
 chmodSync(path,0o600);
 const key=readFileSync(path,'utf8').trim();
 if(!/^[0-9a-f]{64}$/.test(key))throw Error('The existing private key file is invalid. Do not replace it if already paired.');
 console.log('Deploying a separate private Sync Worker. Existing review and notification Workers are unchanged.');
 wrangler(['deploy']);
 wrangler(['secret','put','SYNC_ACCESS'],await syncAccessSecret(key)+'\n');
 console.log('Pair using the HTTPS Worker address above and the key saved at '+path+'. Keep this file private. Do not paste its contents into chat, GitHub or Cloudflare.');
}catch(err){console.error(err.message);process.exitCode=1;}
