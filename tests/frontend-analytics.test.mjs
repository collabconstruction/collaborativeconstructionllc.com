import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const code = fs.readFileSync(new URL('../js/analytics.js', import.meta.url), 'utf8');
function setup(choice, context = {}, url = 'https://collaborativeconstructionllc.com/?email=private@example.com', referrer = '') {
  const scripts = [], nodes = [];
  function node(tag) { const n = {tag, listeners:{}, getBoundingClientRect(){return {height:0};}, classList:{add(){},remove(){}},setAttribute(){},appendChild(){},remove(){},addEventListener(k,v){this.listeners[k]=v;}}; nodes.push(n); return n; }
  const sandbox = {window:{__CC_ANALYTICS:{measurementId:'G-TEST',consent:{message:'Consent',accept:'Accept',decline:'Decline'}},ccIntakeContext:{currentPage:()=>'/adu-builder-cape-cod/',get:()=>context}},location:new URL(url),URL,Date,encodeURIComponent,setTimeout: f=>f(),requestAnimationFrame:f=>f(),localStorage:{getItem:()=>choice,setItem(){}},document:{referrer,readyState:'complete',addEventListener(){},getElementById:()=>null,createElement:node,head:{appendChild:s=>scripts.push(s)},body:{appendChild(){}},documentElement:{style:{setProperty(){}},classList:{add(){},remove(){}}}}};
  vm.runInNewContext(code,sandbox);
  return {window:sandbox.window,scripts,nodes};
}
test('unknown and denied consent cause no GA loader or queued events',()=>{
  for (const choice of [null,'denied']) {const s=setup(choice); assert.equal(s.scripts.length,0); assert.equal(s.window.ccTrack('generate_lead'),false); assert.equal(s.window.dataLayer,undefined);}
});
test('accept loads once and emits safe events without lead IDs or query strings',()=>{
  const s=setup(null); const accept=s.nodes.find(n=>n.textContent==='Accept'); accept.listeners.click(); accept.listeners.click();
  assert.equal(s.scripts.length,1);
  assert.equal(s.window.ccTrack('generate_lead',{lead_id:'secret-customer',form_location:'/?private'}),true);
  const log=JSON.stringify(s.window.dataLayer.map(v=>Array.from(v)));
  assert.ok(!log.includes('secret-customer')); assert.ok(!log.includes('private')); assert.ok(log.includes('/adu-builder-cape-cod/'));
});
test('consented attribution retains campaign labels and only the referrer origin',()=>{
  const s=setup('granted', {utm_source:'google',utm_medium:'cpc',utm_campaign:'winter_2026',referrer:'https://search.example/find?q=private@example.com'});
  const config=s.window.dataLayer.map(v=>Array.from(v)).find(v=>v[0]==='config')[2];
  assert.equal(config.campaign_source,'google'); assert.equal(config.campaign_medium,'cpc'); assert.equal(config.campaign_name,'winter_2026');
  assert.equal(config.page_referrer,'https://search.example');
  assert.equal(config.page_location,'https://collaborativeconstructionllc.com/adu-builder-cape-cod/');
  assert.equal(config.allow_google_signals,false); assert.equal(config.allow_ad_personalization_signals,false);
  assert.ok(!JSON.stringify(s.window.dataLayer.map(v=>Array.from(v))).includes('private'));
});
test('untrusted campaign values and non-HTTP referrers never enter GA configuration',()=>{
  const s=setup('granted',{utm_source:'private@example.com',utm_medium:'a'.repeat(81),utm_campaign:{toString:()=> 'customer'},referrer:'javascript:private'});
  const config=s.window.dataLayer.map(v=>Array.from(v)).find(v=>v[0]==='config')[2];
  for(const key of ['campaign_source','campaign_medium','campaign_name']) assert.ok(!(key in config));
  assert.equal(config.page_referrer,'');
});
test('an absent stored referrer falls back to the document origin without its path or query',()=>{
  const s=setup('granted',{},undefined,'https://partner.example/customer/private?email=private@example.com');
  const config=s.window.dataLayer.map(v=>Array.from(v)).find(v=>v[0]==='config')[2];
  assert.equal(config.page_referrer,'https://partner.example');
});
test('local previews never load the production analytics tag, even with granted consent',()=>{
  const s=setup('granted',{},'http://localhost:8787/');
  assert.equal(s.scripts.length,0); assert.equal(s.window.dataLayer,undefined); assert.equal(s.window.ccTrack('generate_lead'),false);
});
