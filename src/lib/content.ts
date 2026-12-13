// Contenus fournis par le ministère. Pour ajouter une photo : l'envoyer dans public/galerie
// puis ajouter une ligne dans PHOTOS.
export type Photo = { file: string; w: number; h: number; alt: string; caption: string };
export type PhotoGroup = { title: string; photos: Photo[] };

export const PHOTO_GROUPS: PhotoGroup[] = [
  {
    title: "Citations de l'Évêque Samyh LENDIRA",
    photos: [
      { file: "citation-samyh-lendira-1.jpg", w: 1000, h: 560, alt: "Citation de l'Évêque Samyh LENDIRA : Dieu hait l'iniquité", caption: "Dieu hait l'iniquité" },
      { file: "citation-samyh-lendira-2.jpg", w: 1000, h: 666, alt: "Citation de l'Évêque Samyh LENDIRA sur l'intégrité", caption: "Accepte d'être critiqué lorsque tu fais ce qui est juste" },
      { file: "citation-samyh-lendira-3.jpg", w: 1000, h: 562, alt: "Citation de l'Évêque Samyh LENDIRA, Osée 4:6", caption: "Manque de connaissance (Osée 4:6)" },
    ],
  },
  {
    title: "Citations du Pasteur Élodie M.",
    photos: [
      { file: "citation-elodie-m-1.jpg", w: 851, h: 1280, alt: "Citation du Pasteur Élodie M. : aie le discernement", caption: "Aie le discernement" },
      { file: "citation-elodie-m-2.jpg", w: 1000, h: 1000, alt: "Citation du Pasteur Élodie M. : se retirer, c'est parfois se respecter", caption: "Se retirer, c'est parfois se respecter" },
    ],
  },
  {
    title: "Annonces",
    photos: [
      { file: "annonce-bonne-rentree-2026-2027.jpg", w: 1000, h: 561, alt: "Visuel Bonne rentrée 2026-2027, La double Faveur, avec le Pasteur Élodie M.", caption: "Bonne rentrée 2026-2027" },
      { file: "annonce-anniversaire-anouchka-lendira.jpg", w: 810, h: 1080, alt: "Joyeux anniversaire Rév. Pasteur Anouchka LENDIRA, mardi 25 août 2026", caption: "Joyeux anniversaire, Rév. Pasteur Anouchka LENDIRA (25 août 2026)" },
    ],
  },
  {
    title: "Cultes",
    photos: [
      { file: "culte-moment-1.jpg", w: 1000, h: 666, alt: "Moment de culte à l'église", caption: "Moment de culte" },
    ],
  },
];

export type Teaching = {
  slug: string; day: string; title: string; paragraphs: string[]; declarationTitle: string; declaration: string[]; amen: string;
};

export const TEACHINGS: Teaching[] = [
  {
    slug: "jour-1-detruire-les-marques-sataniques",
    day: "1er jour",
    title: "Détruire toutes les marques sataniques dans les vies",
    paragraphs: [
      "En ce premier jour de notre grand programme, nous avons été conduits dans un temps de prière et d’enseignement autour d’une vérité essentielle : aucune marque négative ne doit continuer à exercer une influence sur nos vies, nos familles et notre destinée.",
      "Que toute donnée, toute empreinte et toute influence négative qui nous limite ou qui agit contre nous soit effacée par la puissance du Nom de notre Seigneur Jésus-Christ.",
      "Parce que nous appartenons à Dieu et que nous sommes de Sa nature, il ne doit rien subsister du caractère des ténèbres en nous. Nous refusons désormais de donner au diable quelque accès que ce soit à nos vies.",
      "Toute influence du diable s’arrête dès aujourd’hui, au nom suprême de Jésus-Christ.",
      "Que tout péché qui nous accuse et qui pourrait donner un accès au monde des ténèbres dans nos vies soit effacé, afin que nous marchions dans la liberté, la sainteté et la présence de Dieu.",
    ],
    declarationTitle: "Déclare de foi :",
    declaration: [
      "Que la marque du Sang de Jésus-Christ soit la seule marque qui demeure sur ma vie.",
      "Que toute marque contraire à la volonté de Dieu soit effacée.",
      "Que ma vie, ma famille et ma destinée soient désormais consacrées à Dieu, et plongées dans le sang de Jesus-Christ au nom puissant de Jésus-Christ.",
    ],
    amen: "Amen Amen Amen !",
  },
];
