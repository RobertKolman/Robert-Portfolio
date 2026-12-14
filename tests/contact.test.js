import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorker} from '../worker/index.js';
const payload={name:'Test User',email:'test@example.com',service:'web',budget:'discuss',message:'Testovací zpráva pro portfolio.',consent:true,website:''};
const request=(data=payload)=>new Request('https://portfolio.example/api/inquiries',{method:'POST',headers:{Origin:'https://portfolio.example','Content-Type':'application/json'},body:JSON.stringify(data)});
const env={RESEND_API_KEY:'test-key',CONTACT_FROM:'Portfolio <contact@example.com>'};
test('custom-domain origin is allowed and foreign or missing origins are rejected',async(t)=>{
 const send=t.mock.method(globalThis,'fetch',async()=>Response.json({id:'custom-domain-test'}));
 const worker=createWorker({});
 const customRequest=origin=>new Request('https://kolmanrobert.cz/api/inquiries',{
  method:'POST',headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{})},body:JSON.stringify(payload)
 });
 assert.equal((await worker.fetch(customRequest('https://kolmanrobert.cz'),env)).status,200);
 for(const origin of ['https://unrelated.example','https://kolmanrobert.cz.attacker.example','http://kolmanrobert.cz',undefined]) {
  const response=await worker.fetch(customRequest(origin),env);
  assert.equal(response.status,403);
  assert.equal((await response.json()).error,'forbidden');
 }
 assert.equal(send.mock.callCount(),1);
});
test('email goes only to owner with visitor reply-to; no database required',async(t)=>{
 let sent;
 t.mock.method(globalThis,'fetch',async(url,options)=>{assert.equal(url,'https://api.resend.com/emails');sent=JSON.parse(options.body);return Response.json({id:'email-test'});});
 const response=await createWorker({}).fetch(request(),env);
 assert.equal(response.status,200);assert.deepEqual(sent.to,['KolmanRobert@seznam.cz']);assert.equal(sent.reply_to,payload.email);assert.ok(sent.text.includes(payload.message));
});
test('missing config and provider failure never report success',async(t)=>{
 assert.equal((await createWorker({}).fetch(request())).status,503);
 t.mock.method(globalThis,'fetch',async()=>Response.json({error:'failed'},{status:500}));
 assert.equal((await createWorker({}).fetch(request(),env)).status,503);
});
test('invalid and honeypot submissions never call email provider',async(t)=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>{throw Error('must not send');});
 for(const data of [{...payload,consent:false},{...payload,website:'spam'},{...payload,email:'invalid'}])assert.equal((await createWorker({}).fetch(request(data),env)).status,400);
 assert.equal(mock.mock.callCount(),0);
});
test('diagnostics distinguish configuration, auth, domain and provider failures without leaking secrets',async(t)=>{
 const logs=[];
 t.mock.method(console,'error',value=>logs.push(value));
 const worker=createWorker({});
 assert.equal((await (await worker.fetch(request(),{})).json()).code,'email_api_key_missing');
 assert.equal((await (await worker.fetch(request(),{RESEND_API_KEY:'test-key'})).json()).code,'email_sender_missing');
 let providerResponse;
 t.mock.method(globalThis,'fetch',async()=>providerResponse);
 for(const [status,message,code] of [
  [401,'API key is invalid','email_auth_failed'],
  [403,'The example.com domain is not verified.','email_sender_unverified'],
  [403,'You can only send testing emails to your own email address.','email_test_recipient_restricted'],
  [403,'Access token is missing required scopes.','email_permission_denied'],
  [429,'Too many requests','email_rate_limit'],
  [500,'Provider internal error','email_provider_unavailable'],
 ]) {
  providerResponse=Response.json({message},{status});
  const result=await worker.fetch(request(),env);
  assert.equal((await result.json()).code,code);
 }
 const output=logs.join(' ');
 for(const sensitive of ['test-key',payload.email,payload.name,payload.message,'example.com']) assert.ok(!output.includes(sensitive));
});
