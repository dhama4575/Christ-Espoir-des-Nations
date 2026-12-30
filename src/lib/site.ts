// Données institutionnelles communiquées par la direction. Ne rien inventer ici :
// les champs inconnus restent null et s'affichent comme "à compléter".
export const MINISTRY = {
  name: "Christ Espoir des Nations",
  short: "CEN",
  founded: "Janvier 2006",
  history:
    "Le ministère a été créé en janvier 2006, après des temps de retraite organisés en décembre 2005 à Port-Gentil, au Gabon.",
  founder: "Prophète Samyh LENDIRA",
  director: "Évêque Samyh LENDIRA L.",
  vision: "Faire des disciples, l'élite des nations.",
  mission: "Gagner des âmes à Christ.",
  slogan: "Un gagneur ne lâche jamais et un lâcheur ne gagne jamais.",
};

export type Church = {
  slug: string; name: string; status: "Église mère" | "Église locale" | "Annexe";
  leader: string | null; address: string | null; phone: string | null; hours: string | null;
};
export const CHURCHES: Church[] = [
  { slug: "nzeng-ayong", name: "C.E.N - ÉGLISE CENTRALE (Cité des grands)", status: "Église mère" },
  { slug: "lalala", name: "C.E.N - ÉGLISE LOCALE DE LALALA", status: "Église locale" },
  { slug: "bikele", name: "C.E.N - ÉGLISE LOCALE DE BIKÉLÉ", status: "Église locale" },
  { slug: "ntoum", name: "C.E.N - ANNEXE DE NTOUM", status: "Annexe" },
  { slug: "essassa", name: "C.E.N - ANNEXE D’ESSASSA", status: "Annexe" },
  { slug: "paris", name: "C.E.N - ANNEXE DE PARIS", status: "Annexe" },
].map((c) => ({ ...c, leader: null, address: null, phone: null, hours: null })) as Church[];

export const LEADERS = [
  { name: "Évêque Samyh LENDIRA", role: "Coordinateur des églises" },
  { name: "Révérend Éric AKOURI", role: "Directeur régional des Pasteurs" },
  { name: "Pasteur Aimé Neville NDONG", role: "Directeur régional de la jeunesse" },
  { name: "Jériel MITSIEKE", role: "Coordinateur régional de ROY-AL" },
  { name: "Pasteur Léna Flore AKOURI", role: "Coordinatrice régionale des femmes" },
  { name: "Pasteur Élodie MAGHI", role: "Direction du Patrimoine et de l'Événementiel" },
];

export const THEMES = [
  { title: "La Double Faveur", period: null as string | null, current: false, image: null as string | null },
  { title: "Sacerdoce et Royauté", period: "2027-2029", current: true, image: "/themes/sacerdoce-royaute-2027-2029.jpeg" },
];

export const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/themes", label: "Thèmes" },
  { href: "/eglises", label: "Églises" },
  { href: "/organisation", label: "Organisation" },
  { href: "/actualites", label: "Actualités" },
  { href: "/enseignements", label: "Enseignements" },
  { href: "/galerie", label: "Galerie" },
  { href: "/declaration-de-foi", label: "Déclaration de foi" },
  { href: "/connexion", label: "Connexion" },
];

export const FAITH = [
  "Je crois en un seul Dieu, Père tout puissant, Créateur du ciel et de la terre, des choses visibles et invisibles ;",
  "Et en un seul Seigneur, Jésus Christ, fils unique de Dieu qui n'a pas été fait mais engendré et qui est de même substance que le Père et par qui toute chose a été faite.",
  "Il a été homme par le Saint Esprit en la vierge Marie, il a été crucifié pour le pardon de nos péchés sous Ponce Pilate, il a souffert et a été enseveli.",
  "Il est ressuscité le 3ème jour selon les Saintes Ecritures, il est monté au ciel, il siège à la droite de Dieu le Père.",
  "Il viendra plein de gloire pour juger les vivants et les morts et son règne n'aura point de fin.",
  "Je crois au Saint Esprit qui est aussi Seigneur et qui donne la vie qui procède du Père du Fils, qui est adoré avec la Père et le Fils, qui a parlé et qui parle par les Prophètes, qui guérit, restaure et transforme des vies.",
  "Je crois à la Sainte Trinité, Dieu le Père, Dieu le Fils et Dieu le Saint Esprit qui sont tous un en un.",
  "Je crois à la Sainte Bible qui est la parole de Dieu.",
  "Je confesse un seul baptême par immersion au nom du Père, du Fils et du Saint Esprit comme déclaration publique d'appartenance à Christ.",
  "Et j'attends le retour du Christ, la résurrection des morts et la vie du siècle avenir.",
  "Amen.",
];
