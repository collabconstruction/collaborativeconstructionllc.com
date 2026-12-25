import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code=fs.readFileSync(new URL('../worker/local-preview.js',import.meta.url),'utf8');
async function setup(type='text/html'){
  const calls=[],handlers=new Map();
  class HTMLRewriter {
    on(selector,handler){handlers.set(selector,handler);return this;}
    transform(response){return response;}
  }
  const context=vm.createContext({URL,Request,Response,HTMLRewriter});
  const site=new vm.SyntheticModule(['default'],function(){
    this.setExport('default',{fetch:async(request,env)=>{calls.push({request,env});return new Response('Preview',{headers:{'content-type':type,etag:'old-build'}});}});
  },{context});
  const wrapper=new vm.SourceTextModule(code,{context});
  await wrapper.link(()=>site);await wrapper.evaluate();
  return {api:wrapper.namespace.default,calls,handlers};
}
test('local preview refuses public hostnames and missing local mode before calling the site',async()=>{
  for(const [url,env] of [['https://example.com/',{INTAKE_LOCAL_TEST:'true'}],['http://localhost:8787/',{}]]){
    const s=await setup();const response=await s.api.fetch(new Request(url),env,{});
    assert.equal(response.status,403);assert.equal(s.calls.length,0);
  }
});
test('local HTML uses the official test widget and identifies the preview without passing email credentials',async()=>{
  const s=await setup();const db={},assets={},attachments={};
  const response=await s.api.fetch(new Request('http://localhost:8787/',{headers:{'if-none-match':'old-build','if-modified-since':'yesterday'}}),{
    INTAKE_LOCAL_TEST:'true',DB:db,ASSETS:assets,ATTACHMENTS:attachments,
    SEND_EMAIL:{send(){throw Error('Must never send');}},RESEND_API_KEY:'do-not-forward',BREVO_API_KEY:'do-not-forward'
  },{});
  assert.equal(response.headers.get('x-cc-preview'),'local');assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.headers.get('etag'),null);assert.equal(s.calls[0].request.headers.get('if-none-match'),null);assert.equal(s.calls[0].request.headers.get('if-modified-since'),null);
  assert.equal(s.calls[0].env.DB,db);assert.equal(s.calls[0].env.ASSETS,assets);assert.equal(s.calls[0].env.ATTACHMENTS,attachments);
  assert.deepEqual(Object.keys(s.calls[0].env).sort(),['ASSETS','ATTACHMENTS','DB','INTAKE_LOCAL_TEST']);
  const attrs={};s.handlers.get('.cf-turnstile').element({setAttribute:(k,v)=>attrs[k]=v});
  assert.equal(attrs['data-sitekey'],'1x00000000000000000000AA');
  let title='';s.handlers.get('title').element({prepend:v=>title=v});assert.match(title,/Local proposal/);
});
test('local static assets pass through without HTML rewriting',async()=>{
  const s=await setup('text/css');await s.api.fetch(new Request('http://127.0.0.1:8787/css/styles.css'),{INTAKE_LOCAL_TEST:'true'},{});
  assert.equal(s.handlers.size,0);
});
