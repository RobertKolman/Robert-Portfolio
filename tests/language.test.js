import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveLanguage, initialLanguage, saveLanguage, LANGUAGE_KEY} from '../src/language.js';

test('Czech and Slovak locales use Czech; other locales use English',()=>{
  for (const locale of ['cs','cs-CZ','sk','sk-SK','SK-sk',' cs_CZ ']) assert.equal(resolveLanguage(null,locale),'cs');
  for (const locale of ['en','en-US','de-DE','pl','fr-FR']) assert.equal(resolveLanguage(null,locale),'en');
});
test('unknown language defaults to Czech and manual choice takes priority',()=>{
  for (const locale of [undefined,null,'','  ']) assert.equal(resolveLanguage(null,locale),'cs');
  assert.equal(resolveLanguage('en','cs-CZ'),'en');
  assert.equal(resolveLanguage('cs','en-US'),'cs');
  assert.equal(resolveLanguage('invalid','sk-SK'),'cs');
});
test('initial language uses primary browser preference and survives blocked storage',t=>{
  t.mock.getter(globalThis,'navigator',()=>({languages:['sk-SK','en-US'],language:'en-US'}));
  assert.equal(initialLanguage(),'cs');
  t.mock.getter(globalThis,'navigator',()=>({languages:['en-US','cs-CZ'],language:'cs-CZ'}));
  assert.equal(initialLanguage(),'en');
  t.mock.getter(globalThis,'navigator',()=>({languages:[],language:'sk'}));
  assert.equal(initialLanguage(),'cs');
});
test('manual choice is persisted when storage is available',t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const values=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)}});
  t.after(()=>previous?Object.defineProperty(globalThis,'localStorage',previous):delete globalThis.localStorage);
  saveLanguage('en');
  assert.equal(values.get(LANGUAGE_KEY),'en');
  t.mock.getter(globalThis,'navigator',()=>({languages:['cs-CZ']}));
  assert.equal(initialLanguage(),'en');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('Storage disabled');}});
  assert.doesNotThrow(()=>saveLanguage('en'));
  assert.equal(initialLanguage(),'cs');
});
