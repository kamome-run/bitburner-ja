(function(root){
  'use strict';
  const normalize = text => text.replace(/\s+/gu,' ').trim();
  function cityGeometry(rows) {
    const roads=[],junctions=[],annotations=[];
    rows.forEach((row,y)=>{
      let annotation=false;
      for(let x=0;x<row.length;x++){
        const c=row[x];if(c==='['){annotation=true;const end=row.indexOf(']',x);if(end>x)annotations.push({x,y,text:row.slice(x+1,end)});continue;}if(c===']'){annotation=false;continue;}if(annotation)continue;
        if(c==='-'||c==='+')roads.push([x-.5,y,x+.5,y]);
        if(c==='|'||c==='+')roads.push([x,y-.5,x,y+.5]);
        if(c==='/')roads.push([x-.5,y+.5,x+.5,y-.5]);
        if(c==='\\')roads.push([x-.5,y-.5,x+.5,y+.5]);
        if(c==='o'||c==='x'||c==='+')junctions.push({x,y});
      }
    });
    return {roads,junctions,annotations,width:Math.max(...rows.map(row=>row.length),1),height:rows.length};
  }
  function discover(document,catalog,getStyle){
    const paragraphs=[...(document.querySelectorAll?.('#root .MuiTypography-root')||[])].filter(p=>!p.closest?.('#terminal,.monaco-editor,.react-draggable,[data-bitburner-ja]'));
    const pre=p=>getStyle(p).whiteSpace==='pre';
    const worldFirst=normalize(catalog.world.rows[0]);
    for(const p of paragraphs){
      if(normalize(p.textContent)!==worldFirst)continue;
      const siblings=[...p.parentElement.children].filter(e=>e.matches?.('.MuiTypography-root'));
      const start=siblings.indexOf(p),rows=siblings.slice(start,start+catalog.world.rows.length);
      if(rows.length!==catalog.world.rows.length||rows.some((row,i)=>normalize(row.textContent)!==normalize(catalog.world.rows[i])))continue;
      const markers=catalog.world.markers.map(marker=>{
        const element=rows[marker.y].querySelector('span');
        return {...marker,element,current:element?getStyle(element).cursor!=='pointer':false};
      });
      if(markers.some(m=>!m.element))continue;
      return {kind:'world',host:p.parentElement,rows,markers,geometry:null};
    }
    const cities=new Set(catalog.world.markers.map(m=>m.name));
    for(const heading of paragraphs){
      if(!cities.has(heading.textContent.trim()))continue;
      const rows=[...heading.parentElement.children].filter(e=>e.matches?.('.MuiTypography-root')&&pre(e));
      if(rows.length<10)continue;
      const markers=[];
      rows.forEach((row,y)=>{
        let x=0;
        function walk(node){
          if(node.nodeType===3){x+=node.data.length;return;}
          const name=node.getAttribute?.('aria-label');
          if(name&&node.tagName==='SPAN'){markers.push({x,y,name,glyph:node.textContent,element:node,current:false});x+=node.textContent.length;return;}
          for(const child of node.childNodes||[])walk(child);
        }
        walk(row);
      });
      if(!markers.length)continue;
      return {kind:'city',city:heading.textContent.trim(),host:heading.parentElement,rows,markers,geometry:cityGeometry(rows.map(r=>r.textContent))};
    }
    return null;
  }
  root.BitburnerJaMapsCore={normalize,cityGeometry,discover};
  if(typeof module!=='undefined')module.exports=root.BitburnerJaMapsCore;
})(globalThis);
