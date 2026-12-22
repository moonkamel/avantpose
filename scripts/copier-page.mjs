// Copie la page d'accueil dans l'application, à /accueil, pour la relire en privé.
// Dans cette copie le formulaire est débranché : aucune inscription n'est enregistrée.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const ici = 'public/accueil';
rmSync(ici, { recursive: true, force: true });
cpSync('landing', ici, { recursive: true, filter: (f) => !/supabase\.sql$|\.htaccess$/.test(f) });
const c = readFileSync('landing/config.js', 'utf8').replace(/(supabaseUrl|supabaseKey|posthogKey): "[^"]*"/g, '$1: ""');
if (/https:\/\/\w+\.supabase\.co"|sb_/.test(c)) throw new Error('Le formulaire de la copie doit rester débranché.');
writeFileSync(`${ici}/config.js`, c);
