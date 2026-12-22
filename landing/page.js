{
/* ---------- données ---------- */
const $ = id => document.getElementById(id);
const CFG = window.AVANT_POSE || {};
const nb = (v, d = 2) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const ROUGE = '#d3101d', NOIR = '#000', GRIS = '#8f8f8f';
const MAX = 7; // longueur du mètre affiché

const PROJETS = {
  pergola: { nom: 'Pergola', cotes: { l: { nom: 'Largeur', min: 2, max: 7, v: 4 }, a: { nom: 'Avancée', min: 1.5, max: 5, v: 3 }, h: { nom: 'Hauteur', min: 2, max: 3.5, v: 2.6 } } },
  abri: { nom: 'Abri', cotes: { l: { nom: 'Longueur', min: 1.5, max: 6, v: 3 }, a: { nom: 'Profondeur', min: 1.5, max: 5, v: 2.5 }, h: { nom: 'Hauteur', min: 1.8, max: 3.5, v: 2.3 } } },
  clim: { nom: 'Clim en façade', cotes: { d: { nom: 'Distance au voisin', min: 4, max: 7, v: 4.5 } } }
};
const S = { type: 'pergola', cote: 'l', touche: false };
const C = () => PROJETS[S.type].cotes;
const surface = () => S.type === 'clim' ? 0 : C().l.v * C().a.v;

/* Seuils : fiches F36773 (pergola, carport), F662 (abri) et F36778 (clim, PAC) de service-public.gouv.fr */
function formalite() {
  const s = surface(), dp = 'Déclaration préalable';
  if (S.type === 'clim') return [dp, '1 mois', "Fixé en façade, le boîtier change l’aspect de la maison : il faut une déclaration. Posé au sol sans toucher au bâtiment, il en est dispensé."];
  if (S.type === 'pergola') return s <= 20
    ? [dp, '1 mois', "Adossée, la pergola change l’aspect de la maison : une déclaration suffit jusqu’à 20 m²."]
    : ['Permis ou déclaration', 'selon la zone', "Entre 20 et 40 m² : déclaration en zone urbaine d’un PLU, permis de construire ailleurs. Avant-Pose démarre avec les projets jusqu’à 20 m²."];
  if (s <= 5) return ['Rien à déposer', 'aucune', "Jusqu’à 5 m², un abri isolé est dispensé de formalité. Les règles du PLU s’appliquent quand même."];
  return s <= 20 ? [dp, '1 mois', 'Entre 5 et 20 m², un abri isolé passe en déclaration préalable.']
    : ['Permis de construire', '2 mois', "Au-delà de 20 m², c’est un permis de construire. Avant-Pose ne le fait pas encore."];
}

/* ---------- dessin : outils ---------- */
const u = m => +(m * 20).toFixed(1); // plan : 1 m = 20 unités
const ligne = (x1, y1, x2, y2, c = NOIR, w = 1, x = '') => `<line x1="${u(x1)}" y1="${u(y1)}" x2="${u(x2)}" y2="${u(y2)}" stroke="${c}" stroke-width="${w}" ${x}/>`;
const poly = (pts, f, s, w = 1, x = '') => `<polygon points="${pts.map(p => p.map(n => +n.toFixed(1)).join()).join(' ')}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
const texte = (x, y, t, fs, c = NOIR, r = 0, a = 'middle') => `<text x="${x}" y="${y}" font-size="${fs}" fill="${c}" text-anchor="${a}" font-weight="700" ${r ? `transform="rotate(${r} ${x} ${y})"` : ''} paint-order="stroke" stroke="#fff" stroke-width="${fs * .32}" stroke-linejoin="round">${t}</text>`;
const hachures = (id, pas, c, w) => `<pattern id="${id}" width="${pas}" height="${pas}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="${pas}" stroke="${c}" stroke-width="${w}"/></pattern>`;
/* ligne de cote en unités du dessin, avec traits obliques */
function cote(x1, y1, x2, y2, t, c, fs, droite) {
  const v = Math.abs(x2 - x1) < Math.abs(y2 - y1), b = 6, tic = (x, y) => `<line x1="${x - b}" y1="${y + b}" x2="${x + b}" y2="${y - b}" stroke="${c}" stroke-width="2.2"/>`;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.3"/>${tic(x1, y1)}${tic(x2, y2)}` +
    (t ? (v ? texte(droite ? mx + fs : mx - 7, my, t, fs, c, -90) : texte(mx, my - 7, t, fs, c)) : '');
}

/* ---------- plan de masse ---------- */
const MAISON = { x: 8, y: 8, w: 9, h: 9.6 };
const droite = y => 31.2 + (y - .9) / 20.6 * .6, bas = x => 21.1 + (x - 4.2) / 27.6 * .4;
function plan(mini, fs = 15, serre = false) {
  const e = mini ? 2.6 : 1, c = C(), M = MAISON, F = M.x + M.w; let s = '', p = '', centre;
  const id = mini ? 'hm' : 'hp', T = (...a) => mini ? '' : texte(...a), K = (...a) => mini ? '' : cote(...a);
  s += `<defs>${hachures(id, 9 * (mini ? 1.8 : 1), '#6d6d6d', 1 * e)}</defs>`;
  s += `<rect width="${u(3.4)}" height="${u(22.6)}" fill="#ececec"/>`;
  for (const [a, b, d, f] of [[4.2, 1.4, 4.2, 0], [31.2, .9, 31.1, 0], [31.2, .9, 33.4, .8], [31.8, 21.5, 33.4, 21.6], [31.8, 21.5, 31.85, 22.6], [4.2, 21.1, 4.2, 22.6]]) s += ligne(a, b, d, f, GRIS, 1 * e);
  s += poly([[4.2, 1.4], [31.2, .9], [31.8, 21.5], [4.2, 21.1]].map(q => q.map(u)), '#fff', NOIR, 2.4 * e);
  s += ligne(4.2, 10.6, 8, 10.6, GRIS, 1 * e, 'stroke-dasharray="6 5"') + ligne(4.2, 13.8, 8, 13.8, GRIS, 1 * e, 'stroke-dasharray="6 5"');
  for (const [x, y, r] of [[28.3, 7.4, 1.6], [12.4, 4.6, 1.3], [6.2, 18.6, 1.1]]) s += `<g fill="none" stroke="${GRIS}" stroke-width="${1.1 * e}"><circle cx="${u(x)}" cy="${u(y)}" r="${u(r)}"/><path d="M${u(x) - 5} ${u(y)}h10M${u(x)} ${u(y) - 5}v10"/></g>`;
  s += `<rect x="${u(M.x)}" y="${u(M.y)}" width="${u(M.w)}" height="${u(M.h)}" fill="url(#${id})" stroke="#000" stroke-width="${2 * e}"/>`;
  s += T(38, 226, 'Rue des Tilleuls', fs, '#444', -90) + (serre ? T(u(14.9), u(12.8), 'Maison', fs, NOIR, -90) : T(u(12.5), u(12.8) + 5, 'Maison existante', fs));
  if (S.type === 'pergola') {
    const L = c.l.v, A = c.a.v, y1 = 12.8 - L / 2, y2 = 12.8 + L / 2, x2 = F + A; centre = [F + A / 2, 12.8];
    p += `<rect x="${u(F)}" y="${u(y1)}" width="${u(A)}" height="${u(L)}" fill="${ROUGE}" fill-opacity=".1" stroke="${ROUGE}" stroke-width="${2.6 * e}"/>`;
    for (let x = F + .4; x < x2 - .1; x += .4) p += ligne(x, y1, x, y2, ROUGE, .9 * e);
    for (const y of [y1, y2]) p += `<rect x="${u(x2) - 5}" y="${u(y) - 5 + (y === y1 ? 4 : -4)}" width="8" height="8" fill="${ROUGE}"/>`;
    p += K(u(F), u(y1 - .9), u(x2), u(y1 - .9), nb(A), ROUGE, fs) + K(u(x2 + .95), u(y1), u(x2 + .95), u(y2), nb(L), ROUGE, fs, true);
    const yb = Math.min(y2 + 1.3, 19.6);
    p += K(u(x2), u(yb), u(droite(yb)), u(yb), nb(droite(yb) - x2), NOIR, fs) + K(u(F + A * .5), u(y2), u(F + A * .5), u(bas(F + A * .5)), nb(bas(F + A * .5) - y2), NOIR, fs);
  } else if (S.type === 'abri') {
    const L = c.l.v, A = c.a.v, xR = droite(16) - 3, yB = bas(26) - 3, x = xR - L, y = yB - A; centre = [x + L / 2, y + A / 2];
    p += `<rect x="${u(x)}" y="${u(y)}" width="${u(L)}" height="${u(A)}" fill="${ROUGE}" fill-opacity=".1" stroke="${ROUGE}" stroke-width="${2.6 * e}"/>` + ligne(x, y + A / 2, xR, y + A / 2, ROUGE, 1.4 * e);
    p += K(u(x), u(y - .9), u(xR), u(y - .9), nb(L), ROUGE, fs) + K(u(x - .75), u(y), u(x - .75), u(yB), nb(A), ROUGE, fs);
    p += K(u(xR), u(y + A * .5), u(droite(y + A * .5)), u(y + A * .5), nb(3), NOIR, fs) + K(u(x + L * .5), u(yB), u(x + L * .5), u(bas(x + L * .5)), nb(3), NOIR, fs);
  } else {
    const d = c.d.v, y2 = bas(F) - d, y1 = y2 - 1; centre = [F + .3, y1 + .5];
    p += `<rect x="${u(F)}" y="${u(y1)}" width="${u(.6)}" height="${u(1)}" fill="${ROUGE}" stroke="${ROUGE}" stroke-width="${2 * e}"/>`;
    p += `<g fill="none" stroke="${ROUGE}" stroke-width="${1.2 * e}">${[1.3, 2.1, 2.9].map(r => `<path d="M${u(F + .3 + r * .8)} ${u(y1 + .5 - r * .5)}A${u(r)} ${u(r)} 0 0 1 ${u(F + .3 + r * .8)} ${u(y1 + .5 + r * .5)}"/>`).join('')}</g>`;
    p += K(u(F + .3), u(y2), u(F + .3), u(bas(F)), nb(d), ROUGE, fs) + K(u(F + .6), u(9), u(droite(9)), u(9), nb(droite(9) - F - .6), NOIR, fs);
  }
  /* points de vue des photos : le code de l'urbanisme demande de les reporter sur le plan */
  for (const [x, y, n] of [[21.4, 4.3, 'DPC7'], [2.1, 17.4, 'DPC8']]) {
    const g = Math.atan2(centre[1] - y, centre[0] - x), r = 1.9, q = o => `${u(x + r * Math.cos(g + o))} ${u(y + r * Math.sin(g + o))}`;
    s += `<path d="M${u(x)} ${u(y)}L${q(-.45)}M${u(x)} ${u(y)}L${q(.45)}" stroke="#000" stroke-width="${1.3 * e}" fill="none"/><circle cx="${u(x)}" cy="${u(y)}" r="${4 * e ** .5}" fill="#000"/>` + T(u(x), u(y) + (n === 'DPC8' ? 9 + fs : -11), n, fs * .92);
  }
  if (!mini) {
    s += `<path d="M${u(29.6)} ${u(4.5)}V${u(2.4)}m-5 9l5-9 5 9" fill="none" stroke="#000" stroke-width="1.8"/>` + T(u(29.6) + 15, u(3.8), 'N', fs);
    s += `<path d="M${u(23.4)} ${u(2.3)}v7h${u(5)}v-7M${u(25.9)} ${u(2.3) + 3}v4" transform="translate(-10 0)" fill="none" stroke="#000" stroke-width="1.5"/>` + T(u(25.4), u(2.3), '5 m', fs * .92);
  }
  return s + p;
}

/* ---------- façade ---------- */
function facade(mini, fs = 15) {
  const e = mini ? 2.6 : 1, c = C(), T = (...a) => mini ? '' : cote(...a); let s = '';
  const sol = 388, X = 334, clim = S.type === 'clim', abri = S.type === 'abri', E = abri ? 62 : 46;
  const L = clim ? .95 : c.l.v, H = clim ? 1 : c.h.v, x1 = X - L * E / 2, x2 = X + L * E / 2, y = sol - H * E;
  s += `<defs>${hachures(mini ? 'sm' : 'sp', 10 * (mini ? 1.8 : 1), GRIS, 1.2 * e)}</defs><rect x="0" y="${sol}" width="668" height="22" fill="url(#${mini ? 'sm' : 'sp'})"/><line x1="0" y1="${sol}" x2="668" y2="${sol}" stroke="#000" stroke-width="${2.6 * e}"/>`;
  if (abri) {
    for (let x = 14; x < 668; x += 26) s += `<rect x="${x}" y="${sol - 1.8 * E}" width="20" height="${1.8 * E}" fill="none" stroke="#bdbdbd" stroke-width="${e}"/>`;
    const eg = sol - (H - .45) * E;
    s += `<rect x="${x1 - 6}" y="${y - 4}" width="${x2 - x1 + 12}" height="${sol - y + 3}" fill="#fff"/>`;
    s += poly([[x1, sol], [x1, eg], [X, y], [x2, eg], [x2, sol]], '#fff', ROUGE, 2.8 * e) + poly([[x1 - 12, eg + 5], [X, y - 5], [x2 + 12, eg + 5], [x2 + 12, eg - 3], [X, y - 14], [x1 - 12, eg - 3]], ROUGE, ROUGE, 1);
    for (let x = x1 + 16; x < x2 - 4; x += 16) { const t = eg - (eg - y) * (1 - Math.abs(x - X) / (X - x1)); s += `<line x1="${x}" y1="${t + 8}" x2="${x}" y2="${sol}" stroke="${ROUGE}" stroke-width="${.8 * e}"/>`; }
    const pw = Math.min(.9, L * .4) * E, ph = Math.min(1.75, H - .5) * E;
    s += `<rect x="${X - pw / 2}" y="${sol - ph}" width="${pw}" height="${ph}" fill="#fff" stroke="${ROUGE}" stroke-width="${2 * e}"/><circle cx="${X + pw / 2 - 9}" cy="${sol - ph / 2}" r="3" fill="${ROUGE}"/>`;
    s += T(x2 + 40, sol, x2 + 40, y - 9, nb(H), ROUGE, fs) + T(x1, sol + 42, x2, sol + 42, nb(L), ROUGE, fs);
    return s;
  }
  const h1 = X - 4.8 * E, h2 = X + 4.8 * E, mur = sol - 2.8 * E, faite = sol - 5 * E;
  s += `<rect x="${h2 - 92}" y="${faite - 26}" width="26" height="44" fill="#fff" stroke="#000" stroke-width="${1.8 * e}"/>`;
  s += poly([[h1 - 16, mur], [h1 + 46, faite], [h2 - 46, faite], [h2 + 16, mur]], '#e9e9e9', NOIR, 2 * e);
  for (let i = 1; i < 6; i++) { const yy = mur - (mur - faite) * i / 6, d = 62 * i / 6; s += `<line x1="${h1 - 16 + d}" y1="${yy}" x2="${h2 + 16 - d}" y2="${yy}" stroke="#bdbdbd" stroke-width="${e}"/>`; }
  s += `<rect x="${h1}" y="${mur}" width="${h2 - h1}" height="${sol - mur}" fill="#fff" stroke="#000" stroke-width="${2 * e}"/>`;
  const baie = (x, w, hh, a) => `<rect x="${x - w * E / 2}" y="${sol - (a + hh) * E}" width="${w * E}" height="${hh * E}" fill="#f3f3f3" stroke="#000" stroke-width="${1.6 * e}"/><line x1="${x}" y1="${sol - (a + hh) * E}" x2="${x}" y2="${sol - a * E}" stroke="#000" stroke-width="${1.2 * e}"/>`;
  s += baie(X, 2.4, 2.15, 0) + baie(X - 3.3 * E, 1.2, 1.15, .95) + baie(X + 3.3 * E, 1.2, 1.15, .95);
  if (clim) {
    const w = .95 * E, hh = .7 * E, cx = X + 2 * E, cy = sol - 2.05 * E;
    s += `<rect x="${cx - w / 2}" y="${cy - hh / 2}" width="${w}" height="${hh}" fill="#fff" stroke="${ROUGE}" stroke-width="${2.8 * e}"/><circle cx="${cx - w * .13}" cy="${cy}" r="${hh * .34}" fill="none" stroke="${ROUGE}" stroke-width="${1.6 * e}"/><path d="M${cx - w * .13} ${cy - hh * .34}v${hh * .68}M${cx - w * .13 - hh * .34} ${cy}h${hh * .68}" stroke="${ROUGE}" stroke-width="${1.2 * e}"/>`;
    return s;
  }
  s += `<rect x="${x1}" y="${y + 9}" width="${x2 - x1}" height="${sol - y - 9}" fill="${ROUGE}" fill-opacity=".07"/><rect x="${x1 - 8}" y="${y}" width="${x2 - x1 + 16}" height="13" fill="${ROUGE}"/><rect x="${x1}" y="${y + 13}" width="8" height="${sol - y - 13}" fill="${ROUGE}"/><rect x="${x2 - 8}" y="${y + 13}" width="8" height="${sol - y - 13}" fill="${ROUGE}"/>`;
  s += T(Math.max(x2 + 34, h2 + 40), sol, Math.max(x2 + 34, h2 + 40), y, nb(H), ROUGE, fs) + T(x1, sol + 42, x2, sol + 42, nb(L), ROUGE, fs);
  if (!mini) s += `<line x1="${x2 + 8}" y1="${y}" x2="${Math.max(x2 + 34, h2 + 40) + 6}" y2="${y}" stroke="${ROUGE}" stroke-width="1" stroke-dasharray="4 4"/>`;
  return s;
}

/* ---------- autres pièces, en vignettes de 240 x 162 ---------- */
const cadre = t => `<svg viewBox="0 0 240 162" aria-hidden="true">${t}</svg>`;
const lignes = (x, y, l, n, p = 11) => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * p}h${l * (1 - (i % 3) * .13)}" stroke="#b9b9b9" stroke-width="3"/>`).join('');
function axono() {
  const c = C(), o = [128, 28], k = 6.1, iso = (x, y, z = 0) => [o[0] + (x - y) * .866 * k, o[1] + (x + y) * .5 * k - z * k];
  const face = (pts, f, s = '#000', w = 1.4) => poly(pts.map(p => iso(...p)), f, s, w);
  const bloc = (x, y, L, P, H, haut, dr, ga, s) => face([[x, y, H], [x + L, y, H], [x + L, y + P, H], [x, y + P, H]], haut, s) + face([[x + L, y, 0], [x + L, y + P, 0], [x + L, y + P, H], [x + L, y, H]], dr, s) + face([[x, y + P, 0], [x + L, y + P, 0], [x + L, y + P, H], [x, y + P, H]], ga, s);
  const m = { x: 1, y: 3, L: 6.4, P: 9 }; let s = `<rect width="240" height="162" fill="#e4e4e4"/>` + face([[-2, -1], [15, -1], [15, 15], [-2, 15]], '#c4c4c4', '#c4c4c4');
  const X = m.x + m.L, Y = m.y + m.P;
  s += face([[X, m.y, 0], [X, Y, 0], [X, Y, 2.8], [X, m.y, 2.8]], '#fff') + face([[m.x, Y, 0], [X, Y, 0], [X, Y, 2.8], [m.x + m.L / 2, Y, 5], [m.x, Y, 2.8]], '#dedede');
  s += face([[X + .3, m.y - .3, 2.6], [X + .3, Y + .3, 2.6], [m.x + m.L / 2, Y + .3, 5.1], [m.x + m.L / 2, m.y - .3, 5.1]], '#8a8a8a');
  s += face([[X, 6.3, 0], [X, 8.7, 0], [X, 8.7, 2.1], [X, 6.3, 2.1]], '#a9a9a9');
  if (S.type === 'pergola') {
    const L = Math.min(c.l.v, 7), A = c.a.v * .85, H = c.h.v, y1 = 7.5 - L / 2, y2 = 7.5 + L / 2, x2 = X + A;
    for (const [x, y] of [[x2, y1], [x2, y2]]) s += `<path d="M${iso(x, y, 0).join(' ')}L${iso(x, y, H).join(' ')}" stroke="${ROUGE}" stroke-width="3"/>`;
    s += face([[X, y1, H], [x2, y1, H], [x2, y2, H], [X, y2, H]], '#e6545d', ROUGE, 2) + face([[x2, y1, H], [x2, y2, H], [x2, y2, H - .35], [x2, y1, H - .35]], ROUGE, ROUGE) + face([[X, y2, H], [x2, y2, H], [x2, y2, H - .35], [X, y2, H - .35]], '#a50c17', ROUGE);
  } else if (S.type === 'abri') s += bloc(14 - c.a.v * .8, 13.6 - c.l.v * .8, c.a.v * .8, c.l.v * .8, c.h.v, '#e6545d', ROUGE, '#a50c17', '#7d0710');
  else s += `<g>${face([[X + .1, 9.6, 1.5], [X + .1, 11, 1.5], [X + .1, 11, 2.5], [X + .1, 9.6, 2.5]], ROUGE, ROUGE)}</g>`;
  return s;
}
const viseur = `<path d="M14 34V14h20M206 14h20v20M226 128v20h-20M34 148H14v-20" fill="none" stroke="#000" stroke-width="3"/>`;
const PIECES = [
  ['Cerfa 16702*03', 'Rempli pour vous', () => cadre(`<path d="M16 20h92" stroke="#000" stroke-width="6"/><path d="M178 20h46" stroke="#000" stroke-width="6"/><g fill="none" stroke="#8f8f8f" stroke-width="1.6"><path d="M16 42h208v22H16zM16 74h98v22H16zM126 74h98v22h-98zM16 106h208v40H16z"/></g><g fill="none" stroke="${ROUGE}" stroke-width="3.4"><path d="M24 53h86M24 85h54M134 85h38M44 120h92M44 135h64"/></g><g fill="none" stroke="#000" stroke-width="1.8"><path d="M24 114h11v11H24zM24 130h11v11H24z"/></g><path d="M25 119l4 5 8-11M25 135l4 5 8-11" fill="none" stroke="${ROUGE}" stroke-width="2.6"/>`)],
  ['DPC1 Plan de situation', "Généré depuis l’adresse", () => cadre(`<g fill="none" stroke="#8f8f8f" stroke-width="1.6"><path d="M0 46L240 24M0 118L240 104M46 0L58 162M104 0L112 40M170 0L174 32M96 112L100 162M160 108L166 162M208 28L214 106"/><path d="M60 78l52-4M112 40v72M170 33l4 74"/></g><path d="M113 38l57-6 3 74-60 5z" fill="${ROUGE}" fill-opacity=".16" stroke="${ROUGE}" stroke-width="3.2"/><circle cx="142" cy="72" r="6" fill="${ROUGE}"/><path d="M22 34V14m-5 8l5-8 5 8" fill="none" stroke="#000" stroke-width="2.4"/>`)],
  ['DPC2 Plan de masse', 'Dessiné avec vos cotes', () => `<svg viewBox="0 0 668 451" aria-hidden="true">${plan(true)}</svg>`],
  ['DPC4 Façades', 'Dessinées avec vos cotes', () => `<svg viewBox="0 0 668 451" aria-hidden="true">${facade(true)}</svg>`],
  ['DPC6 Insertion', 'Montée sur votre photo', () => cadre(axono())],
  ['DPC7 Photo de près', 'Vous la prenez', () => cadre(`<rect width="240" height="162" fill="#e4e4e4"/><path d="M0 116h240v46H0z" fill="#c4c4c4"/><path d="M58 64h132v56H58z" fill="#fff" stroke="#000" stroke-width="1.8"/><path d="M46 66l24-30h108l24 30z" fill="#8a8a8a" stroke="#000" stroke-width="1.8"/><path d="M104 78h40v42h-40zM124 78v42M70 80h20v18H70zM158 80h20v18h-20z" fill="#d4d4d4" stroke="#000" stroke-width="1.6"/>${viseur}`)],
  ['DPC8 Photo de loin', 'Vous la prenez', () => cadre(`<rect width="240" height="162" fill="#e4e4e4"/><path d="M0 162V120L120 74l120 46v42z" fill="#c4c4c4"/><path d="M96 162l22-86h6l30 86z" fill="#a9a9a9"/><g stroke="#000" stroke-width="1.6"><path d="M18 122V76l46 8v24z" fill="#fff"/><path d="M12 78l20-26 40 26-8 8z" fill="#8a8a8a"/><path d="M72 104V80l26 2v14z" fill="#fff"/><path d="M68 82l12-14 22 13-4 4z" fill="#8a8a8a"/><path d="M222 122V74l-50 10v24z" fill="#fff"/><path d="M228 76l-20-26-42 28 8 8z" fill="#8a8a8a"/><path d="M164 102V82l-24 2v12z" fill="#fff"/><path d="M168 83l-12-13-20 13 4 3z" fill="#8a8a8a"/></g>${viseur}`)],
  ['Notice', 'Rédigée pour vous', () => cadre(`<path d="M18 24h98" stroke="#000" stroke-width="6"/>${lignes(18, 46, 204, 4)}<path d="M18 98h64" stroke="${ROUGE}" stroke-width="4"/>${lignes(18, 114, 204, 4)}`)]
];

/* ---------- mètre ruban ---------- */
function ruban() {
  const boite = $('metre'), W = boite.clientWidth, H = boite.clientHeight, petit = W < 720, bw = petit ? 94 : 142, bh = petit ? 76 : 106;
  const x0 = Math.max(16, document.querySelector('.atelier h2').getBoundingClientRect().left - boite.getBoundingClientRect().left);
  const k = (W - x0 - bw - (petit ? 12 : Math.min(x0, 40))) / MAX, q = C()[S.cote], x = x0 + q.v * k;
  const th = petit ? 36 : 50, ty = H - th - 14, by = H - bh - 6, inp = $('cote');
  let s = `<defs>${hachures('mur', 9, '#000', 1.5)}<linearGradient id="acier" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e2e2e2"/><stop offset="1" stop-color="#8f8f8f"/></linearGradient></defs>`;
  s += `<rect width="${x0}" height="${H}" fill="url(#mur)"/><line x1="${x0}" x2="${x0}" y1="0" y2="${H}" stroke="#000" stroke-width="3"/><line x1="${x0}" x2="${W}" y1="${H - 6}" y2="${H - 6}" stroke="#000" stroke-width="2"/>`;
  for (let m = 1; m <= MAX; m++) if (x0 + m * k > x + bw) s += `<path d="M${x0 + m * k} ${H - 7}v-12" stroke="#000" stroke-width="2"/><text x="${x0 + m * k}" y="${H - 26}" font-size="15" text-anchor="middle" fill="#000">${m}</text>`;
  s += `<rect x="${x0}" y="${ty}" width="${x - x0 + 6}" height="${th}" fill="#ffd208"/><rect x="${x0}" y="${ty + th - 6}" width="${x - x0 + 6}" height="6" fill="#e0b400"/><path d="M${x0} ${ty}H${x + 6}M${x0} ${ty + th}H${x + 6}" stroke="#000" stroke-width="2"/>`;
  const pas = k * .05 >= 3.6 ? .05 : .1, dec = k * .1 >= 12.5, fd = Math.min(17, k * .092).toFixed(1);
  for (let i = 1; i * pas < q.v - .001; i++) {
    const m = i * pas, px = x0 + m * k, dm = Math.abs(m * 10 - Math.round(m * 10)) < .001, me = Math.abs(m - Math.round(m)) < .001, d5 = Math.abs(m * 2 - Math.round(m * 2)) < .001;
    if (me) s += `<rect x="${px - (petit ? 12 : 17)}" y="${ty + 5}" width="${petit ? 24 : 34}" height="${th - 16}" fill="#000"/><text x="${px}" y="${ty + th / 2 + (petit ? 3 : 5)}" font-family="Sofia XC,Arial Narrow,sans-serif" font-weight="800" font-size="${petit ? 19 : 27}" text-anchor="middle" fill="#ffd208">${Math.round(m)} m</text>`;
    else {
      s += `<path d="M${px} ${ty + 1}v${d5 ? th * .5 : dm ? th * .32 : th * .18}" stroke="#000" stroke-width="${dm ? 1.6 : 1}"/>`;
      if (dm && dec && Math.abs(m - Math.round(m)) > .11) s += `<text x="${px}" y="${ty + th - 11}" font-family="Sofia XC,Arial Narrow,sans-serif" font-weight="800" font-size="${fd}" text-anchor="middle" fill="#000">${Math.round((m % 1) * 100)}</text>`;
    }
  }
  s += `<path d="M${x0 + 1} ${ty - 9}h9v${th + 15}h-9z" fill="url(#acier)" stroke="#000" stroke-width="1.6"/>${petit ? '' : `<circle cx="${x0 + 21}" cy="${ty + th * .5}" r="3.4" fill="#8f8f8f" stroke="#000"/>`}`;
  const r = petit ? 18 : 26;
  s += `<g transform="translate(${x} ${by})"><rect x="${bw * .16}" y="-9" width="${bw * .26}" height="16" rx="4" fill="#8f8f8f" stroke="#000" stroke-width="2"/><path d="M0 ${bh}V${r}Q0 0 ${r} 0H${bw - r * 1.4}Q${bw} 0 ${bw} ${r * 1.4}V${bh - 10}Q${bw} ${bh} ${bw - 10} ${bh}Z" fill="#000"/><path d="M${r} 5H${bw - r * 1.4}Q${bw - 5} 6 ${bw - 5} ${r * 1.4}" fill="none" stroke="#5b5b5b" stroke-width="2"/><rect x="${petit ? 8 : 12}" y="${petit ? 12 : 17}" width="${bw - (petit ? 16 : 24)}" height="${bh - (petit ? 24 : 35)}" rx="${petit ? 8 : 12}" fill="#fff"/><text x="${bw / 2}" y="${bh * .5 + (petit ? 10.5 : 16)}" font-family="Sofia XC,Arial Narrow,sans-serif" font-weight="800" font-size="${petit ? 29 : 46}" text-anchor="middle" fill="${ROUGE}">${nb(q.v)} m</text></g>`;
  if (inp.matches(':focus-visible')) s += `<rect x="${x - 5}" y="${by - 14}" width="${bw + 10}" height="${bh + 19}" fill="none" stroke="#000" stroke-width="3" rx="4"/>`;
  const svg = $('ruban'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
  inp.style.left = x0 + q.min * k + 'px'; inp.style.width = (q.max - q.min) * k + bw + 'px'; inp.style.setProperty('--boitier', bw + 'px');
}

/* ---------- mise à jour ---------- */
function dessiner() {
  const svg = $('plan'), W = svg.clientWidth || 640, serre = W < 480, haut = S.cote === 'h', c = C(), q = c[S.cote];
  let vb = [0, 0, 668, 451];
  if (serre) vb = haut ? [80, 60, 508, 391] : [246, 26, 410, 416];
  const fs = Math.min(21, Math.max(15, 14.5 * vb[2] / W));
  svg.setAttribute('viewBox', vb.join(' '));
  svg.innerHTML = haut ? facade(false, fs) : plan(false, fs, serre);
  $('c-piece').textContent = haut ? 'DPC4 Façades' : 'DPC2 Plan de masse';
  $('c-projet').textContent = S.type === 'clim' ? 'Clim en façade' : `${PROJETS[S.type].nom} ${nb(c.l.v)} × ${nb(c.a.v)} m`;
  svg.setAttribute('aria-label', `${haut ? 'Façade' : 'Plan de masse'} d'un terrain fictif. ${PROJETS[S.type].nom}, ${Object.values(c).map(d => `${d.nom.toLowerCase()} ${nb(d.v)} mètres`).join(', ')}.`);
  const [f, delai, note] = formalite();
  $('r-formalite').textContent = f; $('r-delai').textContent = delai;
  $('r-lib').textContent = S.type === 'clim' ? 'Distance au voisin' : 'Emprise au sol';
  $('r-valeur').textContent = S.type === 'clim' ? nb(c.d.v) + ' m' : nb(surface(), 1) + ' m²';
  $('r-note').innerHTML = `${note} Seuils de <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/${{ pergola: 'F36773', abri: 'F662', clim: 'F36778' }[S.type]}">service-public.gouv.fr</a>, hors secteur protégé.`;
  const i = $('cote'); i.min = q.min; i.max = q.max; i.value = q.v; i.setAttribute('aria-label', `${q.nom}, en mètres`); i.setAttribute('aria-valuetext', `${nb(q.v)} mètres`);
  ruban();
}
let attente;
function feuilles() { cancelAnimationFrame(attente); attente = requestAnimationFrame(() => { $('feuilles').innerHTML = PIECES.map(([n, d, f]) => `<li>${f()}<b>${n}</b><span>${d}</span></li>`).join(''); }); }
function tout() { dessiner(); feuilles(); }
function boutonsCotes() {
  $('cotes').innerHTML = Object.entries(C()).map(([k, d]) => `<label><input type="radio" name="cote" id="q-${k}" value="${k}" ${k === S.cote ? 'checked' : ''}><span>${d.nom}</span></label>`).join('');
}

/* ---------- textes selon le public ---------- */
const TEXTES = {
  poseur: { titre: 'Le dossier de\u00a0mairie, prêt avant de\u00a0quitter le\u00a0client', chapo: "Une adresse, les cotes, trois photos. Avant-Pose remplit le Cerfa, dessine les plans et place votre ouvrage sur la photo du terrain. Le client signe, il ne reste qu’à déposer.", visite: 'Tout se fait pendant le rendez-vous', signature: 'Le client signe sur votre téléphone. Vous repartez avec un PDF complet et la marche à suivre pour sa mairie.' },
  particulier: { titre: 'Votre dossier de\u00a0mairie, plans\u00a0compris', chapo: "Pour déclarer vos travaux, donnez l’adresse, les cotes et trois photos. Avant-Pose remplit le Cerfa, dessine les plans et place votre projet sur la photo du terrain. Vous relisez, vous signez, vous déposez.", visite: 'Quatre étapes, sans logiciel de dessin', signature: 'Vous signez à l’écran. Vous récupérez un PDF complet et la marche à suivre pour votre mairie.' }
};
function profil(p) {
  const pro = p === 'poseur';
  $('f-' + p).checked = true; $('b-volume').hidden = !pro;
  $('l-chantier').textContent = pro ? 'Vous posez surtout' : 'Votre projet';
  $('l-prix').textContent = pro ? 'À 79 € HT par mois, vous prenez ?' : 'À 59 € le dossier, vous prenez ?';
}
function choisirPublic(p) {
  $('pub-' + p).checked = true;
  for (const e of document.querySelectorAll('[data-v]')) e.textContent = TEXTES[p][e.dataset.v];
  profil(p);
}

/* ---------- mesure, sans cookie ---------- */
const visite = (self.crypto?.randomUUID?.() || String(Math.random())).slice(0, 36);
function suivre(event, properties = {}) {
  (window.suiviAvantPose ||= []).push([event, properties]);
  if (!CFG.posthogKey) return;
  fetch(CFG.posthogHost + '/i/v0/e/', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ api_key: CFG.posthogKey, event, distinct_id: visite, properties: { ...properties, $process_person_profile: false, $current_url: location.origin + location.pathname } }) }).catch(() => {});
}
const vus = new Set(), suivreUnefois = (e, p) => vus.has(e) || (vus.add(e), suivre(e, p));

/* ---------- événements ---------- */
$('cote').addEventListener('input', e => { S.touche = true; C()[S.cote].v = +e.target.value; tout(); suivreUnefois('demo_utilisee', { type: S.type }); });
for (const ev of ['focus', 'blur']) $('cote').addEventListener(ev, ruban);
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'type') { S.type = t.value; S.cote = Object.keys(C())[0]; S.touche = true; boutonsCotes(); tout(); suivre('demo_type', { type: S.type }); }
  if (t.name === 'cote') { S.cote = t.value; S.touche = true; dessiner(); }
  if (t.name === 'public') { choisirPublic(t.value); suivre('public_choisi', { public: t.value }); }
  if (t.name === 'profil') profil(t.value);
});
document.addEventListener('click', e => {
  const a = e.target.closest('[data-suivi]'); if (!a) return;
  suivre(a.dataset.suivi);
  if (a.dataset.offre) profil(a.dataset.offre);
});
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)), r = $('retour'), b = $('envoyer'), dire = (t, ko) => { r.textContent = t; r.className = 'plein' + (ko ? ' ko' : ''); };
  if (f.site) return;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(f.email || '')) { dire("Vérifiez l’adresse e-mail : il manque quelque chose autour du @.", true); $('f-email').focus(); return; }
  if (!CFG.supabaseUrl) { dire("Aperçu : le formulaire marche, mais l’inscription n’est pas enregistrée tant que la page n’est pas branchée.", true); return; }
  const c = C(), src = Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => /^(utm_\w+|gclid)$/.test(k)).map(([k, v]) => [k, v.slice(0, 80)]));
  const ligneBase = { profil: f.profil, email: f.email.trim(), chantier: f.chantier || null, volume: (f.profil === 'poseur' && f.volume) || null, prix: f.prix || null, essai: { type: S.type, cotes: Object.fromEntries(Object.entries(c).map(([k, d]) => [k, d.v])) }, source: src };
  b.disabled = true; dire('Envoi…');
  try {
    const rep = await fetch(CFG.supabaseUrl + '/rest/v1/inscriptions', { method: 'POST', headers: { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + CFG.supabaseKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(ligneBase) });
    if (!rep.ok) throw new Error(rep.status);
    suivre('inscription', { profil: f.profil, chantier: f.chantier || 'sans-reponse', prix: f.prix || 'sans-reponse' });
    e.target.reset(); profil(f.profil); dire("C’est noté. Vous recevrez un e-mail à l’ouverture, en mars 2027.");
  } catch { dire("L’inscription n’est pas passée. Vérifiez votre connexion et réessayez.", true); }
  b.disabled = false;
});

/* ---------- démarrage ---------- */
$('mentions').textContent = CFG.editeur ? `Éditeur : ${CFG.editeur}. Hébergeur : ${CFG.hebergeur}. Contact : ${CFG.contact}.` : "Éditeur, adresse, SIRET et hébergeur : à compléter avant la mise en ligne.";
$('responsable').textContent = CFG.editeur || 'à compléter avant la mise en ligne';
$('mesure').hidden = !CFG.posthogKey;
if (CFG.contact) $('contact').append(Object.assign(document.createElement('a'), { href: 'mailto:' + CFG.contact, textContent: CFG.contact }), '.');
else $('contact').textContent = 'adresse à compléter avant la mise en ligne.';
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, v: Object.fromEntries(Object.entries(PROJETS).map(([k, p]) => [k, Object.fromEntries(Object.entries(p.cotes).map(([q, d]) => [q, d.v]))])), f: Object.fromEntries(new FormData($('form'))), p: document.querySelector('[name=public]:checked').value }));
function reprendre(d) {
  if (!d?.S) return;
  Object.assign(S, d.S); for (const k in d.v) for (const q in d.v[k]) if (PROJETS[k]?.cotes[q]) PROJETS[k].cotes[q].v = d.v[k][q];
  $('t-' + S.type).checked = true; choisirPublic(d.p || 'poseur');
  for (const [k, v] of Object.entries(d.f || {})) for (const e of document.getElementsByName(k)) if (e.type === 'radio') e.checked = e.value === v; else e.value = v;
  profil(d.f?.profil || 'poseur'); boutonsCotes(); tout();
}
choisirPublic(location.hash === '#particulier' ? 'particulier' : 'poseur');
boutonsCotes(); tout();
hot?.ready?.(reprendre);
document.fonts?.ready.then(dessiner);
const taille = new ResizeObserver(dessiner); taille.observe($('metre'));
suivre('page_vue', { public: document.querySelector('[name=public]:checked').value });

/* une seule animation : le mètre se tire tout seul la première fois qu'on le voit */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const oeil = new IntersectionObserver(([v]) => {
    if (!v.isIntersecting) return;
    oeil.disconnect(); if (S.touche) return;
    const but = PROJETS.pergola.cotes.l.v, t0 = performance.now(), duree = 1100;
    const pas = t => {
      if (S.touche) return;
      const a = Math.min(1, (t - t0) / duree), e = 1 - (1 - a) ** 3;
      PROJETS.pergola.cotes.l.v = a < 1 ? Math.round((2 + (but - 2) * e) * 20) / 20 : but;
      dessiner(); if (a < 1) requestAnimationFrame(pas); else feuilles();
    };
    requestAnimationFrame(pas);
  }, { threshold: .6 });
  oeil.observe($('metre'));
}
}
