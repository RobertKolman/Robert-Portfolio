import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorker} from '../worker/index.js';
const payload={name:'Test User',email:'test@example.com',service:'web',budget:'discuss',message:'Testovací zpráva pro portfolio.',consent:true,website:''};
const request=(data=payload)=>new Request('https://portfolio.example/api/inquiries',{method:'POST',headers:{Origin:'https://portfolio.example','Content-Type':'application/json'},body:JSON.stringify(data)});
const env={RESEND_API_KEY:'test-key',CONTACT_FROM:'Portfolio <contact@example.com>'};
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
