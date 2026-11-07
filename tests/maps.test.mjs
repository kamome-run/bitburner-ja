import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {loadMapsCatalog} from '../scripts/maps-catalog.mjs';
const core=createRequire(import.meta.url)('../runtime/maps-core.js');
const catalog=loadMapsCatalog();
function model(){
 let document;
 class Text{nodeType=3;constructor(text){this.data=text;}get textContent(){return this.data;}}
 class Element{
  nodeType=1;children=[];attributes={};dataset={};events={};style={whiteSpace:'normal',cursor:'auto'};
  constructor(tag){this.tagName=tag.toUpperCase();}
  get childNodes(){return this.children;}
  appendChild(child){child.parentElement=this;this.children.push(child);return child;}
  replaceChildren(...children){for(const c of this.children)c.parentElement=null;this.children=[];for(const c of children)this.appendChild(c);}
  get textContent(){return this.children.map(c=>c.textContent).join('');}
  set textContent(value){this.replaceChildren(new Text(value));}
  setAttribute(k,v){this.attributes[k]=v;}
  getAttribute(k){return this.attributes[k]??null;}
  removeAttribute(k){delete this.attributes[k];}
  matches(selector){return selector==='.MuiTypography-root'&&(this.className||'').split(' ').includes('MuiTypography-root');}
  querySelector(selector){return all(this).find(e=>e!==this&&e.tagName===selector.toUpperCase())||null;}
  addEventListener(k,f){this.events[k]=f;}
  fire(k,event={}){this.events[k]?.({stopPropagation(){},preventDefault(){},...event});}
  click(){this.fire('click');}
  showModal(){this.open=true;}
  close(){this.open=false;this.fire('close');}
  remove(){const a=this.parentElement.children;a.splice(a.indexOf(this),1);this.parentElement=null;}
  focus(){}
  get isConnected(){let node=this;while(node){if(node===document.body)return true;node=node.parentElement;}return false;}
 }
 function all(node=document.body){return [node,...(node.children||[]).flatMap(c=>all(c))];}
 document={body:new Element('body'),head:new Element('head'),createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),createTextNode:value=>new Text(value),querySelectorAll:()=>all().filter(e=>e.matches?.('.MuiTypography-root'))};
 const host=document.body.appendChild(new Element('div'));host.id='root';
 function paragraph(value,pre=true){const p=host.appendChild(new Element('p'));p.className='MuiTypography-root';p.style.whiteSpace=pre?'pre':'normal';p.textContent=value;return p;}
 let invoked=0;
 function world(){
  for(let y=0;y<catalog.world.rows.length;y++){
   const row=catalog.world.rows[y],point=catalog.world.markers.find(m=>m.y===y);const p=paragraph('');
   if(!point){p.textContent=row;continue;}
   p.appendChild(new Text(row.slice(0,point.x)));const span=p.appendChild(new Element('span'));span.textContent=point.name[0];span.style.cursor=point.name==='Sector-12'?'auto':'pointer';span.addEventListener('click',()=>invoked++);p.appendChild(new Text(row.slice(point.x+1)));
  }
 }
 return {document,host,paragraph,world,all,invocations:()=>invoked};
}
test('world detector retains six original city coordinates and identifies the current city',()=>{
 const dom=model();dom.world();const scene=core.discover(dom.document,catalog,e=>e.style);
 assert.equal(scene.kind,'world');assert.equal(scene.markers.length,6);
 assert.deepEqual(scene.markers.map(({name,x,y})=>({name,x,y})),catalog.world.markers.map(({name,x,y})=>({name,x,y})));
 assert.equal(scene.markers.find(m=>m.current).name,'Sector-12');
 assert.equal(scene.markers.find(m=>m.name==='Aevum').element.style.cursor,'pointer');
});
test('city detector builds roads and named facilities without treating annotations as terrain',()=>{
 const dom=model();dom.paragraph('Sector-12',false);
 for(let y=0;y<10;y++){
  const p=dom.paragraph(y===0?'[a/b hospital]---o':'   |');
  if(y===2){p.textContent='   ';const marker=p.appendChild(dom.document.createElement('span'));marker.setAttribute('aria-label','Hospital');marker.textContent='H';p.appendChild(dom.document.createTextNode('---o'));}
 }
 const scene=core.discover(dom.document,catalog,e=>e.style);
 assert.equal(scene.kind,'city');assert.equal(scene.city,'Sector-12');assert.equal(scene.markers[0].name,'Hospital');assert.equal(scene.markers[0].x,3);
 assert.equal(scene.geometry.annotations[0].text,'a/b hospital');
 const annotationRoads=core.cityGeometry(['[a/b hospital]---o']).roads;assert.equal(annotationRoads.length,3);
});
test('readable map renders SVG without replacing original AA and routes only explicit user choices',()=>{
 const dom=model();dom.world();const original=dom.host.textContent;const context={document:dom.document,getComputedStyle:e=>e.style};vm.createContext(context);
 for(const name of ['maps-core','maps-browser'])vm.runInContext(fs.readFileSync(new URL(`../runtime/${name}.js`,import.meta.url),'utf8'),context);
 const maps=context.BitburnerJaMapsUI.mount({document:dom.document,catalog,getLocale:()=> 'ja'});maps.refresh();
 const launcher=dom.all().find(e=>e.dataset?.bitburnerJa==='maps-open');assert.equal(launcher.hidden,false);launcher.click();
 assert.ok(dom.all().some(e=>e.tagName==='SVG'));assert.equal(dom.all().filter(e=>e.tagName==='POLYGON').length,catalog.land.length);assert.equal(dom.invocations(),0);
 assert.equal(dom.host.textContent,original);assert.equal(dom.host.getAttribute('data-bitburner-ja-map-host'),'true');
 const current=dom.all().find(e=>e.tagName==='BUTTON'&&e.textContent.includes('Sector-12'));assert.equal(current.disabled,true);current.click();assert.equal(dom.invocations(),0);
 const aevum=dom.all().find(e=>e.tagName==='BUTTON'&&e.textContent==='Aevum');aevum.click();assert.equal(dom.invocations(),1);assert.equal(dom.all().filter(e=>e.tagName==='DIALOG').length,0);
 dom.host.replaceChildren();maps.refresh();assert.equal(launcher.hidden,true);assert.equal(dom.host.getAttribute('data-bitburner-ja-map-host'),null);
});
