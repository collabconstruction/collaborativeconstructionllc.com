import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const front=p=>Object.fromEntries([...read(p).split('---')[1].matchAll(/^([A-Za-z]+): (.+)$/gm)].map(([,k,v])=>[k,v.startsWith('"')?JSON.parse(v):v]));
const files=['src/index.njk','src/gallery.njk',...['home-additions-cape-cod','home-renovation-cape-cod','custom-home-builder-cape-cod','schedule-consultation'].map(p=>`src/${p}/index.njk`)];
test('homepage geography and requested metadata are exact, with consistent social previews',()=>{
 const d=front(files[0]);
 assert.equal(d.title,'General Contractor in Falmouth & Cape Cod | Collaborative Construction');
 assert.equal(d.description,'General contractor based in East Falmouth, MA, specializing in custom homes, additions and renovations throughout Cape Cod and the South Shore.');
 assert.equal(d.ogTitle,d.title);assert.equal(d.ogDescription,d.description);assert.equal(d.twitterDescription,d.description);
 assert.match(read(files[0]),/>Falmouth · Cape Cod, Massachusetts\.<\/p>/);
 const intro=read(files[0]).match(/<p class="hero__lede">([^<]+)<\/p>/)[1];
 for(const place of ['East Falmouth','Cape Cod','South Shore'])assert.ok(intro.includes(place));
});
test('public pages keep unique service/location metadata and existing canonical paths',()=>{
 const pages=files.map(front);
 assert.equal(new Set(pages.map(p=>p.title)).size,pages.length);
 assert.equal(new Set(pages.map(p=>p.description)).size,pages.length);
 assert.deepEqual(pages.map(p=>p.canonical),['/','/gallery/','/home-additions-cape-cod/','/home-renovation-cape-cod/','/custom-home-builder-cape-cod/','/schedule-consultation/']);
 for(const d of pages.slice(2,5)){assert.match(d.title,/Cape Cod/);assert.match(d.schemaName,/Cape Cod/);assert.equal(d.ogTitle,d.title);assert.equal(d.ogDescription,d.description);}
 assert.equal(pages.at(-1).noindex,'true');assert.equal(pages.at(-1).excludeFromSitemap,'true');
});
test('project geography is limited to the three locations confirmed by the owner on December 30',()=>{
 const projects=JSON.parse(read('src/_data/projects.json')).items;
 const confirmed={'Residential Exterior':'Falmouth, MA','Deck and Railings':'Falmouth, MA','Porches and Upper Balcony':'Mashpee, MA'};
 for(const p of projects){assert.equal(p.location,confirmed[p.title]||'',p.title);for(const img of p.images){assert.ok(img.alt.length>10);if(p.location)assert.ok(img.alt.includes(p.location));}if(p.location)assert.ok(p.shows.includes(p.location));}
});
test('service CTA line wrapping is fixed independently of animation state',()=>{
 const css=read('css/styles.css');assert.match(css,/\.svc-cta h2\[data-reveal-words\] \{ white-space: nowrap; text-wrap: nowrap; \}/);
 for(const f of files.slice(1,5))assert.match(read(f),/<h2 data-reveal-words>Discuss your project<\/h2>/);
});
