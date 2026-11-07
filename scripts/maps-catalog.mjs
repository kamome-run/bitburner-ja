import fs from 'node:fs';
import {root} from './catalog.mjs';
export function loadMapsCatalog(){
  const data=JSON.parse(fs.readFileSync(new URL('translations/maps.json',root)));
  if(data.world.rows.length!==22||data.world.markers.length!==6||!/^[a-f0-9]{64}$/u.test(data.world.sourceSha256))throw Error('Invalid source world map');
  const names=new Set();
  for(const marker of data.world.markers){
    if(names.has(marker.name)||!Number.isInteger(marker.x)||!Number.isInteger(marker.y)||data.world.rows[marker.y]?.[marker.x]!==marker.name[0])throw Error('Invalid world marker');
    names.add(marker.name);
  }
  for(const group of [data.labels,data.facilityTypes,data.annotationLabels])for(const value of Object.values(group))if(!value.ja||!value.en)throw Error('Missing bilingual map label');
  return data;
}
