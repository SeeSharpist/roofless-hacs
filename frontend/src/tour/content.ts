// What the guide knows. Everything here is written to be read aloud, holds for
// any date and place, and avoids directions: the planner adds those from the
// real sky. To add a stop, add an entry; the planner does the rest.

export interface FigureNote {
  /** 0 to 10: how much it rewards a beginner. */
  interest: number;
  /** Star to name in the facts. */
  star?: string;
  text: string;
  /** Extra line when binoculars or a telescope are out. */
  binoculars?: string;
  telescope?: string;
}

export const CONSTELLATIONS: Record<string, FigureNote> = {
  Ori: {
    interest: 10, star: "Betelgeuse",
    text: "Start with the three stars of the Belt, then find the hunter's shoulders and feet around them. Compare the two brightest corners: Betelgeuse is a cool orange supergiant near the end of its life, while Rigel, diagonally opposite, burns blue-white.",
  },
  Tau: {
    interest: 8, star: "Aldebaran",
    text: "The V of stars is the bull's face, and orange Aldebaran is his eye. Aldebaran only seems to belong to the V. It is less than half as far away as the rest, an accident of line of sight.",
    binoculars: "Sweep the V with binoculars. Those stars are the Hyades, a true family born together.",
  },
  Gem: {
    interest: 7, star: "Pollux",
    text: "Two bright stars side by side mark the heads of the twins, Castor and Pollux. Pollux is the brighter, warmer one, and it has a planet. Castor looks single but is really six stars bound together.",
    telescope: "Castor splits neatly into two white stars at about 100 times magnification.",
  },
  CMa: {
    interest: 8, star: "Sirius",
    text: "Sirius is the brightest star in the night sky, partly because it is one of the nearest: its light takes under nine years to get here. When it is low, the air breaks that light into flashes of red, green and blue.",
  },
  CMi: {
    interest: 4, star: "Procyon",
    text: "The little dog is barely more than one star. Its name, Procyon, means 'before the dog', because from the Mediterranean it rises just ahead of Sirius.",
  },
  Aur: {
    interest: 6, star: "Capella",
    text: "Capella is the golden star at the top of a wide pentagon. It is a pair of giant suns circling each other every 104 days, much closer together than they could ever be split by eye.",
    binoculars: "Three star clusters, M36, M37 and M38, lie in a loose line through the pentagon.",
  },
  Per: {
    interest: 6, star: "Mirfak",
    text: "Perseus carries the head of Medusa, and her eye is the star Algol. Every 2.9 days a dimmer companion slides in front of it and Algol fades to a third of its light for a few hours, then recovers.",
    binoculars: "Point binoculars at Mirfak, the brightest star. It sits in a glittering spray of siblings.",
  },
  Cas: {
    interest: 8, star: "Shedar",
    text: "Five stars make a bold W, or an M, depending on when you look. The queen Cassiopeia boasted about her beauty and was set to wheel around the pole for ever, some of the time upside down.",
  },
  And: {
    interest: 6, star: "Alpheratz",
    text: "Andromeda runs in a gentle chain of stars from a corner of the Great Square of Pegasus. In the story she was chained to a rock as a sea monster's meal until Perseus flew by.",
  },
  Peg: {
    interest: 6, star: "Enif",
    text: "The winged horse flies upside down for northern viewers. The first planet known to circle a star like our Sun was found just beside the Square, at 51 Pegasi, in 1995.",
  },
  Ari: {
    interest: 3, star: "Hamal",
    text: "A small bent line of three stars is all there is to the ram. Two thousand years ago the Sun crossed the celestial equator here each March, which is why the zodiac still begins with Aries.",
  },
  Cet: {
    interest: 3, star: "Diphda",
    text: "The sea monster sprawls across a quiet part of the sky. Its strangest star is Mira, 'the wonderful', which swells and fades over about eleven months, from easily seen to far beyond the naked eye.",
  },
  Eri: {
    interest: 3, star: "Achernar",
    text: "A river of faint stars winds from Orion's foot towards the far south, ending at brilliant Achernar. That star spins so fast that it bulges at the equator, one of the least round stars known.",
  },
  UMi: {
    interest: 7, star: "Polaris",
    text: "Polaris is not especially bright, but it is the one star that hardly moves. The Earth's axis points almost straight at it, so the whole sky turns around it, and its height above the horizon matches your latitude.",
  },
  Dra: {
    interest: 4, star: "Eltanin",
    text: "The dragon coils between the two Dippers. One modest star in its tail, Thuban, was the pole star when the pyramids were built. The Earth's axis has wobbled away from it since.",
  },
  Cep: {
    interest: 3, star: "Alderamin",
    text: "Cepheus looks like a child's drawing of a house. One of its stars, Delta Cephei, pulses every 5.4 days. Stars like it gave astronomers their first reliable way to measure distances to other galaxies.",
  },
  Leo: {
    interest: 7, star: "Regulus",
    text: "A backwards question mark forms the lion's head and mane, with Regulus as the dot at the bottom. Regulus turns once in about 16 hours, fast enough to be squashed into an egg. Our Sun takes nearly a month.",
  },
  Vir: {
    interest: 4, star: "Spica",
    text: "Blue-white Spica is really two stars so close that they pull each other out of round. A dark patch nearby hides the Virgo Cluster, more than a thousand galaxies, about 54 million light-years off.",
  },
  Boo: {
    interest: 7, star: "Arcturus",
    text: "Follow the curve of the Big Dipper's handle and you 'arc to Arcturus', the orange star at the foot of a kite. In 1933 its light, caught by telescopes, was used to switch on the Chicago World's Fair.",
  },
  CrB: {
    interest: 5, star: "Alphecca",
    text: "A neat half-circle of stars makes the northern crown. A star here called T Coronae Borealis, normally far too faint to see, blazed up in 1866 and again in 1946. Count the jewels in case there is an extra one.",
  },
  Her: {
    interest: 5, star: "Kornephoros",
    text: "Look for the Keystone, a lopsided square of four stars that forms the hero's body. For all his fame Hercules is dim, and he is upside down, kneeling on the dragon's head.",
  },
  Lyr: {
    interest: 7, star: "Vega",
    text: "Vega is the brilliant blue-white star with a small parallelogram beside it, the strings of the lyre. In 1850 it became the first star after the Sun to be photographed. In about 12,000 years it will be close to the pole.",
  },
  Cyg: {
    interest: 7, star: "Deneb",
    text: "The swan flies along the Milky Way, and also makes a cross with Deneb at its head. Deneb looks a little fainter than its neighbours Vega and Altair, yet it is something like a hundred times farther away. It is a true monster.",
  },
  Aql: {
    interest: 5, star: "Altair",
    text: "Altair has a fainter star close on either side, which makes it easy to confirm. It is a near neighbour, 17 light-years away, and it spins once in about nine hours.",
  },
  Del: {
    interest: 4,
    text: "Tiny and charming, the dolphin really does look like one leaping from the water. Two of its stars are named Sualocin and Rotanev. Read them backwards for Nicolaus Venator, the astronomer who slipped his own name into a catalogue.",
  },
  Sco: {
    interest: 9, star: "Antares",
    text: "One of the few constellations that looks like its name: a curved line of stars ending in a sting. The red heart is Antares, 'rival of Mars'. Put it where our Sun is and it would swallow Mars's orbit too.",
  },
  Oph: {
    interest: 3, star: "Rasalhague",
    text: "The serpent bearer is large and faint. The Sun spends longer here than in Scorpius, so if the zodiac followed the real sky there would be thirteen signs.",
  },
  Cap: {
    interest: 3, star: "Deneb Algedi",
    text: "A big, dim triangle like a crooked smile is the sea goat, one of the oldest constellations, known in Babylon.",
    binoculars: "The star at one corner, Algedi, is a wide pair that good eyes can just split and binoculars make easy.",
  },
  Aqr: {
    interest: 3, star: "Sadalsuud",
    text: "The water carrier is faint, but look for a tight knot of four stars, his jar. Somewhere in this patch is TRAPPIST-1, a dim red star with seven Earth-sized planets.",
  },
  PsA: {
    interest: 5, star: "Fomalhaut",
    text: "Fomalhaut stands almost alone in a barren stretch of sky, which has earned it the name of the loneliest star. It is young, 25 light-years away, and wrapped in a great ring of icy dust.",
  },
  Cnc: {
    interest: 3,
    text: "The crab is the faintest figure in the zodiac, tucked between Gemini and Leo. It is worth finding for the smudge at its centre.",
  },
  Hya: {
    interest: 3, star: "Alphard",
    text: "The water snake is the largest constellation of all, winding across a quarter of the sky. Its one bright star is Alphard, from the Arabic for 'the solitary one'.",
  },
  Crv: {
    interest: 4,
    text: "Four stars in a small, tidy, tilted box make the crow. Apollo sent him for water, he stopped to eat figs, and he lied about it. The thirsty bird now sits beside a cup he cannot reach.",
  },
  Cru: {
    interest: 10, star: "Acrux",
    text: "The smallest constellation is also one of the best known, and flies on the flags of Australia, New Zealand, Brazil, Papua New Guinea and Samoa. Stretch its long axis four and a half times and you reach the south celestial pole.",
  },
  Cen: {
    interest: 8, star: "Rigil Kentaurus",
    text: "The two bright stars beside the Cross are the centaur's forefeet. The brighter is Alpha Centauri, the closest star system to ours. Even so, its light takes more than four years to arrive.",
    telescope: "Alpha Centauri is a superb double star in even a small telescope.",
  },
  Car: {
    interest: 7, star: "Canopus",
    text: "Canopus is the second brightest star in the night sky. It marks the keel of the ship Argo, and spacecraft really do steer by it.",
  },
  Vel: {
    interest: 4,
    text: "The sails of the ship Argo share four stars with a trap for travellers, the False Cross. It is bigger and dimmer than the true Southern Cross, and it points nowhere useful.",
  },
  Pup: {
    interest: 3, star: "Naos",
    text: "This is the stern of the ship Argo, sailing the Milky Way. Its brightest star, Naos, is among the hottest you can see without a telescope, about seven times hotter than the surface of the Sun.",
  },
  Gru: {
    interest: 4, star: "Alnair",
    text: "The crane stretches its long neck in a curved line of stars. Its two brightest make a good colour test: Alnair is blue-white, and its neighbour is distinctly orange.",
  },
  Pav: {
    interest: 3, star: "Peacock",
    text: "The brightest star here is simply called Peacock. It had no traditional name until the 1930s, when Britain's almanac makers needed something airmen could navigate by.",
  },
};

export interface AsterismNote extends FigureNote {
  title: string;
  /** Constellation it stands in for, so the tour does not visit twice. */
  replaces?: string;
}

export const ASTERISMS: Record<string, AsterismNote> = {
  BigDipper: {
    title: "The Big Dipper", interest: 10, replaces: "UMa",
    text: "Seven bright stars make a saucepan, also known as the Plough. The two at the end of the pan point straight to Polaris, the North Star. Look hard at the middle star of the handle: it is a pair, Mizar and Alcor, an eye test for centuries.",
  },
  WinterHexagon: {
    title: "The Winter Hexagon", interest: 8,
    text: "Step back and take in a huge ring of six bright stars: Sirius, Rigel, Aldebaran, Capella, Pollux and Procyon. No other part of the sky holds so many brilliant stars. Go round it slowly and compare their colours.",
  },
  SummerTriangle: {
    title: "The Summer Triangle", interest: 9,
    text: "Three bright stars from three constellations: Vega, Deneb and Altair. From a dark place the Milky Way runs right through the middle, split by a dark lane of dust between us and the stars beyond.",
  },
  PegasusSquare: {
    title: "The Great Square of Pegasus", interest: 7, replaces: "Peg",
    text: "Four stars make a big, almost empty box. Count how many you can see inside it. None means a bright sky, and half a dozen or more means a good dark one.",
  },
  Teapot: {
    title: "The Teapot", interest: 9, replaces: "Sgr",
    text: "The archer Sagittarius looks far more like a teapot, with the Milky Way rising like steam from its spout. That steam is the way to the centre of our galaxy, 26,000 light-years behind the dust.",
  },
};

export interface DeepNote {
  interest: number;
  /**
   * Naked-eye limit the sky must reach to show it by eye, in binoculars and in
   * a small telescope. 99 means not worth trying.
   */
  needs: [number, number, number];
  text: string;
  binoculars?: string;
  telescope?: string;
  fov?: number;
}

export const DEEP_SKY: Record<string, DeepNote> = {
  M31: {
    interest: 10, needs: [5.3, 3.9, 3.6], fov: 24,
    text: "That faint oval smudge is a whole galaxy, a trillion suns or so. Its light set out 2.5 million years ago, before there were any modern humans to see it. For most people it is the farthest thing they will ever see by eye.",
    binoculars: "Binoculars show a long glow with a bright middle. The whole galaxy would span six full Moons if our eyes could catch it all.",
  },
  M45: {
    interest: 10, needs: [3.4, 3, 3], fov: 18,
    text: "The Pleiades, or Seven Sisters, are a tight knot of hot blue stars about 440 light-years away. They are young: when they lit up, dinosaurs were already roaming the Earth. Most people count six. How many can you?",
    binoculars: "This is the best sight in the sky for binoculars. Dozens of stars fill the view.",
  },
  M42: {
    interest: 10, needs: [4.4, 3.5, 3], fov: 18,
    text: "The middle 'star' of Orion's sword is not a star. It is a cloud of glowing gas about 1,300 light-years away, where new suns are being born right now.",
    binoculars: "Binoculars turn the fuzzy star into a small grey-green cloud.",
    telescope: "At its heart are four tiny stars in a tight box, the Trapezium. Their light makes the whole cloud glow.",
  },
  M44: {
    interest: 7, needs: [4.8, 3.6, 3.4], fov: 20,
    text: "A misty patch in the middle of faint Cancer is the Beehive, a swarm of about a thousand stars. Galileo pointed one of the first telescopes at it and counted some forty where others saw a cloud.",
    binoculars: "Binoculars resolve the mist into a swarm at once.",
  },
  "C 14": {
    interest: 8, needs: [5, 3.8, 3.4], fov: 20,
    text: "Between Cassiopeia and Perseus lies a double smudge: two star clusters side by side, about 7,500 light-years away in the next spiral arm out from ours.",
    binoculars: "Use binoculars or the lowest power you have, so both clusters fit in one view.",
  },
  M13: {
    interest: 8, needs: [99, 4.6, 3.8], fov: 20,
    text: "On one side of the Keystone of Hercules hangs a ball of several hundred thousand ancient stars. In 1974 the Arecibo radio telescope sent it a message. It will arrive in about 25,000 years.",
    telescope: "A telescope shows a round glow, with grains of light at the edge when you look slightly to one side.",
  },
  M7: {
    interest: 7, needs: [4.8, 3.6, 3.4], fov: 20,
    text: "A bright patch beside the scorpion's sting is an open cluster that Ptolemy wrote down in about the year 130. It has kept his name.",
    binoculars: "In binoculars it is a loose handful of diamonds against the Milky Way.",
  },
  M8: {
    interest: 7, needs: [5.6, 4.4, 3.8], fov: 20,
    text: "Just off the Teapot's spout floats the Lagoon, a cloud of glowing hydrogen more than 4,000 light-years away with a cluster of newborn stars inside.",
  },
  M11: {
    interest: 5, needs: [99, 4.6, 3.8], fov: 16,
    text: "The Wild Duck Cluster packs nearly 3,000 stars into a small wedge. An observer once thought its brightest members looked like ducks in flight, and the name stuck.",
  },
  M57: {
    interest: 7, needs: [99, 99, 3.9], fov: 12,
    text: "At the far end of Lyra's parallelogram, between its last two stars, is a tiny smoke ring. It is the shell thrown off by a dying star much like the Sun, a preview of our own future five billion years from now.",
  },
  M27: {
    interest: 6, needs: [99, 5.2, 4.2], fov: 14,
    text: "The Dumbbell is the easiest dying star to see: a puff of gas shed by a sun-like star, still spreading into space.",
  },
  M51: {
    interest: 6, needs: [99, 99, 5.6], fov: 14,
    text: "Near the end of the Dipper's handle, two galaxies are colliding. The larger, the Whirlpool, was the first in which anyone saw a spiral, from Ireland in 1845.",
  },
  M81: {
    interest: 6, needs: [99, 5.8, 4.6], fov: 14,
    text: "Two galaxies share one low-power view, about 12 million light-years away. M81 is a calm spiral. M82, beside it, was shaken by a close pass and is making stars at a furious rate.",
  },
  "Mel 111": {
    interest: 4, needs: [5, 3.8, 3.8], fov: 26,
    text: "A sprinkle of faint stars like dew on a web is Berenice's hair, the cluster an Egyptian queen's courtiers said was her missing braid.",
    binoculars: "It is so wide that binoculars suit it better than any telescope.",
  },
  "Cr 399": {
    interest: 5, needs: [99, 4, 3.8], fov: 16,
    text: "Six stars in a row and four in a hook make a perfect upside-down coat hanger. It is pure chance: the stars lie at very different distances.",
  },
  LMC: {
    interest: 9, needs: [4.9, 4.2, 4.2], fov: 32,
    text: "It looks like a torn-off piece of the Milky Way. It is a small galaxy that keeps company with ours, 160,000 light-years away. In 1987 a star here blew up brightly enough to see by eye.",
  },
  SMC: {
    interest: 7, needs: [5.2, 4.4, 4.4], fov: 28,
    text: "The fainter of our two companion galaxies. Pulsing stars in this cloud, studied by Henrietta Leavitt, gave us the yardstick that later proved the universe is full of galaxies.",
  },
  "NGC 5139": {
    interest: 9, needs: [4.8, 3.8, 3.5], fov: 20,
    text: "This hazy 'star' is Omega Centauri, the Milky Way's largest globular cluster. It holds around ten million suns and may be the stripped core of a small galaxy ours swallowed long ago.",
    telescope: "In a telescope it is astonishing, like spilled sugar from edge to edge.",
  },
  "NGC 104": {
    interest: 7, needs: [5, 3.9, 3.5], fov: 20,
    text: "Next to the Small Magellanic Cloud but far in front of it is 47 Tucanae, a ball of about a million stars with a dazzling, crowded core.",
  },
  "NGC 3372": {
    interest: 9, needs: [4.7, 3.8, 3.5], fov: 22,
    text: "The Carina Nebula is larger and brighter than Orion's. Inside is Eta Carinae, an unstable giant that flared in the 1840s to become the second brightest star in the sky, then faded.",
    binoculars: "Binoculars show a glowing cloud cut by dark lanes.",
  },
  "NGC 4755": {
    interest: 7, needs: [99, 3.8, 3.4], fov: 14,
    text: "Beside the Southern Cross sits the Jewel Box, a small cluster of blue stars with a single orange-red one among them.",
  },
  "IC 2602": {
    interest: 6, needs: [4.2, 3.4, 3.4], fov: 20,
    text: "The Southern Pleiades are a scatter of bright blue stars around Theta Carinae, young and about 500 light-years away.",
  },
};

/** One double star too good to leave out. */
export const ALBIREO = {
  ra: 292.68, dec: 27.96, interest: 8,
  text: "The swan's beak is one star to the eye and two in a telescope, one gold and one blue. It may be the finest colour contrast in the sky, and it works from the middle of a city.",
};

export const PLANET_NOTES: Record<string, string> = {
  Mercury:
    "Mercury never strays far from the Sun, so there are only a few good weeks a year for it. Many keen stargazers can count their sightings. It has almost no air: noon is hot enough to melt lead, and midnight is colder than anywhere on Earth.",
  Venus:
    "Nothing in the night sky but the Moon outshines Venus. The glare is sunlight bouncing off a complete blanket of sulphuric acid cloud, over a surface hotter than an oven.",
  Mars:
    "The colour is real: it is rust. Mars is a cold desert half the width of Earth, and it is home to working rovers.",
  Jupiter:
    "Jupiter outweighs all the other planets put together, more than twice over. The Great Red Spot, a storm wider than Earth, has been watched for well over a century.",
  Saturn:
    "The steady, pale gold light is Saturn. Its rings are nearly pure ice, wide enough to stretch most of the way from Earth to the Moon, yet in most places only tens of metres thick.",
  Uranus:
    "Uranus is just at the edge of naked-eye sight, a faint blue-green dot that nobody noticed was a planet until 1781. It rolls around the Sun on its side.",
  Neptune:
    "Neptune is the only planet you can never see without help. It was found in 1846 by arithmetic, from its pull on Uranus, within a degree of where the sums said to look.",
};

/** Lunar features by selenographic longitude, east positive. */
export const MOON_FEATURES: [number, string][] = [
  [59, "Mare Crisium, a dark oval sea that stands alone near the edge"],
  [43, "Atlas and Hercules, a handsome pair of craters in the north"],
  [30, "Posidonius, a broken ring on the shore of the Sea of Serenity"],
  [26, "Theophilus, a deep crater with a mountain in the middle"],
  [12, "the Haemus Mountains, along the Sea of Serenity"],
  [0, "the Apennines, a mountain range up to 5 kilometres high, casting long shadows"],
  [-3, "Ptolemaeus and Alphonsus, two great walled plains near the centre"],
  [-10, "Plato, a smooth dark-floored crater in the north"],
  [-14, "Clavius, a huge southern crater with a curve of smaller ones inside"],
  [-20, "Copernicus, a splendid terraced crater ringed by bright rays"],
  [-38, "the Bay of Rainbows, half a crater opening on to a dark plain"],
  [-40, "Gassendi, on the shore of the Sea of Moisture"],
  [-47, "Aristarchus, the brightest spot on the Moon"],
  [-68, "Grimaldi, a dark oval close to the edge"],
];

export interface Shower {
  name: string;
  /** Solar longitude of the peak, J2000 degrees. */
  peak: number;
  /** Days either side of the peak worth mentioning. */
  before: number;
  after: number;
  /** Radiant at the peak, J2000 degrees. */
  ra: number;
  dec: number;
  /** Rate under a perfect sky with the radiant overhead. */
  zhr: number;
  text: string;
}

// Peak longitudes, radiants and rates follow the IMO working list.
export const SHOWERS: Shower[] = [
  { name: "Quadrantids", peak: 283.15, before: 2, after: 2, ra: 230, dec: 49, zhr: 80, text: "The peak is strong but lasts only a few hours. The shower is named after a constellation that no longer exists." },
  { name: "Lyrids", peak: 32.32, before: 3, after: 3, ra: 271, dec: 34, zhr: 18, text: "People have watched the Lyrids for more than 2,600 years. Each one is a crumb from Comet Thatcher." },
  { name: "Eta Aquariids", peak: 45.5, before: 5, after: 7, ra: 338, dec: -1, zhr: 50, text: "These are pieces of Halley's Comet. They are swift, and they often leave glowing trails." },
  { name: "Southern Delta Aquariids", peak: 128, before: 5, after: 7, ra: 340, dec: -16, zhr: 25, text: "A long, gentle shower of fairly faint meteors that favours southern skies." },
  { name: "Perseids", peak: 140, before: 7, after: 4, ra: 48, dec: 58, zhr: 100, text: "The favourite of the northern summer. Each flash is a grain from Comet Swift-Tuttle hitting the air at 59 kilometres a second." },
  { name: "Draconids", peak: 195.4, before: 1, after: 1, ra: 262, dec: 54, zhr: 5, text: "Usually quiet, with slow meteors that are best in the early evening. Once in a while the Draconids turn into a storm." },
  { name: "Orionids", peak: 208, before: 4, after: 5, ra: 95, dec: 16, zhr: 20, text: "The second shower of the year from Halley's Comet. The meteors are fast and often leave trails." },
  { name: "Leonids", peak: 235.27, before: 2, after: 2, ra: 152, dec: 22, zhr: 12, text: "Modest most years, but in 1833 and 1966 the Leonids fell like snow." },
  { name: "Geminids", peak: 262.2, before: 5, after: 2, ra: 112, dec: 33, zhr: 140, text: "The richest shower of the year, with bright, slow meteors. It comes from an asteroid, Phaethon, rather than a comet." },
  { name: "Ursids", peak: 270.7, before: 2, after: 2, ra: 217, dec: 76, zhr: 10, text: "A small shower that most people miss, since it comes so close to the holidays." },
];
