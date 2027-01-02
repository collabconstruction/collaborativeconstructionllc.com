import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const controllerCode = source.slice(source.indexOf('  const createRevealController ='), source.indexOf('  const revealController ='));
function element(top=100, bottom=300) {
  const classes = new Set();
  return {classes, getAttribute:()=>null, classList:{add:(...names)=>names.forEach(n=>classes.add(n)),contains:n=>classes.has(n)}, getBoundingClientRect:()=>({top,bottom})};
}
function setup(reduced=false, supported=true, fonts) {
  const listeners={}, frames=[], observers=[];
  let now=0;
  class Observer {
    constructor(callback,options){this.callback=callback;this.options=options;this.targets=new Set();observers.push(this);}
    observe(el){this.targets.add(el);}
    unobserve(el){this.targets.delete(el);}
    enter(...els){this.callback(els.map(target=>({target,isIntersecting:true})));}
  }
  const window={scrollY:0,innerHeight:800,addEventListener:(name,fn)=>listeners[name]=fn};
  if(supported) window.IntersectionObserver=Observer;
  const context=vm.createContext({window,document:{fonts},performance:{now:()=>now},prefersReduced:reduced,IntersectionObserver:Observer,requestAnimationFrame:fn=>frames.push(fn)});
  vm.runInContext(controllerCode+'\nthis.controller=createRevealController();',context);
  return {context,controller:context.controller,get observer(){return observers.at(-1);},scroll(y,time){window.scrollY=y;now=time;listeners.scroll?.();},flush(){while(frames.length)frames.shift()();},clock(time){now=time;},listeners,frames};
}
test('normal scrolling plays a one-time entrance and never restarts it',()=>{
  const s=setup(),el=element();let count=0;s.controller.observe(el,()=>count++);
  s.scroll(10,50);s.flush();s.observer.enter(el);s.observer.enter(el);
  assert.equal(count,1);assert.equal(el.classes.has('reveal-instant'),false);assert.equal(s.observer.targets.has(el),false);
});

test('an entrance waits for slow fonts and reveals once after layout settles',async()=>{
  let resolveFonts;
  const ready=new Promise(resolve=>{resolveFonts=resolve;});
  const s=setup(false,true,{ready}),el=element();let count=0;
  s.controller.observe(el,()=>count++);
  assert.equal(s.observer.targets.size,0,'text cannot enter while font metrics can still change');
  resolveFonts();await ready;
  assert.ok(s.observer.targets.has(el));
  s.observer.enter(el);s.observer.enter(el);assert.equal(count,1);
  const later=element();s.controller.observe(later,()=>{});assert.ok(s.observer.targets.has(later));
});

test('failed fonts still allow fallback text to enter and reduced motion never waits',async()=>{
  const ready=Promise.reject(new Error('synthetic font failure'));
  const s=setup(false,true,{ready}),el=element();let shown=false;
  s.controller.observe(el,()=>shown=true);await ready.catch(()=>{});
  assert.ok(s.observer.targets.has(el));s.observer.enter(el);assert.ok(shown);
  const reduced=setup(true,true,{ready:new Promise(()=>{})});let immediate=false;
  reduced.controller.observe(element(),()=>immediate=true);assert.ok(immediate);
});
test('a fast fling does not cancel active entrances or bypass the next entrance',()=>{
  const s=setup(),active=element(),visible=element(),far=element(1600,1800);let seen=[];
  for(const [el,name] of [[active,'active'],[visible,'visible'],[far,'far']])s.controller.observe(el,()=>{seen.push(name);el.classList.add('is-in');});
  s.observer.enter(active);s.scroll(600,16);s.scroll(900,20);s.flush();
  assert.deepEqual(seen,['active']);assert.ok(active.classes.has('is-in'));
  assert.equal(active.classes.has('reveal-instant'),false);assert.equal(visible.classes.has('reveal-instant'),false);
  s.observer.enter(visible);assert.deepEqual(seen,['active','visible']);assert.ok(s.observer.targets.has(far));
  assert.equal(s.frames.length,0,'scrolling never schedules a reset of an active animation');
});
test('scroll speed and observer event ordering do not change the entrance state',()=>{
  for(const before of [true,false]){
    const s=setup(),el=element();let count=0;s.controller.observe(el,()=>count++);
    if(before)s.scroll(700,16);s.observer.enter(el);if(!before)s.scroll(700,16);s.flush();
    assert.equal(count,1);assert.equal(el.classes.has('reveal-instant'),false);
    assert.equal(s.listeners.scroll,undefined,'entrances have no velocity cutoff');
  }
});
test('reduced motion and missing observer support show content immediately without scroll work',()=>{
  for(const flags of [[true,true],[false,false]]){const s=setup(...flags);let shown=false;s.controller.observe(element(),()=>shown=true);assert.ok(shown);assert.equal(s.listeners.scroll,undefined);}
});
test('mobile process steps wait for their own visibility instead of a whole-timeline timer',()=>{
  const s=setup(),timeline=element(),steps=[element(),element(1400,1600)];
  Object.assign(s.context,{$:()=>timeline,$$:selector=>selector==='.process__step'?steps:[]});
  const init=source.slice(source.indexOf('  const revealController ='),source.indexOf('  /* ----------------------------------------------------------------------\n     Drawn elements:'));
  vm.runInContext(init,s.context);
  assert.ok(timeline.classes.has('is-individual'));assert.ok(s.observer.targets.has(steps[0]));assert.ok(s.observer.targets.has(steps[1]));
  s.observer.enter(steps[0]);assert.ok(steps[0].classes.has('is-step-in'));assert.equal(steps[1].classes.has('is-step-in'),false);
});

test('a heading inside a revealing box shares the box trigger rather than racing a second observer',()=>{
  const s=setup(),owner=element(),word=element();owner.dataset={};owner.matches=()=>false;
  const heading={parentElement:{closest:()=>owner}};
  Object.assign(s.context,{$:()=>null,$$:selector=>selector==='[data-reveal]'?[owner]:[]});
  const init=source.slice(source.indexOf('  const revealController ='),source.indexOf('  /* ----------------------------------------------------------------------\n     Drawn elements:'));
  vm.runInContext(init,s.context);
  Object.assign(s.context,{wrapped:[{el:heading,words:[word]}],show:item=>item.words.forEach(w=>w.classList.add('is-in'))});
  const start=source.indexOf('    wrapped.forEach(item => {');
  vm.runInContext(source.slice(start,source.indexOf('\n  }\n',start)),s.context);
  assert.equal(s.observer.targets.size,1);assert.ok(s.observer.targets.has(owner));assert.equal(word.classes.has('is-in'),false);
  s.observer.enter(owner);assert.ok(owner.classes.has('is-in'));assert.ok(word.classes.has('is-in'));
});
