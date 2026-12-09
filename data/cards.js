export const CARD_BACK = {
  id: 'card-back',
  label: 'Punggung Kartu',
  image: './assets/cards/card-back.webp',
  alt: 'Punggung kartu biru dengan jejak cakar'
};

const cardDesigns = [
  ['heart-cat', 'Kucing dan Hati', 'kucing berpipi merah bermata >< memegang ponsel dengan ikon hati di dekat kepalanya'],
  ['laughing-cat', 'Kucing Tertawa', 'kucing tertawa dengan mulut terbuka dan mata terpejam'],
  ['noodle-cat', 'Kucing Makan Mi', 'kucing menyeruput mi dari mangkuk'],
  ['sparkly-cat', 'Kucing Mata Berbinar', 'kucing bermata lebar berkilau dan berpipi merah dengan kedua kaki di depan dada'],
  ['jumping-cat', 'Kucing Melompat', 'kucing melompat dengan badan menyamping'],
  ['chef-cat', 'Kucing Koki', 'kucing bertopi koki dengan syal merah'],
  ['worried-cat', 'Kucing Sedih', 'kucing berekspresi sedih dengan setetes air mata'],
  ['confused-cat', 'Kucing Bingung', 'kucing dengan tanda tanya di atas kepalanya'],
  ['doctor-cat', 'Kucing Dokter', 'kucing memegang stetoskop'],
  ['waving-cat', 'Kucing Jempol', 'kucing tersenyum sambil mengacungkan jempol besar'],
  ['music-cat', 'Kucing Dengar Musik', 'kucing mengenakan headphone ungu dan hijau'],
  ['glasses-cat', 'Kucing Panik', 'kucing bermata bulat melotot dan berkeringat sambil memegang ponsel'],
  ['bug-cat', 'Kucing dan Serangga', 'kucing dengan serangga cokelat besar di badannya'],
  ['blushing-cat', 'Kucing Tersipu', 'kucing berpipi merah dengan kedua kaki depan dirapatkan']
];

export const CATALOG_CARDS = cardDesigns.map(([id, label, description]) => ({
  id,
  label,
  clue: `Cari ${description}.`,
  image: `./assets/cards/${id}.webp`,
  alt: description
}));
