// Plan de situation d'essai : carte IGN posee dans un A4 paysage, aux trois echelles
import {PDFDocument,rgb,StandardFonts} from '@cantoo/pdf-lib';import fs from 'fs';
const mm=72/25.4,d=await PDFDocument.create(),F=await d.embedFont(StandardFonts.HelveticaBold);
for(const e of [5000,10000,25000]){const p=d.addPage([297*mm,210*mm]),im=await d.embedPng(fs.readFileSync(`fichiers/carte-${e}.png`));const x=20,y=40,W=180,H=130;
p.drawImage(im,{x:x*mm,y:y*mm,width:W*mm,height:H*mm});p.drawRectangle({x:x*mm,y:y*mm,width:W*mm,height:H*mm,borderColor:rgb(0,0,0),borderWidth:1});
p.drawCircle({x:(x+W/2)*mm,y:(y+H/2)*mm,size:3*mm,borderColor:rgb(.83,.06,.11),borderWidth:2});
const b={5000:200,10000:500,25000:1000}[e],l=b/e*1000;p.drawRectangle({x:x*mm,y:30*mm,width:l*mm,height:1.5*mm,color:rgb(0,0,0)});
p.drawText(`${b} m`,{x:(x+l+3)*mm,y:29.5*mm,size:10,font:F});p.drawText(`Plan de situation, 1/${e.toLocaleString('fr-FR').replace(/\s/g,' ')}   Source : IGN, Plan IGN`,{x:x*mm,y:20*mm,size:11,font:F});}
fs.writeFileSync('fichiers/carte.pdf',await d.save());
