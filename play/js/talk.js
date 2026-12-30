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
        tr('A bajuszom szerint ma jó napod lesz. A bajuszom ritkán téved. Jó, kétszer tévedett. Háromszor.')],
      B: [tr('Üdvözöllek, tanítványom. A tábla vár, és a királyság is.'),
        tr('Hosszú utat tettünk meg együtt. Már senki sem hív Bobnak... jó, néha a pék.'),
        tr('Egy uralkodó sosem siet. De azért ne várassuk sokáig a gyalogokat.'),
        tr('Ma a türelemről tanulunk. És persze a villákról. A türelmes villákról.')]
    },
    gameStart: {
      A: [tr('Na, lássuk, mire vagy képes! Ne aggódj, hibázni ér. Azért vagyunk itt, hogy tanulj.'),
        tr('Készen állsz? Én igen. Még a koronámat is megigazítottam.'),
        tr('Sok sikert! Nem neked, nekem. Neked úgyis lesz.')],
      B: [tr('Kezdjük. Mutasd meg, mit tanultál a palotában.'),
        tr('A tábla készen áll, az udvar figyel. Semmi nyomás.'),
        tr('Egy parti olyan, mint egy birodalom: gondos tervezéssel épül.')]
    },
    brilliant: {
      A: [tr('Mi?! Ez... ez ZSENIÁLIS! Kiesett a kezemből a bögre!'), tr('Áldozat?! Te aztán nem félsz semmitől! Bravó, bravó!'), tr('Ezt a lépést bekeretezem és kiteszem a trónterembe!')],
      B: [tr('Zseniális. Ezt a lépést a királyi krónikába is bevésetem.'), tr('Lélegzetelállító áldozat. Méltó egy uralkodóhoz.')]
    },
    great: {
      A: [tr('Kiváló! Ez volt az egyetlen igazán jó lépés, és megtaláltad!'), tr('Hű! Ez ott volt az orrom előtt, és mégis te láttad meg!')],
      B: [tr('Kiváló. Egyetlen út vezetett tovább, és te rátaláltál.'), tr('Pontosan a kritikus pillanatban találtad meg. Lenyűgöző.')]
    },
    best: {
      A: [tr('Ez a legjobb lépés! A bajuszom elégedetten ficánkol.'), tr('Pontosan ezt léptem volna. Na jó, talán kicsit később jöttem volna rá.'), tr('Hibátlan! Így kell ezt!'), tr('Telitalálat! Még a teám is felmelegedett tőle.')],
      B: [tr('Pontos és elegáns. Így játszik egy herceg.'), tr('A legjobb lépés. Nincs mit hozzátennem... de majd kitalálok valamit.'), tr('Kifogástalan.')]
    },
    good: {
      A: [tr('Jó lépés! Szilárd, mint a nagymamám pogácsája.'), tr('Rendben, ez működik. Haladunk!'), tr('Jó! Nem a legfényesebb, de becsületes munka.')],
      B: [tr('Jó lépés. Szilárd, bár akadt volna pontosabb is.'), tr('Elfogadható. Egy király ennél is többre képes, de jó irány.')]
    },
    inaccuracy: {
      A: [tr('Hmm. Nem tragédia. De a bajuszom azért megrezzent.'), tr('Volt ennél jobb is, de még ne temessük a partit.'), tr('Ez kicsit pontatlan volt. Mint amikor a tea mellé öntöm a cukrot.')],
      B: [tr('Pontatlan. Gondold át: mit akart volna az ellenfél?'), tr('Egy kis pontatlanság. Egy uralkodó a részletekre is figyel.')]
    },
    mistake: {
      A: [tr('Hoppá! Ez hiba volt. Megnézzük, mi lett volna jobb?'), tr('Ajaj. Ezt még megbánhatjuk. Mondjuk inkább: tanulunk belőle!'), tr('Ez fájt egy kicsit. A koronám is megbillent.')],
      B: [tr('Ez hiba volt, tanítványom. Mit enged meg ez az ellenfélnek?'), tr('Hiba. Ne csüggedj: a nagy királyok is hibáztak – csak tanultak belőle.')]
    },
    blunder: {
      A: [tr('Ó, jaj... ezt még a bástya is látta. Pedig neki nincs is szeme!'), tr('Na ne! Ezt gyorsan felejtsük el. Én már el is felejtettem. Milyen lépést?'), tr('Leesett a koronám. Ez súlyos hiba volt!')],
      B: [tr('Súlyos hiba. Még a palotaőrség is felszisszent.'), tr('Ez fájt. Nézzük meg együtt, hol csúszott el a terv.')]
    },
    botCapture: {
      A: [tr('Ezt elviszem, ha nem bánod. Úgyis olyan magányosnak tűnt.'), tr('Hamm! Finom volt.'), tr('Köszi! Pont egy ilyen hiányzott a gyűjteményemből.')],
      B: [tr('Köszönöm a figurát. Méltó helyre kerül a kincstárban.'), tr('Egy figurával kevesebb. Vigyázz a többire!')]
    },
    playerCapture: {
      A: [tr('Hé! Az az én kedvenc figurám volt!'), tr('Szép ütés! A bajuszom tiltakozik, de én elismerem.'), tr('Ajjaj, ezt jól elkaptad!')],
      B: [tr('Jól ütöttél. Fájdalmas, de tanulságos.'), tr('Elegáns ütés. A királyság gyászol.')]
    },
    playerCheck: {
      A: [tr('Sakk?! Ilyet nem szabad egy királlyal csinálni!'), tr('Hoppá, sakk! Megyek is, megyek...')],
      B: [tr('Sakk. Tiszteletlenség, de ügyes.'), tr('Sakk. Egy király nem fut el – csak stratégiailag visszavonul.')]
    },
    botCheck: {
      A: [tr('Sakk! Bocsi, nem bírtam ki.'), tr('Sakk! Vigyázz a királyodra!')],
      B: [tr('Sakk. Tudom, milyen fontos egy király – vigyázz rá.'), tr('Sakk. Hogyan véded meg az uralkodódat?')]
    },
    thinking: {
      A: [tr('Hmm, hadd gondolkozzam...'), tr('Pillanat, megvakarom a bajuszom.'), tr('Na, mit is lépjek...'), tr('Kortyolok egyet a teámból...')],
      B: [tr('Elmélkedem.'), tr('Egy pillanat. A király nem siet.'), tr('Hmm. Érdekes.')]
    },
    win: {
      A: [tr('Megvertél! Ez fantasztikus! Mármint borzasztó. De fantasztikus!'), tr('Gratulálok! Tudtam, hogy van benned valami. Talán a sok tea.')],
      B: [tr('Győzelem. Egy király is meghajol ilyen játék előtt.'), tr('Megérdemelt diadal. A királyság büszke rád.')]
    },
    loss: {
      A: [tr('Ezt most én nyertem, de ne búsulj: minden vereség egy ingyen lecke.'), tr('Nyertem! De csak mert több teát ittam. Legközelebb te jössz!')],
      B: [tr('Ezúttal enyém a parti. De minden vereségben ott a következő győzelem magja.'), tr('A király nyert. Elemezzük, és legközelebb erősebb leszel.')]
    },
    draw: {
      A: [tr('Döntetlen! Mindketten nyertünk... meg mindketten nem.'), tr('Döntetlen. Igazságos, mint két szelet torta.')],
      B: [tr('Döntetlen. Méltó küzdelem volt.'), tr('Egyik birodalom sem győzött. Ez is tanulság.')]
    },
    puzzleStart: {
      A: [tr('Lássuk ezt a feladványt! Nézd meg a sakkokat, ütéseket és fenyegetéseket.'), tr('Van itt valami érdekes... megtalálod?')],
      B: [tr('Vizsgáld meg az állást. Mi az ellenfél gyengesége?'), tr('Egy jó kombináció rejlik itt. Keresd meg.')]
    },
    puzzleSolved: {
      A: [tr('Megvan! Ezért vagy az én tanítványom!'), tr('Szuper! Még a bajuszom is tapsol.'), tr('Pontosan! Ezt nevezem!')],
      B: [tr('Kiváló megoldás. Így gondolkodik egy stratéga.'), tr('Megoldva. Látom, a tanítás meghozza gyümölcsét.')]
    },
    puzzleWrong: {
      A: [tr('Nem egészen. Próbáld újra – nézd meg a sakkokat és az ütéseket!'), tr('Hmm, nem ez az. De közel jársz! Talán.')],
      B: [tr('Nem ez a folytatás. Kérdezd meg magadtól: mit akar az ellenfél?'), tr('Ez nem működik. Keress erőltetőbb lépést.')]
    },
    lessonDone: {
      A: [tr('Lecke teljesítve! Büszke vagyok rád. Kérsz egy teát?'), tr('Ez az! Egy lépéssel közelebb vagy a mesterséghez.')],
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
      A: [tr('Szintet léptél! Ünnepeljünk egy extra bögre teával!')],
      B: [tr('Szintet léptél. A királyság egyre erősebb.')]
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