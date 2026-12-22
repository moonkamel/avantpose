// Remplissage d'essai : personne et terrain fictifs
import {PDFDocument,rgb,StandardFonts,PDFName} from '@cantoo/pdf-lib';import fs from 'fs';
const d=await PDFDocument.load(fs.readFileSync('../ressources/cerfa/cerfa_16702-03.pdf'));const f=d.getForm();
const T={D1N_nom:'EXEMPLE-LEFÈVRE',D1P_prenom:'Zoé Anaïs',D1A_naissance:'01021980',D1C_commune:"Saint-Étienne-d'Exemple",D1D_dept:'28',D1E_pays:'France',D3N_numero:'12 bis',D3V_voie:'rue des Tilleuls',D3L_localite:'Exempleville',D3C_code:'28000',D3T_telephone:'0100000000',D5GE1_email:'zoe',D5GE2_email:'example.com',
T2Q_numero:'12 bis',T2V_voie:'rue des Tilleuls',T2L_localite:'Exempleville',T2C_code:'28000',T2F_prefixe:'000',T2S_section:'AB',T2N_numero:'0123',T2T_superficie:'556',D5T_total:'556',
C2ZD1_description:"Pose d'une pergola bioclimatique accolée à la façade sud de la maison.\nLargeur 4,00 m, avancée 3,00 m, hauteur 2,60 m. Aluminium gris anthracite (RAL 7016).",C2ZA7_autres:'Pergola accolée',W3ES1_avanttravaux:'86,40',W3ES2_creee:'12,00',W3ES3_supprimee:'0',E1L_lieu:'Exempleville',E1D_date:'22122026'};
const C=['D5A_acceptation','C2ZB1_existante','C2ZF1_principale','P5PA2','P5PB1','P3GD1','P3GF1','P3GG1','P3GH1'];
// Aucun champ n'a de taille par défaut : sans ceci, la description sort en énorme
f.getTextField('C2ZD1_description').acroField.setDefaultAppearance('0 g /Helvetica 10 Tf');
for(const[k,v]of Object.entries(T))f.getTextField(k).setText(v);for(const k of C)f.getCheckBox(k).check();

// La coche d'origine de DPC1 est défectueuse dans le PDF officiel : on la redessine
f.getCheckBox('P5PA2').defaultUpdateAppearances();
const w=f.getField('E1S_signature').acroField.getWidgets()[0].getRectangle();
d.getPages()[10].drawSvgPath('M0 20 C20 -10 30 40 50 10 S80 0 95 18 S120 5 130 12',{x:w.x+15,y:w.y+w.height-12,borderColor:rgb(0,0,.4),borderWidth:1.2});
fs.writeFileSync('fichiers/cerfa-rempli.pdf',await d.save());
const g=(await PDFDocument.load(fs.readFileSync('fichiers/cerfa-rempli.pdf'))).getForm();let ok=0,ko=[];
for(const[k,v]of Object.entries(T))g.getTextField(k).getText()===v?ok++:ko.push(k);for(const k of C)g.getCheckBox(k).isChecked()?ok++:ko.push(k);
console.log('relus',ok,'écarts',ko);
// Aplatir un document RELU : après un save(), flatten() perd le texte de la page où l'on a dessiné
const d2=await PDFDocument.load(fs.readFileSync('fichiers/cerfa-rempli.pdf'));d2.getForm().flatten();fs.writeFileSync('fichiers/cerfa-aplati.pdf',await d2.save());console.log('aplati OK');
