// Fabrique les pages d'explication de landing/, le plan du site et robots.txt : npm run pages
// Les seuils et les délais viennent de src/moteur/regles.json, jamais d'ici.
import { readFileSync, writeFileSync } from 'node:fs';
import { EXEMPLES } from '../src/exemple/pages.ts';

export const SITE = 'https://prealable.fr';
const MAJ = '2026-12-22';
const R = JSON.parse(readFileSync('src/moteur/regles.json', 'utf8')) as {
  seuils: { sansFormaliteCm2: number; maximumCm2: number; reculCm: number };
  regles: { id: string; types: string[]; texte: string; source: string; verifieLe: string }[];
  delais: Record<'reponse' | 'complement' | 'validite', { mois: number }>;
};
const PETIT = R.seuils.sansFormaliteCm2 / 1e4, MAX = R.seuils.maximumCm2 / 1e4, RECUL = R.seuils.reculCm / 100;
const REPONSE = R.delais.reponse.mois, COMPLEMENT = R.delais.complement.mois, VALIDITE = R.delais.validite.mois / 12;
const jour = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const SP = 'https://www.service-public.gouv.fr/particuliers/vosdroits/';
const FICHES = { F17578: 'La déclaration préalable', F36773: 'Pergola et carport', F662: 'Abri de jardin', F36778: 'Climatisation et pompe à chaleur', R2028: 'Le Cerfa 16702' };
type Fiche = keyof typeof FICHES;
const lien = (f: Fiche, t: string) => `<a href="${SP}${f}">${t}</a>`;

type Page = { fichier: string; menu: string; titre: string; description: string; h1: string; chapo: string; corps: string; image: string; appel: string; voir: string[]; fiches: Fiche[] };

/* ---------- morceaux ---------- */
const HAUT = ['Notice', 'Mandat'];
const image = (src: string, alt: string, legende: string, haut = false, vite = false) => {
  const [l, h] = haut ? [910, 1287] : [1287, 910];
  return `<figure${haut ? ' class="haut"' : ''}><a href="images/${src}.webp"><img src="images/${src}.webp" width="${l}" height="${h}" alt="${alt}"${vite ? '' : ' loading="lazy"'}></a><figcaption>${legende}</figcaption></figure>`;
};
const reponses = (l: [string, string][]) => `<dl class="reponses">${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const liste = (l: string[], o = false) => `<${o ? 'ol' : 'ul'}>${l.map((x) => `<li>${x}</li>`).join('')}</${o ? 'ol' : 'ul'}>`;
/** Les règles d'un ouvrage, mot pour mot celles de l'application. */
const regles = (type: string) => reponses(R.regles.filter((r) => r.types.includes(type)).map((r) => {
  const [cas, ...reste] = r.texte.split(/\s:\s/), suite = reste.join(' : ').replace(/ Nous ne faisons pas ce cas\./, '');
  return [cas, suite[0].toUpperCase() + suite.slice(1).replace(/\.$/, '')] as [string, string];
}));
const PROTEGE = `<p>Près d’un monument historique, dans un site classé ou dans un site patrimonial, les règles changent : une déclaration peut être demandée même pour un petit ouvrage. Demandez à la mairie avant de commencer.</p>`;
const PLU = `<p>Dans tous les cas, lisez le règlement du PLU de votre commune : recul, hauteur, teintes, matériaux, espaces verts. Sans règle particulière, l’ouvrage se pose en limite de terrain ou à ${RECUL} m au moins.</p>`;
const DELAIS = `<h2>Les délais</h2>${reponses([
  ['La mairie répond', `${REPONSE} mois après le dépôt d’un dossier complet`],
  ['Il manque une pièce', `Elle a ${REPONSE} mois pour la demander, vous avez ${COMPLEMENT} mois pour l’envoyer`],
  ['Pas de réponse au bout du délai', 'Votre déclaration est acceptée'],
  ['Durée de l’accord', `${VALIDITE} ans`],
])}<p>Le délai est plus long en secteur protégé. Attendez la fin du délai avant de commencer les travaux.</p>`;

const exemple = (nom: keyof typeof EXEMPLES) => {
  const x = EXEMPLES[nom];
  return `<div class="actions"><a class="bouton" href="exemple-${nom}.pdf" target="_blank" rel="noopener">Ouvrir l’exemple en PDF</a></div>
<p><span class="etiquette">Exemple fictif</span></p><p>La personne, le terrain et l’adresse sont inventés. Ne recopiez pas les cotes : elles doivent être les vôtres. Touchez une image pour l’agrandir.</p>
<h2>Les plans et les photos</h2>
${x.plans.map(([n, t, s]) => image(`${nom}-${n}`, `${t}, exemple fictif`, `<b>${t}.</b> ${s}`, HAUT.includes(t), n === x.plans[0][0])).join('\n')}
<h2>Le Cerfa rempli</h2><p>Voici les pages du formulaire qui comptent pour ce projet. <a href="cerfa-16702.html">Le Cerfa 16702 expliqué rubrique par rubrique</a>.</p>
<div class="duo">${x.cerfa.map(([n, t]) => image(`${nom}-${n}`, `Cerfa rempli, ${t.toLowerCase()}, exemple fictif`, `<b>${t}</b>`, true)).join('')}</div>`;
};
// Un petit schéma, pas un plan de l'application : la coupe n'y est pas proposée.
const COUPE = `<figure><svg viewBox="0 70 640 190" role="img" aria-label="Schéma d’une coupe : le terrain avant en noir, le terrain après et l’abri en rouge" font-family="Sofia,sans-serif" font-size="15" font-weight="700">
<path d="M20 130L620 220" stroke="#000" stroke-width="2.5" stroke-dasharray="9 6" fill="none"/><path d="M20 130L220 160V205H420V190L620 220" stroke="#d3101d" stroke-width="2.5" fill="none"/>
<path d="M250 205V125L320 90L390 125V205Z" fill="#fbe3e5" stroke="#d3101d" stroke-width="2.5"/><path d="M412 90V205M405 97L419 83M405 212L419 198" stroke="#d3101d" stroke-width="1.5"/><path d="M200 160V205M193 167L207 153M193 212L207 198" stroke="#d3101d" stroke-width="1.5"/>
<text x="424" y="152" fill="#d3101d">2,45 m</text><text x="132" y="190" fill="#d3101d">0,95 m</text><text x="320" y="172" fill="#d3101d" text-anchor="middle">Abri</text>
<text x="30" y="112">Terrain avant (tirets)</text><text x="230" y="240" fill="#d3101d">Terrain après les travaux</text></svg><figcaption><b>Schéma fictif.</b> Le terrain en pente est creusé pour poser l’abri. La coupe montre le sol avant, en noir, et le sol après, en rouge.</figcaption></figure>`;

/* ---------- pages ---------- */
const EX = { pergola: 'exemple-declaration-prealable-pergola.html', abri: 'exemple-declaration-prealable-abri-jardin.html', carport: 'exemple-declaration-prealable-carport.html', clim: 'exemple-declaration-prealable-climatisation.html' };
const G = 'declaration-prealable-travaux.html', C = 'cerfa-16702.html', M = 'plan-de-masse.html', S = 'plan-de-situation.html', F = 'plan-de-facade.html', K = 'plan-de-coupe.html';

export const PAGES: Page[] = [
  {
    fichier: G, menu: 'La déclaration préalable, étape par étape', titre: 'Déclaration préalable de travaux : le guide | Préalable',
    description: 'Quand faut-il une déclaration préalable, quelles pièces joindre, où la déposer et en combien de temps la mairie répond. Avec des exemples complets.',
    h1: 'Déclaration préalable de travaux, étape par étape', image: 'pergola-22', fiches: ['F17578', 'F36773', 'F662', 'F36778'],
    chapo: `C’est le dossier à déposer en mairie avant un petit projet : pergola, carport, abri de jardin, clim en façade. La démarche est gratuite, et la mairie répond en ${REPONSE} mois.`,
    appel: 'Vous préférez ne pas dessiner les plans ?', voir: [EX.pergola, EX.abri, EX.carport, EX.clim, C, M],
    corps: `<h2>Faut-il une déclaration ?</h2><p>Voici les cas les plus courants, hors secteur protégé.</p>
<h3>Pergola ou carport</h3>${regles('pergola')}<h3>Abri de jardin</h3>${regles('abri')}<h3>Climatisation</h3>${regles('clim')}<h3>Pompe à chaleur</h3>${regles('pac')}
${PLU}${PROTEGE}
<h2>Les pièces à joindre</h2><p>Les codes sont ceux du formulaire. Reportez-les sur chaque pièce.</p>${reponses([
  [`<a href=\"${C}\">Cerfa 16702</a>`, 'Toujours'], [`<a href=\"${S}\">DPC1, plan de situation</a>`, 'Toujours'],
  [`<a href=\"${M}\">DPC2, plan de masse</a>`, 'Si vous créez une construction, ou changez son volume'], [`<a href=\"${K}\">DPC3, plan de coupe</a>`, 'Si le profil du terrain change'],
  [`<a href=\"${F}\">DPC4, façades et toitures</a>`, 'Si elles changent'], ['DPC6, image du projet', 'Si le projet se voit de la rue, ou en secteur protégé'], ['DPC7 et DPC8, photos de près et de loin', 'Si le projet se voit de la rue, ou en secteur protégé'],
])}
<h2>Déposer le dossier</h2>${liste([
  'En ligne, quand votre commune le propose. Son site donne l’adresse à utiliser.',
  'Par courrier recommandé avec accusé de réception, en deux exemplaires.',
  'Au guichet de la mairie, contre un récépissé.',
])}<p>Une société doit déposer en ligne si le projet est dans une commune de plus de 3 500 habitants.</p>
${DELAIS}
<h2>Après l’accord</h2>${liste([
  'Affichez un panneau sur le terrain, visible de l’extérieur, pendant tout le chantier. Il mesure plus de 80 cm de côté.',
  'À la fin des travaux, envoyez à la mairie la déclaration d’achèvement (DAACT).',
  `Une taxe d’aménagement peut être due. La ${lien('F17578', 'fiche de service-public.gouv.fr')} donne le détail.`,
])}`,
  },
  {
    fichier: EX.pergola, menu: 'Exemple pour une pergola', titre: 'Exemple de déclaration préalable pour une pergola (PDF)', description: 'Un dossier complet pour une pergola de 12 m² : Cerfa 16702 rempli, plan de masse, façades, image et notice. À voir en images et en PDF. Exemple fictif.',
    h1: 'Exemple de déclaration préalable pour une pergola', image: 'pergola-24', fiches: ['F36773', 'F17578'], chapo: 'Un dossier complet, pièce par pièce, pour une pergola en aluminium de 4 m sur 3 m, posée contre une maison.',
    appel: 'Le même dossier, avec vos cotes', voir: [EX.carport, EX.abri, C, M, F, G],
    corps: `${exemple('pergola')}
<h2>Faut-il déclarer une pergola ?</h2>${regles('pergola')}<p>Au-delà de ${MAX} m², une pergola contre la maison peut rester en déclaration dans une zone urbaine couverte par un PLU, jusqu’à 40 m². Ailleurs, c’est un permis.</p>${PLU}${PROTEGE}
<h2>Les points à vérifier</h2>${liste([
  'L’emprise au sol se mesure débords compris, pas seulement entre les poteaux.',
  'La même surface figure sur le Cerfa, sur le plan de masse et dans la notice.',
  'La hauteur est cotée au mur et côté jardin, si le toit est en pente.',
  'La teinte est écrite en toutes lettres, avec sa référence.',
])}${DELAIS}`,
  },
  {
    fichier: EX.abri, menu: 'Exemple pour un abri de jardin', titre: 'Exemple de déclaration préalable, abri de jardin (PDF)', description: 'Un dossier complet pour un abri de jardin de 7,50 m² : Cerfa rempli, plan de masse, quatre façades, image et notice. En images et en PDF. Exemple fictif.',
    h1: 'Exemple de déclaration préalable pour un abri de jardin', image: 'abri-24', fiches: ['F662', 'F17578'], chapo: 'Un dossier complet, pièce par pièce, pour un abri en bois de 3 m sur 2,50 m, au fond du jardin.',
    appel: 'Le même dossier, avec vos cotes', voir: [EX.pergola, EX.carport, C, M, F, G],
    corps: `${exemple('abri')}
<h2>Faut-il déclarer un abri de jardin ?</h2>${regles('abri')}<p>Un abri posé contre la maison se déclare même sous ${PETIT} m², car il change l’aspect du bâtiment.</p>${PLU}${PROTEGE}
<h2>Emprise au sol ou surface de plancher ?</h2><p>Le Cerfa demande les deux, et elles sont différentes.</p>${reponses([
  ['Emprise au sol', 'L’ombre de l’abri vu du ciel, débords de toit compris'], ['Surface de plancher', 'L’intérieur, là où la hauteur dépasse 1,80 m'],
])}
<h2>Les points à vérifier</h2>${liste([
  'Les quatre façades sont dessinées, avec la porte et les fenêtres.',
  'Le plan de masse donne la distance aux deux limites les plus proches et à la maison.',
  'La hauteur va du sol au point le plus haut du toit.',
])}${DELAIS}`,
  },
  {
    fichier: EX.carport, menu: 'Exemple pour un carport', titre: 'Exemple de déclaration préalable pour un carport (PDF)', description: 'Un dossier complet pour un carport de 15 m² : Cerfa 16702 rempli, plan de masse, façades, image et notice. À voir en images et en PDF. Exemple fictif.',
    h1: 'Exemple de déclaration préalable pour un carport', image: 'carport-24', fiches: ['F36773', 'F17578'], chapo: 'Un dossier complet, pièce par pièce, pour un carport en aluminium de 3 m sur 5 m, séparé de la maison.',
    appel: 'Le même dossier, avec vos cotes', voir: [EX.pergola, EX.abri, C, M, F, G],
    corps: `${exemple('carport')}
<h2>Carport : déclaration ou permis de construire ?</h2>${regles('carport')}<p>Au-delà de ${MAX} m², un carport contre la maison peut rester en déclaration dans une zone urbaine couverte par un PLU, jusqu’à 40 m². Ailleurs, c’est un permis.</p>${PLU}${PROTEGE}
<h2>Les points à vérifier</h2>${liste([
  'L’emprise au sol se mesure débords de toit compris.',
  'Le nombre de poteaux est le même sur les façades, sur l’image et dans la notice.',
  'Le plan de masse montre l’accès depuis la rue, s’il change.',
  'La création d’une place de stationnement peut entraîner une taxe d’aménagement.',
])}${DELAIS}`,
  },
  {
    fichier: EX.clim, menu: 'Exemple pour une climatisation', titre: 'Exemple de déclaration préalable pour une climatisation', description: 'Un dossier complet pour un groupe de climatisation en façade : Cerfa rempli, plan de masse, façade avant et après, image et notice. PDF, exemple fictif.',
    h1: 'Exemple de déclaration préalable pour une climatisation', image: 'clim-26', fiches: ['F36778', 'F17578'], chapo: 'Un dossier complet, pièce par pièce, pour un groupe extérieur fixé au mur d’une maison.',
    appel: 'Le même dossier, avec vos cotes', voir: [C, F, M, S, EX.pergola, G],
    corps: `${exemple('clim')}
<h2>Faut-il déclarer une climatisation ?</h2>${regles('clim')}<h3>Et une pompe à chaleur ?</h3>${regles('pac')}<p>Lisez aussi le PLU de votre commune : il peut imposer un emplacement ou un habillage.</p>${PROTEGE}
<h2>En copropriété, et avec les voisins</h2>${liste(['En copropriété, il faut aussi l’accord de l’assemblée générale.', 'Le bruit du groupe ne doit pas gêner le voisinage. Pensez-y avant de choisir le mur.'])}
<h2>Les points à vérifier</h2>${liste([
  'La façade est dessinée avant et après la pose.',
  'La hauteur de pose est cotée, du sol au bas du groupe.',
  'L’habillage et sa teinte sont décrits. Une teinte proche du mur se voit moins.',
  'Faut-il compter le groupe dans l’emprise au sol ? Demandez à la mairie. Dans l’exemple, la case reste vide.',
])}${DELAIS}`,
  },
  {
    fichier: C, menu: 'Le Cerfa 16702, rubrique par rubrique', titre: 'Cerfa 16702 : remplir la déclaration préalable | Préalable', description: 'Le Cerfa 16702*03 expliqué rubrique par rubrique, avec un exemple rempli : déclarant, terrain, travaux, emprise au sol, signature, bordereau des pièces.',
    h1: 'Cerfa 16702 : remplir la déclaration préalable', image: 'pergola-6', fiches: ['R2028', 'F17578'], chapo: `C’est le formulaire de la déclaration préalable pour des travaux ou une petite construction. La version en vigueur au ${jour(MAJ)} est la 16702*03.`,
    appel: 'Le Cerfa rempli à partir de votre adresse', voir: [EX.pergola, EX.abri, EX.carport, EX.clim, M, G],
    corps: `<div class="actions"><a class="bouton" href="${SP}R2028">Obtenir le formulaire vierge</a><a class="bouton clair" href="exemple-pergola.pdf" target="_blank" rel="noopener">Voir un Cerfa rempli</a></div><p>Le formulaire vierge est gratuit, sur service-public.gouv.fr. Vérifiez là-bas que la version n’a pas changé.</p>
<p><span class="etiquette">Exemple fictif</span></p><p>Les images montrent un formulaire rempli pour une pergola. La personne et l’adresse sont inventées.</p>
<h2>Rubriques 1 et 2 : le déclarant</h2><p>Nom, prénom, date et lieu de naissance, adresse, téléphone, e-mail. Une société remplit la partie 1.2 à la place de la 1.1. La case sous l’e-mail autorise la mairie à vous écrire par voie électronique : surveillez alors votre boîte.</p>${image('pergola-4', 'Cerfa 16702, page du déclarant remplie, exemple fictif', '<b>Le déclarant.</b> C’est la personne qui a le droit de faire les travaux, pas forcément le poseur.', true)}
<h2>Rubrique 3 : le terrain</h2><p>L’adresse, puis la section, le numéro et la surface de chaque parcelle. Vous les trouvez sur cadastre.gouv.fr. Le formulaire a trois lignes : au-delà, il faut une annexe. La partie 3.2 est facultative.</p>${image('pergola-5', 'Cerfa 16702, page du terrain remplie, exemple fictif', '<b>Le terrain.</b> Le préfixe est souvent 000.', true)}
<h2>Rubriques 4.1 et 4.2 : les travaux</h2><p>Cochez « Nouvelle construction » pour un ouvrage séparé de la maison, « Travaux ou changement de destination sur une construction existante » s’il la touche. Décrivez ensuite le projet en deux ou trois phrases : ce que c’est, où, dimensions, matériaux, teintes, emprise.</p>${image('pergola-6', 'Cerfa 16702, description des travaux remplie, exemple fictif', '<b>Les travaux.</b> Une description courte, avec des chiffres.', true)}
<h2>Rubrique 4.3 : l’emprise au sol</h2><p>C’est l’ombre de la construction vue du ciel, débords compris. Notez celle d’avant les travaux, puis celle que vous créez.</p>${image('pergola-7', 'Cerfa 16702, emprise au sol remplie, exemple fictif', '<b>L’emprise au sol.</b> Les mêmes chiffres que sur le plan de masse.', true)}
<h2>Rubrique 4.4 : les surfaces de plancher</h2><p>Elle concerne les espaces fermés et couverts, là où la hauteur dépasse 1,80 m. Un abri de jardin en crée. Pour une pergola ouverte, demandez à la mairie si elle veut le tableau.</p>
<h2>Rubriques 5 et 6</h2><p>Elles visent des cas particuliers : zones protégées, environnement, participation pour la voirie. Lisez-les, et ne cochez que ce qui vous concerne.</p>
<h2>Rubrique 7 : la signature</h2><p>Le lieu, la date, la signature. Sans elles, le dossier n’est pas complet.</p>
<h2>Le bordereau des pièces</h2><p>Cochez les pièces que vous joignez, et écrivez leur code sur chacune. Seul le <a href="${S}">plan de situation</a> est obligatoire dans tous les cas.</p>${image('pergola-13', 'Cerfa 16702, bordereau des pièces coché, exemple fictif', '<b>Le bordereau.</b> Les codes DPC1, DPC2… sont ceux à reporter sur les plans.', true)}
<h2>DP1 ou DPC1 ?</h2><p>C’est la même pièce. Beaucoup de sites et de mairies écrivent DP1, DP2, DP4. Le formulaire 16702 imprime DPC1, DPC2, DPC4 : nous suivons le formulaire.</p>
<h2>Une case vous échappe ?</h2><p>Laissez-la vide et demandez à la mairie. Une case vide se complète, une case fausse vous engage.</p>`,
  },
  {
    fichier: M, menu: 'Le plan de masse (DPC2)', titre: 'Plan de masse : exemple et méthode (DPC2, DP2) | Préalable', description: 'Ce que doit montrer un plan de masse pour une déclaration préalable, comment le dessiner à l’échelle depuis le cadastre, et trois exemples cotés à voir en PDF.',
    h1: 'Plan de masse : exemple et méthode', image: 'pergola-22', fiches: ['F17578', 'F36773'], chapo: 'Le plan de masse montre votre terrain vu du dessus, avec ce qui existe et ce que vous ajoutez. C’est la pièce DPC2 de la déclaration préalable, aussi appelée DP2.',
    appel: 'Votre plan de masse, dessiné avec vos cotes', voir: [S, F, K, C, EX.pergola, EX.abri],
    corps: `${image('pergola-22', 'Plan de masse coté d’une maison avec une pergola, exemple fictif', '<b>Exemple fictif, pour une pergola.</b> En noir, ce qui existe. En rouge, le projet.', false, true)}
<h2>Ce qu’il doit montrer</h2>${liste([
  'Les limites du terrain et les parcelles voisines.', 'Les bâtiments existants.', 'Le projet, avec sa longueur, sa largeur et sa hauteur.', 'Les distances du projet aux limites du terrain, et à la maison s’il en est séparé.', 'L’échelle, le nord et la rue.', 'Les arbres gardés ou supprimés, s’il y en a près du projet.', 'L’endroit d’où les photos sont prises.',
])}<p>Le formulaire demande un plan « coté dans les trois dimensions » : n’oubliez pas la hauteur.</p>
<h2>Le dessiner vous-même</h2>${liste([
  'Allez sur cadastre.gouv.fr, cherchez votre adresse et affichez votre parcelle.',
  'Imprimez le plan à une échelle simple. Au 1/200, 1 cm sur le papier vaut 2 m sur le terrain. Imprimez à 100 %, sans ajuster à la page.',
  'Mesurez sur place : la façade, l’emplacement du projet, les distances aux limites.',
  'Reportez le projet à l’échelle, dans une couleur qui se voit.',
  'Écrivez les cotes, le nord, l’échelle, l’adresse et le code DPC2.',
], true)}<p>Le cadastre donne la forme des parcelles, mais il n’est pas exact au centimètre et ne fixe pas la limite de propriété. Mesurez toujours sur place.</p>
<h2>Quelle échelle choisir ?</h2>${reponses([['1/100', '1 cm vaut 1 m'], ['1/200', '1 cm vaut 2 m'], ['1/250', '1 cm vaut 2,50 m'], ['1/500', '1 cm vaut 5 m']])}<p>Prenez la plus grande qui montre tout le terrain sur la feuille. Pour un petit ouvrage, comme une clim, ajoutez un détail.</p>
<h2>Deux autres exemples fictifs</h2>${image('abri-22', 'Plan de masse avec un abri de jardin, exemple fictif', `<b>Un abri au fond du jardin.</b> La distance à la maison est cotée. <a href="${EX.abri}">Voir le dossier de l’abri</a>.`)}${image('clim-23', 'Détail du plan de masse avec un groupe de climatisation, exemple fictif', `<b>Un groupe de climatisation.</b> Un détail le montre de plus près. <a href="${EX.clim}">Voir le dossier de la clim</a>.`)}
<h2>Quand est-il demandé ?</h2><p>Quand vous créez une construction, ou quand vous changez le volume d’une construction existante. Pour une clim en façade, il aide surtout la mairie à situer le groupe.</p>`,
  },
  {
    fichier: S, menu: 'Le plan de situation (DPC1)', titre: 'Plan de situation : exemple et méthode (DPC1) | Préalable', description: 'Le plan de situation montre où se trouve votre terrain dans la commune. Où le trouver gratuitement, quelle échelle choisir, quoi écrire dessus. Avec un exemple.',
    h1: 'Plan de situation : exemple et méthode', image: 'pergola-21', fiches: ['F17578', 'R2028'], chapo: 'Il montre où se trouve votre terrain dans la commune. C’est la pièce DPC1, aussi appelée DP1, et la seule exigée pour toutes les déclarations préalables.',
    appel: 'Votre plan de situation, fait depuis l’adresse', voir: [M, F, K, C, EX.pergola, G],
    corps: `${image('pergola-21', 'Plan de situation avec le terrain entouré en rouge, exemple fictif', '<b>Exemple fictif.</b> La carte est inventée. Dans un vrai dossier, le fond est une carte de l’IGN.', false, true)}
<h2>Ce qu’il doit montrer</h2>${liste(['Votre terrain, bien repéré.', 'Assez de rues et de lieux autour pour le retrouver dans la commune.', 'Le nord et l’échelle.', 'L’endroit et l’angle des photos, si vous en joignez.'])}
<h2>Le faire gratuitement</h2>${liste([
  'Ouvrez geoportail.gouv.fr et cherchez votre adresse.', 'Choisissez une carte où les rues sont lisibles, au 1/5 000 par exemple.', 'Imprimez-la, ou enregistrez-la en PDF, en gardant l’échelle et la source de la carte.', 'Entourez votre terrain, puis ajoutez le nord, l’adresse et le code DPC1.',
], true)}
<h2>Quelle échelle ?</h2>${reponses([['En ville', 'Autour du 1/5 000 : 1 cm vaut 50 m'], ['À la campagne', 'Jusqu’au 1/25 000 : 1 cm vaut 250 m']])}<p>L’important est qu’une personne de la mairie trouve votre terrain d’un coup d’œil.</p>
<h2>Plan de situation, plan de masse : la différence</h2><p>Le plan de situation montre la commune autour du terrain. Le <a href="${M}">plan de masse</a> montre l’intérieur du terrain, avec les bâtiments et le projet. Un extrait du cadastre seul sert de base au second : il situe mal le terrain dans la commune.</p>`,
  },
  {
    fichier: F, menu: 'Le plan des façades (DPC4)', titre: 'Plan de façade : exemple avant et après (DPC4) | Préalable', description: 'Comment dessiner le plan des façades et des toitures d’une déclaration préalable : avant, après, hauteurs, matériaux et teintes. Exemples pour quatre projets.',
    h1: 'Plan des façades et des toitures : exemples', image: 'pergola-23', fiches: ['F17578', 'R2028'], chapo: 'Ce plan montre le mur ou l’ouvrage vu de face, avant et après les travaux. C’est la pièce DPC4 de la déclaration préalable, aussi appelée DP4.',
    appel: 'Vos façades, dessinées avec vos cotes', voir: [M, S, K, C, EX.pergola, EX.clim],
    corps: `${image('pergola-23', 'Façade d’une maison avant et après la pose d’une pergola, exemple fictif', `<b>Exemple fictif, une pergola contre la maison.</b> Avant et après sur la même feuille. <a href="${EX.pergola}">Voir tout le dossier</a>.`, false, true)}
<h2>Ce qu’il doit montrer</h2>${liste(['La façade avant, et la même façade après.', 'Les portes et les fenêtres à leur place.', 'Les hauteurs du projet, et celle du bas du toit de la maison.', 'Les matériaux et les teintes, en toutes lettres.', 'L’échelle.'])}
<h2>Le dessiner vous-même</h2>${liste([
  'Mesurez le mur : sa longueur, sa hauteur jusqu’au bas du toit, et la place de chaque ouverture.', 'Tracez-le à l’échelle, au 1/50 ou au 1/100. C’est l’état actuel.', 'Refaites le même dessin en ajoutant le projet, dans une couleur qui se voit. C’est l’état futur.', 'Écrivez les hauteurs, les matériaux, les teintes et le code DPC4.',
], true)}<p>Dessinez seulement les façades qui changent. Pour un ouvrage séparé de la maison, dessinez les siennes.</p>
<h2>Trois autres exemples fictifs</h2>${image('abri-23', 'Quatre façades d’un abri de jardin, exemple fictif', `<b>Un abri de jardin.</b> Ses façades, avec la porte. <a href="${EX.abri}">Voir le dossier</a>.`)}${image('carport-23', 'Façades d’un carport, exemple fictif', `<b>Un carport.</b> De face et de côté : le toit est en pente. <a href="${EX.carport}">Voir le dossier</a>.`)}${image('clim-24', 'Façade avant et après la pose d’une climatisation, exemple fictif', `<b>Une clim en façade.</b> La hauteur de pose est cotée. <a href="${EX.clim}">Voir le dossier</a>.`)}
<h2>Quand est-il demandé ?</h2><p>Quand le projet modifie une façade ou une toiture. Le formulaire précise qu’il est inutile pour un simple ravalement.</p>`,
  },
  {
    fichier: K, menu: 'Le plan de coupe (DPC3)', titre: 'Plan de coupe : quand le joindre et comment (DPC3) | Préalable', description: 'Le plan de coupe n’est demandé que si vos travaux modifient le profil du terrain. Comment savoir, ce qu’il doit montrer et comment le dessiner, avec un schéma.',
    h1: 'Plan de coupe : quand le joindre, comment le faire', image: 'pergola-23', fiches: ['F17578', 'R2028'], chapo: 'Il montre le terrain et le projet coupés à la verticale, comme une part de gâteau. C’est la pièce DPC3, aussi appelée DP3. Pour une pergola ou une clim, vous n’en avez en général pas besoin.',
    appel: 'Vos autres plans, dessinés avec vos cotes', voir: [M, F, S, C, EX.abri, G],
    corps: `${COUPE}
<h2>Est-il obligatoire ?</h2>${reponses([['Vous creusez, remblayez ou nivelez le terrain', 'Oui'], ['Le projet se pose sur le sol tel qu’il est', 'Non'], ['Piscine enterrée', 'Oui, c’est l’exemple donné par le formulaire'], ['Vous hésitez', 'Demandez à la mairie']])}
<h2>Ce qu’il doit montrer</h2>${liste(['Le sol avant les travaux.', 'Le sol après les travaux.', 'Le projet posé dessus, avec ses hauteurs.', 'La profondeur creusée ou la hauteur remblayée.', 'Les limites du terrain, si elles sont proches.', 'Sur le plan de masse, un trait qui dit où passe la coupe.'])}
<h2>Le dessiner vous-même</h2>${liste([
  'Choisissez une ligne qui traverse le terrain et le projet, dans le sens de la pente.', 'Mesurez la hauteur du sol à plusieurs endroits, avec un niveau et une règle.', 'Tracez le sol actuel, puis le sol futur.', 'Ajoutez le projet, les cotes, l’échelle et le code DPC3.',
], true)}
<h2>Ce que Préalable ne fait pas</h2><p>Préalable ne dessine pas les coupes et ne prend pas les projets qui modifient le terrain. Pour ceux-là, faites-vous aider par un dessinateur ou par votre mairie.</p>`,
  },
];

/* ---------- habillage ---------- */
const de = (f: string) => PAGES.find((p) => p.fichier === f)!;
const voir = (l: string[]) => `<ul class="voir">${l.map((f) => `<li><a href="${f}">${de(f).menu}</a></li>`).join('')}</ul>`;
const ICONE = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23ffd208'/%3E%3Cpath d='M4 0v14M10 0v8M16 0v20M22 0v8M28 0v14' stroke='%23000' stroke-width='3'/%3E%3C/svg%3E">`;
const inscription = (p: Page) => `index.html?pour=particulier&amp;utm_source=page&amp;utm_campaign=${p.fichier.replace('.html', '')}#inscription`;

function page(p: Page): string {
  const url = `${SITE}/${p.fichier}`, fil = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Préalable', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: p.menu, item: url }] };
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${p.titre}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
${ICONE}
<meta name="description" content="${p.description}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${p.h1}">
<meta property="og:description" content="${p.description}">
<meta property="og:type" content="article">
<meta property="og:locale" content="fr_FR">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/images/${p.image}.webp">
<link rel="stylesheet" href="style.css">
<script type="application/ld+json">${JSON.stringify(fil)}</script>
</head>
<body>

<header class="tete"><div>
  <a class="logo" href="index.html">Préalable</a>
  <a href="${G}">Le guide</a><a href="index.html?pour=particulier#tarifs">Tarifs</a>
  <a class="bouton" href="${inscription(p)}">Être prévenu</a>
</div></header>

<main class="article">
<p class="fil"><a href="index.html">Accueil</a> / ${p.menu}</p>
<h1>${p.h1}</h1>
<p class="chapo">${p.chapo}</p>
${p.corps}
<section class="appel"><h2>${p.appel}</h2><p>Une adresse, les cotes, trois photos : Préalable remplit le Cerfa et dessine les plans, pour les pergolas, les carports, les abris et les clims jusqu’à ${MAX} m². 59 € TTC le dossier. Ouverture en mars 2027.</p><a class="bouton" href="${inscription(p)}">Me prévenir à l’ouverture</a></section>
<h2>À lire aussi</h2>
${voir(p.voir)}
<p class="sources">Sources, lues le ${jour(MAJ)} : ${p.fiches.map((f) => lien(f, `${FICHES[f]} (${f})`)).join(', ')}, et la notice du Cerfa 16702*03. Ces informations sont générales : la mairie décide.</p>
</main>

<footer><div class="large">
  <p>Préalable est un service privé, sans lien avec l’administration. La démarche est gratuite sur ${lien('F17578', 'service-public.gouv.fr')}.</p>
  <p><a href="index.html#legal">Mentions légales</a></p>
  <p><a href="index.html#vie-privee">Confidentialité</a></p>
</div></footer>
</body>
</html>
`;
}
const accueil = () => readFileSync('landing/index.html', 'utf8').replace(/<!-- guides : début -->[\s\S]*?<!-- guides : fin -->/, `<!-- guides : début --><h2 id="guides" class="plein">Guides et exemples</h2>${voir(PAGES.map((p) => p.fichier))}<!-- guides : fin -->`);

/** Nom de fichier et contenu : dix pages, le plan du site et robots.txt. */
export function fabriquer(): Record<string, string> {
  return {
    ...Object.fromEntries(PAGES.map((p) => [p.fichier, page(p)])),
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...PAGES.map((p) => p.fichier)].map((f) => `<url><loc>${SITE}/${f}</loc><lastmod>${MAJ}</lastmod></url>`).join('\n')}\n</urlset>\n`,
    'robots.txt': `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`,
  };
}
if (process.argv[1]?.endsWith('pages-publiques.ts')) {
  for (const [f, s] of Object.entries(fabriquer())) writeFileSync(`landing/${f}`, s);
  writeFileSync('landing/index.html', accueil());
  console.log(`${PAGES.length} pages fabriquées.`);
}
