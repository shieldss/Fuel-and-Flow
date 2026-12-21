import test from 'node:test';
import assert from 'node:assert/strict';
import {googleProfilePhoto,profileIdentity} from '../account-profile.js';

test('Google photo allowlist rejects non-HTTPS and non-Google image sources',()=>{
 const valid='https://lh3.googleusercontent.com/a/example';
 assert.equal(googleProfilePhoto(valid),valid);
 for(const invalid of [null,'javascript:alert(1)','http://lh3.googleusercontent.com/a/x','https://googleusercontent.com.evil.test/a','https://notgoogleusercontent.com/a','https://user@lh3.googleusercontent.com/a','https://lh3.googleusercontent.com:444/a','data:image/svg+xml,x']){
  assert.equal(googleProfilePhoto(invalid),'');
 }
});
test('account identity prefers verified full name and photo, without changing local profile',()=>{
 const local={name:'Local User'},session={name:' Example Full Name ',picture:'https://lh3.googleusercontent.com/a/example'};
 assert.deepEqual(profileIdentity(local,session),{name:'Example Full Name',initials:'EF',photo:session.picture,googleName:'Example Full Name',signedIn:true});
 assert.deepEqual(local,{name:'Local User'});
 assert.deepEqual(profileIdentity(local,null),{name:'Local User',initials:'LU',photo:'',googleName:'',signedIn:false});
 assert.equal(profileIdentity({},null).initials,'F');
 assert.equal(profileIdentity(local,{name:'',picture:'https://invalid.test/a'}).name,'Local User');
});
