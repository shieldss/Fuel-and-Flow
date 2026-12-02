export const APP_VERSION='2.24.26';

function versionParts(version){
 if(typeof version!=='string'||!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version))throw Error('Invalid release version.');
 const parts=version.split('.').map(Number);
 if(!parts.every(Number.isSafeInteger))throw Error('Invalid release version.');
 return parts;
}

export function isNewerRelease(published,running=APP_VERSION){
 const a=versionParts(published),b=versionParts(running);
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];
 return false;
}

let checkCount=0;
export async function checkPublishedRelease(send=fetch){
 // A fresh URL also bypasses older service workers' exact-URL offline cache.
 const id=globalThis.crypto?.randomUUID?.()??(Date.now()+'-'+(++checkCount));
 const response=await send('./version.json?check='+id,{cache:'no-store',signal:AbortSignal.timeout?.(10000)});
 if(!response.ok)throw Error('Release check failed.');
 const latest=(await response.json())?.version;
 return {latest,available:isNewerRelease(latest)};
}
