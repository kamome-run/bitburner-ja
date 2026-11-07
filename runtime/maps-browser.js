(function(root){
  'use strict';
  function mount({document,catalog,getLocale}){
    const core=BitburnerJaMapsCore;
    let scene=null,dialog=null,markedRows=[],markedHosts=[],timer=null;
    const label=key=>catalog.labels[key][getLocale()];
    const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
    const button=(text,click)=>{const e=make('button',text);e.type='button';e.addEventListener('click',click);return e;};
    const launcher=button(label('open'),open);launcher.dataset.bitburnerJa='maps-open';launcher.hidden=true;document.body.appendChild(launcher);
    const style=make('style');style.textContent='[data-bitburner-ja-ascii], [data-bitburner-ja-ascii] *{font-family:Consolas,"Cascadia Mono","Liberation Mono",monospace!important;letter-spacing:0!important;font-variant-ligatures:none!important;white-space:pre!important;overflow-wrap:normal!important;word-break:normal!important;line-height:1.05!important} [data-bitburner-ja-ascii]{width:max-content;min-width:max-content} [data-bitburner-ja-map-host]{overflow-x:auto;max-width:100%} [data-bitburner-ja="maps-open"]{position:fixed;right:16px;bottom:18px;z-index:19000;font:15px "Yu Gothic UI",sans-serif;padding:10px 18px;background:#143740;color:#e5ffff;border:1px solid #7de;cursor:pointer} [data-bitburner-ja="maps-open"][hidden]{display:none} #bitburner-ja-map{box-sizing:border-box;width:min(1180px,96vw);max-height:94vh;overflow:auto;padding:20px;background:#081a26;color:#e6faff;border:1px solid #73b5c9;font:15px/1.65 "Yu Gothic UI",Meiryo,sans-serif} #bitburner-ja-map::backdrop{background:#000c} #bitburner-ja-map header{display:flex;align-items:center;gap:16px} #bitburner-ja-map h2{flex:1;margin:0} #bitburner-ja-map button{font:inherit;padding:7px 12px;margin:4px;background:#143740;color:#e5ffff;border:1px solid #73b5c9;cursor:pointer} #bitburner-ja-map button:disabled{color:#ffd272;border-color:#ffd272;cursor:default} #bitburner-ja-map .map-scroll{overflow:auto;background:#0c2a3e;border:1px solid #427688} #bitburner-ja-map svg{width:100%;min-width:760px;display:block} #bitburner-ja-map .map-list{display:flex;flex-wrap:wrap;gap:5px} #bitburner-ja-map .map-legend{color:#b8dce8}';document.head.appendChild(style);
    const svg=(tag,attrs,text)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attrs||{}))e.setAttribute(key,String(value));if(text!==undefined)e.textContent=text;return e;};
    const getStyle=element=>root.getComputedStyle?root.getComputedStyle(element):(element.style||{});
    function refresh(){
      const next=core.discover(document,catalog,getStyle);
      const rows=next?.rows||[],hosts=next?[next.host]:[];
      for(const row of markedRows)if(!rows.includes(row))row.removeAttribute('data-bitburner-ja-ascii');
      for(const host of markedHosts)if(!hosts.includes(host))host.removeAttribute('data-bitburner-ja-map-host');
      for(const row of rows)row.setAttribute('data-bitburner-ja-ascii','true');
      for(const host of hosts)host.setAttribute('data-bitburner-ja-map-host','true');
      markedRows=rows;markedHosts=hosts;scene=next;
      if(launcher.textContent!==label('open'))launcher.textContent=label('open');launcher.hidden=!scene;
      if(dialog&&!scene)dialog.close();
    }
    function schedule(){if(timer!==null)return;if(!root.setTimeout){refresh();return;}timer=root.setTimeout(()=>{timer=null;refresh();},120);}
    function navigate(marker){if(marker.current||!marker.element?.isConnected)return;dialog.close();marker.element.click();}
    function open(){
      refresh();if(!scene||dialog)return;
      dialog=make('dialog');dialog.id='bitburner-ja-map';dialog.dataset.bitburnerJa='map-dialog';dialog.setAttribute('aria-label',label(scene.kind));
      const header=make('header');header.appendChild(make('h2',label(scene.kind)+(scene.city?' — '+scene.city:'')));header.appendChild(button(label('close'),()=>dialog.close()));dialog.appendChild(header);
      dialog.appendChild(make('p',label(scene.kind==='world'?'worldNote':'cityNote')));
      const scroll=make('div');scroll.className='map-scroll';const world=scene.kind==='world';const geometry=scene.geometry;
      const cols=world?Math.max(...catalog.world.rows.map(r=>r.length)):geometry.width,rows=world?catalog.world.rows.length:geometry.height;
      const sx=world?14:12,sy=world?22:18,pad=24;
      const canvas=svg('svg',{viewBox:`0 0 ${cols*sx+pad*2} ${rows*sy+pad*2}`,role:'img','aria-label':label(scene.kind)});
      canvas.appendChild(svg('rect',{width:'100%',height:'100%',fill:world?'#10394e':'#0b2532'}));
      const x=value=>value*sx+pad,y=value=>value*sy+pad;
      if(world){
        for(const polygon of catalog.land)canvas.appendChild(svg('polygon',{points:polygon.map(([px,py])=>x(px)+','+y(py)).join(' '),fill:'#476b59',stroke:'#9ec7a6','stroke-width':2,'stroke-linejoin':'round'}));
      }else{
        const d=geometry.roads.map(([x1,y1,x2,y2])=>`M${x(x1)},${y(y1)}L${x(x2)},${y(y2)}`).join(' ');
        canvas.appendChild(svg('path',{d,fill:'none',stroke:'#9dbfc9','stroke-width':2.8,'stroke-linecap':'square'}));
        for(const point of geometry.junctions)canvas.appendChild(svg('circle',{cx:x(point.x),cy:y(point.y),r:2.5,fill:'#c2e6ed'}));
        for(const annotation of geometry.annotations){const translated=catalog.annotationLabels[annotation.text]?.[getLocale()]||annotation.text;canvas.appendChild(svg('text',{x:x(annotation.x),y:y(annotation.y)-6,fill:'#bdd9e2','font-size':11},translated));}
      }
      for(const marker of scene.markers){
        const group=svg('g',marker.current?{}:{role:'button',tabindex:0,'aria-label':marker.name,style:'cursor:pointer'});
        if(!marker.current){group.addEventListener('click',()=>navigate(marker));group.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();navigate(marker);}});}
        group.appendChild(svg('circle',{cx:x(marker.x),cy:y(marker.y),r:world?7:6,fill:marker.current?'#ffd272':'#59e0dd',stroke:'#001620','stroke-width':2}));
        const text=world?marker.name+(marker.current?' — '+label('current'):''):(marker.glyph||'');
        const right=world&&marker.x>cols*.58;
        group.appendChild(svg('text',{x:x(marker.x)+(right?-11:11),y:y(marker.y)-9,fill:marker.current?'#ffe4a0':'#f1ffff','font-size':world?14:12,'font-weight':'bold','text-anchor':right?'end':'start'},text));
        group.appendChild(svg('title',{},marker.name));canvas.appendChild(group);
      }
      scroll.appendChild(canvas);dialog.appendChild(scroll);
      const legend=make('p',world?label('land')+' ■  /  '+label('water')+' ■  /  '+label('current')+' ●':label('roads')+' ━  /  '+label('facilities')+' ●');legend.className='map-legend';dialog.appendChild(legend);
      dialog.appendChild(make('h3',label('destinations')));const list=make('div');list.className='map-list';
      for(const marker of scene.markers){
        const type=!world?catalog.facilityTypes[marker.glyph]?.[getLocale()]:null;
        const name=(type?type+' — ':'')+marker.name+(marker.current?'（'+label('current')+'）':'');
        const entry=button(name,()=>navigate(marker));entry.disabled=marker.current;list.appendChild(entry);
      }
      dialog.appendChild(list);dialog.appendChild(make('p',label('actions')));
      dialog.addEventListener('keydown',event=>event.stopPropagation());
      dialog.addEventListener('close',()=>{const old=dialog;dialog=null;old.remove();launcher.focus();});
      document.body.appendChild(dialog);dialog.showModal();
    }
    return {refresh,schedule};
  }
  root.BitburnerJaMapsUI={mount};
})(globalThis);
