// The pictures of the stories. Facts from Tony (`records/2026-12-03-story-pictures.md`), one record per story.
// Written by hand. Every picture must pass `pictureProblems` in `../pictures.ts`: the artist died before 1956 and it came out before 1931.
// The Internet Archive file links are IIIF crops of one page. Use them as given.

import type { PictureRecord } from "../pictures.js";

const AESOP_WEIR = "Three Hundred Aesop's Fables, tr. George Fyler Townsend, Routledge, London, 1867";
const AESOP_BEWICK = "The Fables of Aesop, and Others, E. Walker for T. Bewick, Newcastle, 1818";
const IA_FREE = "Internet Archive: possible copyright status NOT_IN_COPYRIGHT.";
const WEIR_ENGRAVER = [{ name: "John Greenaway", died: 1890 }] as const;
const BAYES_ENGRAVER = [{ name: "Dalziel Brothers", died: 1906 }] as const;

export const PICTURES: readonly PictureRecord[] = [
  {
    id: "poe-shadow-a-parable",
    fileUrl:
      "https://upload.wikimedia.org/wikipedia/commons/2/26/Een_masker_luidt_de_doodsklok_Un_masque_sonne_le_Glas_Funebre_%28titel_op_object%29%2C_RP-P-1954-157.jpg",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Een_masker_luidt_de_doodsklok_Un_masque_sonne_le_Glas_Funebre_(titel_op_object),_RP-P-1954-157.jpg",
    artist: "Odilon Redon",
    artistDied: 1916,
    firstPublished: 1882,
    publication: "A Edgar Poe, album of six lithographs, plate 3 'Un masque sonne le glas funebre', G. Fischbacher, Paris, 1882",
    publicDomain: "Commons page CC0; Rijksmuseum: Copyright: Publiek domein (public domain).",
    tier: "C",
  },
  {
    id: "aesop-the-dog-and-the-shadow",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/threehundredaeso00aesouoft%2Fthreehundredaeso00aesouoft_jp2.zip%2Fthreehundredaeso00aesouoft_jp2%2Fthreehundredaeso00aesouoft_0049.jp2/130,399,1800,1413/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/threehundredaeso00aesouoft/page/n48/mode/1up",
    artist: "Harrison Weir",
    artistDied: 1906,
    firstPublished: 1867,
    publication: AESOP_WEIR,
    publicDomain: IA_FREE,
    tier: "A",
    alsoCredited: WEIR_ENGRAVER,
  },
  {
    id: "aesop-the-lark-burying-her-father",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/historyofbritish11797bewi%2Fhistoryofbritish11797bewi_jp2.zip%2Fhistoryofbritish11797bewi_jp2%2Fhistoryofbritish11797bewi_0216.jp2/475,815,1738,1048/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/historyofbritish11797bewi/page/n215/mode/1up",
    artist: "Thomas Bewick",
    artistDied: 1828,
    firstPublished: 1797,
    publication: "History of British Birds vol 1 (Land Birds), 'The Skylark', Beilby and Bewick, Newcastle, 1797",
    publicDomain: "Internet Archive and Biodiversity Heritage Library: not in copyright.",
    tier: "C",
  },
  {
    id: "bierce-the-other-lodgers",
    fileUrl: "https://upload.wikimedia.org/wikipedia/commons/1/1d/City_of_Atlanta%2C_Georgia_No._2_-_MET_DP237603.jpg",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:City_of_Atlanta,_Georgia_No._2_-_MET_DP237603.jpg",
    artist: "George N. Barnard",
    artistDied: 1902,
    firstPublished: 1866,
    publication: "Album print 'City of Atlanta, Ga. No. 2' (Metropolitan Museum of Art), 1866",
    publicDomain: "Commons page CC0; Metropolitan Museum of Art Open Access.",
    tier: "C",
  },
  {
    id: "aesop-the-bull-the-lioness-and-the-wild-boar-hunter",
    fileUrl: "https://upload.wikimedia.org/wikipedia/commons/3/36/Leeuwin%2C_RP-P-H-H-535.jpg",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Leeuwin,_RP-P-H-H-535.jpg",
    artist: "Antonio Tempesta",
    artistDied: 1630,
    firstPublished: 1650,
    publication: "Animal series (Nova raccolta de li animali piu curiosi del mondo), plate 'Leena / Leonessa', de' Rossi, Rome, 1650",
    publicDomain: "Commons page CC0; Rijksmuseum: Publiek domein (public domain).",
    tier: "C",
  },
  {
    id: "hearn-a-dead-secret",
    fileUrl: "https://images.metmuseum.org/CRDImages/as/original/2013_803_20.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/78693",
    artist: "Toriyama Sekien",
    artistDied: 1788,
    firstPublished: 1781,
    publication: "Konjaku Hyakki Shui, spread with Ame-onna and Ao-andon, Edo, 1781",
    publicDomain: "Metropolitan Museum of Art Open Access: the collection API says isPublicDomain true.",
    tier: "C",
  },
  {
    id: "hearn-mujina",
    fileUrl: "https://upload.wikimedia.org/wikipedia/commons/4/4a/Kinokuni_Hill_and_Distant_View_of_Akasaka_Tameike_LACMA_M.2007.152.17.jpg",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Kinokuni_Hill_and_Distant_View_of_Akasaka_Tameike_LACMA_M.2007.152.17.jpg",
    artist: "Utagawa Hiroshige",
    artistDied: 1858,
    firstPublished: 1857,
    publication: "One Hundred Famous Views of Edo no. 85, 1857",
    publicDomain: "Commons: public domain (LACMA M.2007.152.17).",
    tier: "C",
  },
  {
    id: "aesop-the-boys-and-the-frogs",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/fablesofaesopoth1818aeso%2Ffablesofaesopoth1818aeso_jp2.zip%2Ffablesofaesopoth1818aeso_jp2%2Ffablesofaesopoth1818aeso_0409.jp2/196,326,1290,939/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/fablesofaesopoth1818aeso/page/n408/mode/1up",
    artist: "Thomas Bewick",
    artistDied: 1828,
    firstPublished: 1818,
    publication: AESOP_BEWICK,
    publicDomain: IA_FREE,
    tier: "B",
  },
  {
    id: "grimm-mr-korbes",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/householdstories00grimrich%2Fhouseholdstories00grimrich_jp2.zip%2Fhouseholdstories00grimrich_jp2%2Fhouseholdstories00grimrich_0223.jp2/106,138,1728,577/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/householdstories00grimrich/page/n208/mode/1up",
    artist: "Walter Crane",
    artistDied: 1915,
    firstPublished: 1882,
    publication: "Household Stories from the Collection of the Brothers Grimm, tr. Lucy Crane, Macmillan, London, 1882",
    publicDomain: IA_FREE,
    tier: "A",
  },
  {
    id: "aesop-the-wolf-in-sheeps-clothing",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/fablesofaesopoth1818aeso%2Ffablesofaesopoth1818aeso_jp2.zip%2Ffablesofaesopoth1818aeso_jp2%2Ffablesofaesopoth1818aeso_0279.jp2/151,278,1291,932/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/fablesofaesopoth1818aeso/page/n278/mode/1up",
    artist: "Thomas Bewick",
    artistDied: 1828,
    firstPublished: 1818,
    publication: AESOP_BEWICK,
    publicDomain: IA_FREE,
    tier: "B",
  },
  {
    id: "andersen-the-dumb-book",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/whatmoonsawother00andeiala%2Fwhatmoonsawother00andeiala_jp2.zip%2Fwhatmoonsawother00andeiala_jp2%2Fwhatmoonsawother00andeiala_0183.jp2/106,375,2067,2234/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/whatmoonsawother00andeiala/page/n180/mode/1up",
    artist: "Alfred Walter Bayes",
    artistDied: 1909,
    firstPublished: 1866,
    publication: "What the Moon Saw, and Other Tales, tr. H. W. Dulcken, plate 'The Power of the Book', Routledge, London, 1866",
    publicDomain: IA_FREE,
    tier: "A",
    alsoCredited: BAYES_ENGRAVER,
  },
  {
    id: "aesop-the-ass-in-the-lions-skin",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/threehundredaeso00aesouoft%2Fthreehundredaeso00aesouoft_jp2.zip%2Fthreehundredaeso00aesouoft_jp2%2Fthreehundredaeso00aesouoft_0217.jp2/199,247,1749,1190/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/threehundredaeso00aesouoft/page/n216/mode/1up",
    artist: "Harrison Weir",
    artistDied: 1906,
    firstPublished: 1867,
    publication: AESOP_WEIR,
    publicDomain: IA_FREE,
    tier: "A",
    alsoCredited: WEIR_ENGRAVER,
  },
  {
    id: "chekhov-joy",
    fileUrl: "https://upload.wikimedia.org/wikipedia/commons/3/3e/Twee_mannen_lezen_de_krant_in_het_park%2C_RP-P-OB-41.052.jpg",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Twee_mannen_lezen_de_krant_in_het_park,_RP-P-OB-41.052.jpg",
    artist: "Honore Daumier",
    artistDied: 1879,
    firstPublished: 1846,
    publication: "Le Charivari, 30 August 1846; series Les bons bourgeois no. 14, Aubert, Paris",
    publicDomain: "Commons page CC0; Rijksmuseum: Publiek domein (public domain).",
    tier: "C",
  },
  {
    id: "aesop-the-lamp",
    fileUrl: "https://upload.wikimedia.org/wikipedia/commons/1/1a/Vrouw_vult_een_brandende_olielamp_bij_De_Lamp%2C_RP-P-OB-45.663.jpg",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Vrouw_vult_een_brandende_olielamp_bij_De_Lamp,_RP-P-OB-45.663.jpg",
    artist: "Jan Luyken",
    artistDied: 1712,
    firstPublished: 1711,
    publication: "Het leerzaam huisraad, plate 'De Lamp', Amsterdam, 1711",
    publicDomain: "Commons page CC0; Rijksmuseum: Publiek domein (public domain).",
    tier: "C",
  },
  {
    id: "andersen-a-leaf-from-the-sky",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/whatmoonsawother00andeiala%2Fwhatmoonsawother00andeiala_jp2.zip%2Fwhatmoonsawother00andeiala_jp2%2Fwhatmoonsawother00andeiala_0181.jp2/97,210,2011,2479/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/whatmoonsawother00andeiala/page/n178/mode/1up",
    artist: "Alfred Walter Bayes",
    artistDied: 1909,
    firstPublished: 1866,
    publication: "What the Moon Saw, and Other Tales, plate 'The Poor Girl's Treasure', Routledge, London, 1866",
    publicDomain: IA_FREE,
    tier: "A",
    alsoCredited: BAYES_ENGRAVER,
  },
  {
    id: "grimm-the-straw-the-coal-and-the-bean",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/householdstories00grimrich%2Fhouseholdstories00grimrich_jp2.zip%2Fhouseholdstories00grimrich_jp2%2Fhouseholdstories00grimrich_0134.jp2/214,118,1759,589/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/householdstories00grimrich/page/n123/mode/1up",
    artist: "Walter Crane",
    artistDied: 1915,
    firstPublished: 1882,
    publication: "Household Stories from the Collection of the Brothers Grimm, tr. Lucy Crane, Macmillan, London, 1882",
    publicDomain: IA_FREE,
    tier: "A",
  },
  {
    id: "aesop-the-shepherds-boy-and-the-wolf",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/fablesofaesopoth1818aeso%2Ffablesofaesopoth1818aeso_jp2.zip%2Ffablesofaesopoth1818aeso_jp2%2Ffablesofaesopoth1818aeso_0095.jp2/158,310,1293,941/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/fablesofaesopoth1818aeso/page/n94/mode/1up",
    artist: "Thomas Bewick",
    artistDied: 1828,
    firstPublished: 1818,
    publication: AESOP_BEWICK,
    publicDomain: IA_FREE,
    tier: "B",
  },
  {
    id: "aesop-the-town-mouse-and-the-country-mouse",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/threehundredaeso00aesouoft%2Fthreehundredaeso00aesouoft_jp2.zip%2Fthreehundredaeso00aesouoft_jp2%2Fthreehundredaeso00aesouoft_0201.jp2/209,333,1690,1023/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/threehundredaeso00aesouoft/page/n200/mode/1up",
    artist: "Harrison Weir",
    artistDied: 1906,
    firstPublished: 1867,
    publication: AESOP_WEIR,
    publicDomain: IA_FREE,
    tier: "A",
    alsoCredited: WEIR_ENGRAVER,
  },
  {
    id: "grimm-the-wolf-and-the-seven-little-goats",
    fileUrl:
      "https://iiif.archive.org/image/iiif/3/householdstories00grim2%2Fhouseholdstories00grim2_jp2.zip%2Fhouseholdstories00grim2_jp2%2Fhouseholdstories00grim2_0056.jp2/153,89,1414,483/max/0/default.jpg",
    sourceUrl: "https://archive.org/details/householdstories00grim2/page/n55/mode/1up",
    artist: "Walter Crane",
    artistDied: 1915,
    // The scan is the 1914 Macmillan reprint. The illustrations first came out in 1882 with the book, so 1882 is recorded.
    firstPublished: 1882,
    publication: "Household Stories from the Collection of the Brothers Grimm, tr. Lucy Crane, Macmillan, London, 1882 (this scan: the 1914 reprint)",
    publicDomain: IA_FREE,
    tier: "A",
  },
];
