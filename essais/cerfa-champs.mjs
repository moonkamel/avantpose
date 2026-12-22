import {PDFDocument} from '@cantoo/pdf-lib';import fs from 'fs';
const d=await PDFDocument.load(fs.readFileSync('../ressources/cerfa/cerfa_16702-03.pdf'),{ignoreEncryption:true});
const f=d.getForm();console.log('chiffré',d.isEncrypted,'XFA',f.hasXFA(),'pages',d.getPageCount());
const pages=d.getPages();const c={};const out=[];
for(const x of f.getFields()){const t=x.constructor.name;c[t]=(c[t]||0)+1;const w=x.acroField.getWidgets()[0];const r=w?.getRectangle();const p=pages.findIndex(p=>p.ref===w?.P());
let tip='';try{tip=x.acroField.dict.lookup((await import('@cantoo/pdf-lib')).PDFName.of('TU'))?.decodeText?.()||''}catch{}
out.push({nom:x.getName(),type:t,page:p+1,max:x.getMaxLength?.(),bulle:tip,rect:r&&[r.x,r.y,r.width,r.height].map(Math.round)})}
console.log(c);fs.writeFileSync('cerfa-champs.json',JSON.stringify(out,null,1));
for(const o of out)console.log(o.page,o.type.replace('PDF',''),o.nom,'|',o.bulle.slice(0,70),o.max??'');
