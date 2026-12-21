// Cloudflare-only entrypoint. Calls stay inside the account's private DO binding.
import {DurableObject} from 'cloudflare:workers';
import worker,{AccountOwner as AccountState} from './worker.js';
export class AccountOwner extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.account=new AccountState(ctx,env);}
 login(id,challenge){return this.account.login(id,challenge);}
 fetch(request){return this.account.fetch(request);}
}
export default worker;
