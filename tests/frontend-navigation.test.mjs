import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const source=fs.readFileSync(new URL('../js/main.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('  $$(".nav-group").forEach'),source.indexOf('  /* ----------------------------------------------------------------------\n     Contour drift'));
function setup(){
  const handlers={},outside={},classes=new Set();
  const trigger={expanded:'false',addEventListener:(k,v)=>handlers['trigger:'+k]=v,setAttribute(k,v){if(k==='aria-expanded')this.expanded=v;},focus(){trigger.focused=true;}};
  const link={};
  const group={classList:{toggle(k,v){if(v)classes.add(k);else classes.delete(k);},contains:k=>classes.has(k)},contains:e=>e===trigger||e===link,addEventListener:(k,v)=>handlers[k]=v};
  // During focusout, the browser can report body while relatedTarget is the
  // submenu link about to receive focus. That timing caused the live failure.
  const document={activeElement:{},addEventListener:(k,v)=>outside[k]=v};
  vm.runInNewContext(code,{$$:()=>[group],$:()=>trigger,document});
  const open=()=>handlers['trigger:click']({stopPropagation(){}});
  return {handlers,outside,trigger,link,open};
}
test('moving focus into a service link does not hide it before pointer or keyboard activation',()=>{
  const s=setup();s.open();s.handlers.focusout({relatedTarget:s.link});assert.equal(s.trigger.expanded,'true');
});
test('leaving the group, an outside click and Escape still close the Services menu',()=>{
  for(const target of [{}]){const s=setup();s.open();s.handlers.focusout({relatedTarget:target});assert.equal(s.trigger.expanded,'false');}
  const outside=setup();outside.open();outside.outside.click({target:{}});assert.equal(outside.trigger.expanded,'false');
  const escape=setup();escape.open();escape.handlers.keydown({key:'Escape'});assert.equal(escape.trigger.expanded,'false');assert.equal(escape.trigger.focused,true);
});

test('a touch blur with no next focus target keeps the service link available until the click',()=>{
  const s=setup();s.open();s.handlers.focusout({relatedTarget:null});assert.equal(s.trigger.expanded,'true');
  s.outside.click({target:s.link});assert.equal(s.trigger.expanded,'true');
  s.outside.click({target:{}});assert.equal(s.trigger.expanded,'false');
});
