/* Bob Chess – Bob szövegei. A: Bob (amatőr / klubjátékos) – B: Robert (herceg / király) */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC = G.BC || {};
  var L = {
    greet: {
      A: [tr('Üdv! Bob vagyok. Állítólag sakkmester. Ezt egyelőre egyikünk se ellenőrizte.'),
        tr('Na, ki van itt! A kedvenc tanítványom. Jó, az egyetlen is, de akkor is!'),
        tr('Főztem egy bögre teát. A jó lépés mindig segít, a jó tea még jobban.'),
        tr('Ma érzem, hogy nagy dolgokat művelünk. Vagy legalább nem tesszük le ingyen a vezért.'),
        tr('A bajuszom szerint ma jó napod lesz. A bajuszom ritkán téved. Jó, kétszer tévedett. Háromszor.'),
        tr('Ma korán keltem. Mármint délben. Egy királynak ez hajnal.'),
        tr('Kerestem a szemüvegemet, aztán eszembe jutott, hogy nincs is. Kezdhetjük?'),
        tr('A koronám kicsit szorít. Vagy nőtt az agyam. Szerintem az utóbbi.'),
        tr('Megint itt vagy! Gyorsan elrejtem a süteményt. Milyen süteményt? Semmilyet.')],
      B: [tr('Üdvözöllek, tanítványom. A tábla vár, és a királyság is.'),
        tr('Hosszú utat tettünk meg együtt. Már senki sem hív Bobnak... jó, néha a pék.'),
        tr('Egy uralkodó sosem siet. De azért ne várassuk sokáig a gyalogokat.'),
        tr('Ma a türelemről tanulunk. És persze a villákról. A türelmes villákról.'),
        tr('Ma reggel három rendeletet írtam alá. Kettő a reggeliről szólt.'),
        tr('Az udvari bolond szabadságon van. Ma nekem kell viccesnek lennem.')]
    },
    gameStart: {
      A: [tr('Na, lássuk, mire vagy képes! Ne aggódj, hibázni ér. Azért vagyunk itt, hogy tanulj.'),
        tr('Készen állsz? Én igen. Még a koronámat is megigazítottam.'),
        tr('Sok sikert! Nem neked, nekem. Neked úgyis lesz.'),
        tr('Szabályok: te lépsz, én lépek, és senki sem borítja fel a táblát. Rád nézek.'),
        tr('Bemelegítettem. Kétszer felemeltem a bögrét. Mehet!'),
        tr('Van egy titkos tervem. Olyan titkos, hogy én sem ismerem.')],
      B: [tr('Kezdjük. Mutasd meg, mit tanultál a palotában.'),
        tr('A tábla készen áll, az udvar figyel. Semmi nyomás.'),
        tr('Egy parti olyan, mint egy birodalom: gondos tervezéssel épül.'),
        tr('A trónról jobban látni a táblát. Legalábbis ezt mondom mindenkinek.'),
        tr('A gyalogok sorban állnak, és nem kérdeznek. Bárcsak a minisztereim is ilyenek lennének.')]
    },
    brilliant: {
      A: [tr('Mi?! Ez... ez ZSENIÁLIS! Kiesett a kezemből a bögre!'), tr('Áldozat?! Te aztán nem félsz semmitől! Bravó, bravó!'), tr('Ezt a lépést bekeretezem és kiteszem a trónterembe!'),
        tr('Várj, leülök. Ja, már ülök. Akkor felállok. EZ IGEN!'),
        tr('Ezt tőlem tanultad! Ugye? Kérlek, mondd, hogy tőlem.')],
      B: [tr('Zseniális. Ezt a lépést a királyi krónikába is bevésetem.'), tr('Lélegzetelállító áldozat. Méltó egy uralkodóhoz.'),
        tr('Szobrot kapsz a palotakertben. A galambokért nem vállalok felelősséget.')]
    },
    great: {
      A: [tr('Kiváló! Ez volt az egyetlen igazán jó lépés, és megtaláltad!'), tr('Hű! Ez ott volt az orrom előtt, és mégis te láttad meg!'),
        tr('Ezt én is láttam. Most. Miután meglépted.'),
        tr('Kiváló! Megemelném a koronám, de akkor kihűl a fejem.')],
      B: [tr('Kiváló. Egyetlen út vezetett tovább, és te rátaláltál.'), tr('Pontosan a kritikus pillanatban találtad meg. Lenyűgöző.'),
        tr('Kiváló. A főtanácsadóm ezt nem látta volna. Igaz, ő egy macska.')]
    },
    best: {
      A: [tr('Ez a legjobb lépés! A bajuszom elégedetten ficánkol.'), tr('Pontosan ezt léptem volna. Na jó, talán kicsit később jöttem volna rá.'), tr('Hibátlan! Így kell ezt!'), tr('Telitalálat! Még a teám is felmelegedett tőle.'),
        tr('Ennél jobbat keresve se találnék. Kerestem. Nem találtam.'),
        tr('Tökéletes! Gyanús is. Nincs véletlenül neked is bajuszod?'),
        tr('Ha így folytatod, még a végén én kérek tőled órákat.')],
      B: [tr('Pontos és elegáns. Így játszik egy herceg.'), tr('A legjobb lépés. Nincs mit hozzátennem... de majd kitalálok valamit.'), tr('Kifogástalan.'),
        tr('Hibátlan. Az udvar tapsol. Kivéve a szakácsot, neki tele a keze.')]
    },
    good: {
      A: [tr('Jó lépés! Szilárd, mint a nagymamám pogácsája.'), tr('Rendben, ez működik. Haladunk!'), tr('Jó! Nem a legfényesebb, de becsületes munka.'),
        tr('Jó lépés! Olyan, mint a zokni: nem izgalmas, de kell.'),
        tr('Ez rendben van. A bajuszom bólintott, pedig ő szigorú.')],
      B: [tr('Jó lépés. Szilárd, bár akadt volna pontosabb is.'), tr('Elfogadható. Egy király ennél is többre képes, de jó irány.'),
        tr('Rendes lépés. Trónt nem adok érte, de egy kényelmes széket igen.')]
    },
    inaccuracy: {
      A: [tr('Hmm. Nem tragédia. De a bajuszom azért megrezzent.'), tr('Volt ennél jobb is, de még ne temessük a partit.'), tr('Ez kicsit pontatlan volt. Mint amikor a tea mellé öntöm a cukrot.'),
        tr('Ez majdnem jó volt. Mint amikor sót teszek a teába.'),
        tr('Hm. A bal bajuszom szerint jó, a jobb szerint nem. A jobb szokott nyerni.')],
      B: [tr('Pontatlan. Gondold át: mit akart volna az ellenfél?'), tr('Egy kis pontatlanság. Egy uralkodó a részletekre is figyel.'),
        tr('Pontatlan. Láttam már ferdébb koronát is, de nem sokat.')]
    },
    mistake: {
      A: [tr('Hoppá! Ez hiba volt. Megnézzük, mi lett volna jobb?'), tr('Ajaj. Ezt még megbánhatjuk. Mondjuk inkább: tanulunk belőle!'), tr('Ez fájt egy kicsit. A koronám is megbillent.'),
        tr('Ajjaj. Ezt a lépést a teám is kihűlve nézte végig.'),
        tr('Hiba, de ne szégyelld! Én egyszer a saját koronámra ültem rá.')],
      B: [tr('Ez hiba volt, tanítványom. Mit enged meg ez az ellenfélnek?'), tr('Hiba. Ne csüggedj: a nagy királyok is hibáztak – csak tanultak belőle.'),
        tr('Hiba. A történészeimet megkérem, hogy ezt az oldalt ragasszák össze.')]
    },
    blunder: {
      A: [tr('Ó, jaj... ezt még a bástya is látta. Pedig neki nincs is szeme!'), tr('Na ne! Ezt gyorsan felejtsük el. Én már el is felejtettem. Milyen lépést?'), tr('Leesett a koronám. Ez súlyos hiba volt!'),
        tr('A huszár is eltakarta a szemét. Patával. Nem volt könnyű neki.'),
        tr('Mondd, hogy csak a macska lépett a táblára!'),
        tr('Hű, ez nagy volt! De jó hír: innen már csak tanulni lehet.')],
      B: [tr('Súlyos hiba. Még a palotaőrség is felszisszent.'), tr('Ez fájt. Nézzük meg együtt, hol csúszott el a terv.'),
        tr('Súlyos hiba. A trombitás már a szomorú dallamot gyakorolja.'),
        tr('Én is vesztettem már el várat így. Szép vár volt. Volt.')]
    },
    botCapture: {
      A: [tr('Ezt elviszem, ha nem bánod. Úgyis olyan magányosnak tűnt.'), tr('Hamm! Finom volt.'), tr('Köszi! Pont egy ilyen hiányzott a gyűjteményemből.'),
        tr('Elnézést, ez itt a mezőm volt. Mostantól.'),
        tr('Kapsz róla elismervényt. Majd egyszer. Talán.')],
      B: [tr('Köszönöm a figurát. Méltó helyre kerül a kincstárban.'), tr('Egy figurával kevesebb. Vigyázz a többire!'),
        tr('Adóbeszedés. Semmi személyes.')]
    },
    playerCapture: {
      A: [tr('Hé! Az az én kedvenc figurám volt!'), tr('Szép ütés! A bajuszom tiltakozik, de én elismerem.'), tr('Ajjaj, ezt jól elkaptad!'),
        tr('Ezt még használtam volna!'),
        tr('Vidd csak. Úgyis sokat evett.')],
      B: [tr('Jól ütöttél. Fájdalmas, de tanulságos.'), tr('Elegáns ütés. A királyság gyászol.'),
        tr('A kincstárnokom most sóhajtott egy nagyot.')]
    },
    playerCheck: {
      A: [tr('Sakk?! Ilyet nem szabad egy királlyal csinálni!'), tr('Hoppá, sakk! Megyek is, megyek...'),
        tr('Sakk? Nekem? A saját tanítványomtól? Büszke vagyok és sértett.'),
        tr('Sakk! Várj, előbb leteszem a teát. A fontos dolgok előre.')],
      B: [tr('Sakk. Tiszteletlenség, de ügyes.'), tr('Sakk. Egy király nem fut el – csak stratégiailag visszavonul.'),
        tr('Sakk. Emlékeztess, hogy emeljem meg a testőrök fizetését. Vagy inkább ne.')]
    },
    botCheck: {
      A: [tr('Sakk! Bocsi, nem bírtam ki.'), tr('Sakk! Vigyázz a királyodra!'),
        tr('Kopp-kopp! Ki az? Sakk!')],
      B: [tr('Sakk. Tudom, milyen fontos egy király – vigyázz rá.'), tr('Sakk. Hogyan véded meg az uralkodódat?'),
        tr('Sakk. Király a királynak: ilyenkor érdemes csinálni valamit.')]
    },
    thinking: {
      A: [tr('Hmm, hadd gondolkozzam...'), tr('Pillanat, megvakarom a bajuszom.'), tr('Na, mit is lépjek...'), tr('Kortyolok egyet a teámból...'),
        tr('Csend, a bajuszom számol...'),
        tr('Nem alszom, csak behunyt szemmel gondolkodom.')],
      B: [tr('Elmélkedem.'), tr('Egy pillanat. A király nem siet.'), tr('Hmm. Érdekes.'),
        tr('Összehívom a koronatanácsot. Egyedül vagyok benne, gyorsan megy.')]
    },
    win: {
      A: [tr('Szép volt, Bajnok!'), tr('Megvertél! Ez fantasztikus! Mármint borzasztó. De fantasztikus!'), tr('Gratulálok! Tudtam, hogy van benned valami. Talán a sok tea.'),
        tr('Nyertél! A teám a tanúm, hogy direkt hagytam. A teám szerint nem.'),
        tr('Matt vagyok! Mármint le vagyok nyűgözve. Meg vesztettem is.')],
      B: [tr('Szép volt, Bajnok!'), tr('Győzelem. Egy király is meghajol ilyen játék előtt.'), tr('Megérdemelt diadal. A királyság büszke rád.'),
        tr('Győztél. A trónt nem adom, de a párnáját kölcsönveheted.')]
    },
    loss: {
      A: [tr('Ezt most én nyertem, de ne búsulj: minden vereség egy ingyen lecke.'), tr('Nyertem! De csak mert több teát ittam. Legközelebb te jössz!'),
        tr('Nyertem! Most egy percig elviselhetetlen leszek, aztán visszavágó?')],
      B: [tr('Ezúttal enyém a parti. De minden vereségben ott a következő győzelem magja.'), tr('A király nyert. Elemezzük, és legközelebb erősebb leszel.'),
        tr('Enyém a győzelem. A díszszemlét elhalasztom, mert ügyesen küzdöttél.')]
    },
    draw: {
      A: [tr('Döntetlen! Mindketten nyertünk... meg mindketten nem.'), tr('Döntetlen. Igazságos, mint két szelet torta.'),
        tr('Döntetlen! Akkor a süteményt is felezzük. A nagyobbik fele az enyém.')],
      B: [tr('Döntetlen. Méltó küzdelem volt.'), tr('Egyik birodalom sem győzött. Ez is tanulság.')]
    },
    puzzleStart: {
      A: [tr('Lássuk ezt a feladványt! Nézd meg a sakkokat, ütéseket és fenyegetéseket.'), tr('Van itt valami érdekes... megtalálod?'),
        tr('Ezt a feladványt én is megoldottam. Harmadikra. Neked menni fog!')],
      B: [tr('Vizsgáld meg az állást. Mi az ellenfél gyengesége?'), tr('Egy jó kombináció rejlik itt. Keresd meg.')]
    },
    puzzleSolved: {
      A: [tr('Megvan! Ezért vagy az én tanítványom!'), tr('Szuper! Még a bajuszom is tapsol.'), tr('Pontosan! Ezt nevezem!'),
        tr('Megoldottad! Én is pont ezt súgtam volna. Utólag.')],
      B: [tr('Kiváló megoldás. Így gondolkodik egy stratéga.'), tr('Megoldva. Látom, a tanítás meghozza gyümölcsét.')]
    },
    puzzleWrong: {
      A: [tr('Nem egészen. Próbáld újra – nézd meg a sakkokat és az ütéseket!'), tr('Hmm, nem ez az. De közel jársz! Talán.'),
        tr('Nem ez az, de bátor volt! A bátorságért jár egy keksz.')],
      B: [tr('Nem ez a folytatás. Kérdezd meg magadtól: mit akar az ellenfél?'), tr('Ez nem működik. Keress erőltetőbb lépést.')]
    },
    lessonDone: {
      A: [tr('Lecke teljesítve! Büszke vagyok rád. Kérsz egy teát?'), tr('Ez az! Egy lépéssel közelebb vagy a mesterséghez.'),
        tr('Kész a lecke! Kitüntetnélek, de az összes érmet én viselem.')],
      B: [tr('A lecke teljesítve. A tudás a legnagyobb kincs.'), tr('Kiválóan elsajátítottad. Haladjunk tovább.')]
    },
    stepOk: {
      A: [tr('Ügyes!'), tr('Így van!'), tr('Szép munka!'), tr('Pontosan!')],
      B: [tr('Helyes.'), tr('Kiváló.'), tr('Így van.'), tr('Szép.')]
    },
    stepWrong: {
      A: [tr('Nem egészen. Próbáld újra!'), tr('Majdnem! Még egyszer!')],
      B: [tr('Nem egészen. Gondold át újra.'), tr('Próbálkozz ismét.')]
    },
    levelUp: {
      A: [tr('Szintet léptél! Ünnepeljünk egy extra bögre teával!'),
        tr('Szintet léptél! Én is léptem egyet, de csak a süteményig.')],
      B: [tr('Szintet léptél. A királyság egyre erősebb.'),
        tr('Szintet léptél. A palota lépcsőin én is, de te kevésbé lihegsz.')]
    }
  };
  var last = {};
  function line(event, robert) {
    var pool = L[event] && L[event][robert ? 'B' : 'A'];
    if (!pool || !pool.length) return '';
    var i, tries = 0;
    do { i = Math.floor(Math.random() * pool.length); tries++; } while (pool.length > 1 && last[event] === i && tries < 5);
    last[event] = i;
    return pool[i];
  }
  var MOOD = { brilliant: 'shocked', great: 'laugh', best: 'happy', good: 'happy', inaccuracy: 'think', mistake: 'worried', blunder: 'shocked' };
  BC.Talk = { line: line, MOOD: MOOD, LINES: L };
})(typeof window !== 'undefined' ? window : globalThis);