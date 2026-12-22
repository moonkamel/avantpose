/** Les pages montrées pour chaque exemple : numéro dans le PDF, titre, explication. */
type Exemple = { titre: string; description: string; intro: string; plans: [number, string, string][]; cerfa: [number, string][] };
const SITUATION: [number, string, string] = [21, 'DPC1, plan de situation', 'Il montre où se trouve le terrain dans la commune. Dans un vrai dossier, le fond est la carte de l’IGN.'];
const NOTICE = 'Elle résume le projet, avec les seules informations saisies. Elle est facultative.';
const FIN = 'Voici les pièces produites par Préalable. Dans cet exemple, les photos sont remplacées par un décor dessiné. La mairie décide.';
const photos = (n: number): [number, string, string][] => [[n, 'DPC6, image du projet', 'L’ouvrage est dessiné sur la photo, à la taille donnée par les cotes. Ici, le décor est inventé.'], [n + 1, 'DPC7, photo de près', 'Le plan de situation et le plan de masse montrent d’où elle est prise. Ici, un décor inventé.'], [n + 2, 'DPC8, photo de loin', 'Le terrain vu de la rue. Ici, un décor inventé.']];
export const EXEMPLES: Record<'pergola' | 'abri' | 'carport' | 'clim', Exemple> = {
  pergola: {
    titre: 'Exemple de déclaration préalable pour une pergola', description: 'Les pièces d’une déclaration préalable pour une pergola de 12 m² accolée à une maison, en images et en PDF. Exemple fictif.',
    intro: `Une pergola en aluminium de 4 m sur 3 m, contre une maison. Elle fait 12 m² : il faut une déclaration préalable, car l’aspect de la maison change. ${FIN}`,
    plans: [SITUATION, [22, 'DPC2, plan de masse', 'Le terrain vu du dessus. L’existant est en noir, le projet en rouge, avec ses dimensions et ses distances aux deux limites les plus proches.'], [23, 'DPC4, façades avant et après', 'Le mur concerné avant et après les travaux, avec les hauteurs, les matériaux et la teinte.'], ...photos(24), [27, 'Notice', NOTICE], [28, 'Mandat', 'Il permet au poseur de déposer le dossier et d’échanger avec la mairie, pour ce projet seulement. Il est facultatif.']],
    cerfa: [[4, 'Le déclarant'], [5, 'Le terrain'], [6, 'Les travaux'], [7, 'L’emprise au sol'], [11, 'La signature'], [13, 'Le bordereau des pièces'], [14, 'Le bordereau, suite']],
  },
  abri: {
    titre: 'Exemple de déclaration préalable pour un abri de jardin', description: 'Les pièces d’une déclaration préalable pour un abri de jardin de 7,50 m², en images et en PDF. Exemple fictif.',
    intro: `Un abri en bois de 3 m sur 2,50 m, au fond du jardin. Il fait 7,50 m² : au-delà de 5 m², il faut une déclaration préalable. ${FIN}`,
    plans: [SITUATION, [22, 'DPC2, plan de masse', 'L’abri, ses dimensions, et ses distances aux limites et à la maison.'], [23, 'DPC4, façades', 'Les quatre façades de l’abri, avec les hauteurs, les matériaux et la teinte.'], ...photos(24), [27, 'Notice', NOTICE]],
    cerfa: [[6, 'Les travaux'], [7, 'Les surfaces']],
  },
  carport: {
    titre: 'Exemple de déclaration préalable pour un carport', description: 'Les pièces d’une déclaration préalable pour un carport de 15 m², en images et en PDF. Exemple fictif.',
    intro: `Un carport de 3 m sur 5 m, séparé de la maison. Il fait 15 m² : au-delà de 5 m², il faut une déclaration préalable. ${FIN}`,
    plans: [SITUATION, [22, 'DPC2, plan de masse', 'Le carport, ses dimensions, et ses distances aux limites et à la maison.'], [23, 'DPC4, façades', 'Les façades du carport, avec les hauteurs, les matériaux et la teinte.'], ...photos(24), [27, 'Notice', NOTICE]],
    cerfa: [[6, 'Les travaux'], [7, 'L’emprise au sol']],
  },
  clim: {
    titre: 'Exemple de déclaration préalable pour une climatisation', description: 'Les pièces d’une déclaration préalable pour un groupe de climatisation en façade, en images et en PDF. Exemple fictif.',
    intro: `Un groupe extérieur de 0,80 m sur 0,60 m, fixé au mur d’une maison. Il change l’aspect de la façade : il faut une déclaration préalable. ${FIN}`,
    plans: [SITUATION, [22, 'DPC2, plan de masse', 'La place du groupe sur le terrain.'], [23, 'DPC2, détail', 'Le groupe est petit : une seconde feuille le montre de plus près.'], [24, 'DPC4, façades avant et après', 'Le mur avant et après la pose.'], [25, 'DPC4, détail', 'Le groupe vu de face et de côté, avec sa hauteur de pose.'], ...photos(26), [29, 'Notice', NOTICE]],
    cerfa: [[6, 'Les travaux']],
  },
};
