/* Bob Chess – interaktív leckék az alapoktól
   Lépéstípusok: info | squares (mezők megkeresése) | stars (csillaggyűjtés) | move (egy lépés feladat) | quiz | play (játék Bob ellen egy célért) */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC = G.BC || {};
  var EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  BC.LESSON_GROUPS = [tr('Alapok'), tr('Szabályok'), tr('Stratégia és taktika'), tr('Végjáték')];

  BC.LESSONS = [
    {
      id: 'cel', group: tr('Alapok'), title: tr('Mi a sakk?'), icon: '👋', desc: tr('Sosem játszottál még? Itt kezdd!'),
      steps: [
        { type: 'info', fen: START, text: tr('A sakkot ketten játsszák. Az egyik játékosé a világos sereg, a másiké a sötét. Felváltva léptek: egyszer te, egyszer az ellenfél, mindig egy figurával.') },
        { type: 'info', fen: START, highlight: ['e1', 'e8'], text: tr('Mindkét seregnek van egy királya, itt megjelöltem őket. A cél: támadd meg az ellenfél királyát úgy, hogy ne tudjon megmenekülni. Ezt hívják mattnak, és aki ezt eléri, nyert.') },
        { type: 'stars', fen: '8/8/8/8/8/8/4R3/8 w - - 0 1', stars: ['e6'], text: tr('Próbáld ki, hogyan kell lépni! Ez a toronyforma figura a bástya. Koppints rá, aztán koppints a csillagra.') },
        { type: 'move', fen: 'k7/8/8/4p3/8/8/4R3/K7 w - - 0 1', goal: 'capture', accept: ['e2e5'], text: tr('Ha olyan mezőre lépsz, ahol az ellenfél figurája áll, azt LEÜTÖD: lekerül a tábláról, és te állsz a helyére. Üsd le a bástyával a sötét gyalogot!'), success: tr('Leütötted! Minél kevesebb figurája marad az ellenfélnek, annál könnyebb nyerni.') },
        { type: 'move', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', goal: 'mate', text: tr('És most nyerd meg az első partidat! Vidd a bástyát egyenesen fölfelé, egészen a tábla tetejéig.'), success: tr('Matt, nyertél! A bástyád támadja a királyt, és ő nem tud elmenni: előtte a saját gyalogjai állnak, a legfelső sort pedig végig a bástyád őrzi.'), fail: tr('Majdnem! Egészen a legfelső sorig vidd a bástyát.') }
      ]
    },
    {
      id: 'tabla', group: tr('Alapok'), title: tr('A sakktábla'), icon: '▦', desc: tr('Mezők, sorok, oszlopok – a csatatér.'),
      steps: [
        { type: 'info', fen: EMPTY, text: tr('Üdv az első leckén! A sakktábla 64 mezőből áll: 8 sorból és 8 oszlopból. A mezők felváltva világosak és sötétek.') },
        { type: 'info', fen: EMPTY, highlight: ['h1'], text: tr('Aranyszabály: a jobb alsó sarokban mindig VILÁGOS mező van. Ha rosszul teszed le a táblát, még a bajuszom is összegabalyodik.') },
        { type: 'info', fen: EMPTY, highlight: ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'a4', 'b4', 'c4', 'd4', 'f4', 'g4', 'h4'], text: tr('Az oszlopokat betűk jelölik (a–h), a sorokat számok (1–8). Minden mezőnek van neve: ahol az „e” oszlop és a 4. sor találkozik, az az e4.') },
        { type: 'squares', fen: EMPTY, targets: ['e4', 'a1', 'h8', 'd5', 'c7'], text: tr('Most te jössz! Kattints a kért mezőre.') },
        { type: 'info', fen: START, text: tr('Ez a kezdőállás. Világos (a fehér figurák) az 1–2. sorról indul, sötét a 7–8. sorról. A játékot mindig világos kezdi.') },
        { type: 'info', fen: START, highlight: ['d1', 'd8'], text: tr('Kis trükk: a vezér a saját színén kezd. A világos vezér a világos d1-en, a sötét vezér a sötét d8-on.') }
      ]
    },
    {
      id: 'bastya', group: tr('Alapok'), title: tr('A bástya'), icon: '♜', desc: tr('Egyenesen előre – ahogy egy rendes bástyához illik.'),
      steps: [
        { type: 'info', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', arrows: [['d4', 'd8'], ['d4', 'd1'], ['d4', 'a4'], ['d4', 'h4']], text: tr('A bástya egyenes vonalban lép: előre, hátra vagy oldalra, akárhány mezőt. Minden figura ér valamennyi pontot: a gyalog 1-et, a bástya 5-öt. Minél több a pont, annál jobban vigyázz rá!') },
        { type: 'stars', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', stars: ['a6', 'f6', 'f2'], text: tr('Gyűjtsd össze a csillagokat a bástyával! Annyiszor léphetsz, ahányszor csak akarsz.') },
        { type: 'stars', fen: '8/8/8/8/P7/8/8/R7 w - - 0 1', only: 'R', stars: ['a8'], text: tr('A bástya nem ugorhat át más figurán. A saját gyalogod útban van – kerüld meg!') }
      ]
    },
    {
      id: 'futo', group: tr('Alapok'), title: tr('A futó'), icon: '♝', desc: tr('Átlósan suhan, mint egy püspök a folyosón.'),
      steps: [
        { type: 'info', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', arrows: [['d4', 'h8'], ['d4', 'a1'], ['d4', 'a7'], ['d4', 'g1']], text: tr('A futó átlósan lép, akárhány mezőt. Értéke körülbelül 3 gyalog.') },
        { type: 'stars', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', stars: ['e3', 'h6', 'f8', 'a3'], text: tr('Gyűjtsd össze a csillagokat a futóval!') },
        { type: 'info', fen: '8/8/8/8/8/8/8/2B2B2 w - - 0 1', highlight: ['c1', 'f1'], text: tr('Figyeld meg: a futó mindig ugyanolyan színű mezőn marad. Ezért van mindkét félnek egy „világos” és egy „sötét” futója.') }
      ]
    },
    {
      id: 'vezer', group: tr('Alapok'), title: tr('A vezér'), icon: '♛', desc: tr('A legerősebb figura. Kicsit olyan, mint a feleségem.'),
      steps: [
        { type: 'info', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', arrows: [['d4', 'd8'], ['d4', 'h4'], ['d4', 'h8'], ['d4', 'a1'], ['d4', 'a4'], ['d4', 'd1'], ['d4', 'a7'], ['d4', 'g1']], text: tr('A vezér bástya és futó egyben: egyenesen ÉS átlósan is lép, akárhány mezőt. Értéke 9 gyalog!') },
        { type: 'stars', fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', stars: ['d7', 'a4', 'g7', 'h2'], text: tr('Gyűjtsd össze a csillagokat a vezérrel – minél kevesebb lépésből, annál büszkébb leszek!') }
      ]
    },
    {
      id: 'kiraly', group: tr('Alapok'), title: tr('A király'), icon: '♚', desc: tr('Lassú, de nélküle nincs játék. Higgy nekem, tudom.'),
      steps: [
        { type: 'info', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', arrows: [['d4', 'd5'], ['d4', 'e5'], ['d4', 'e4'], ['d4', 'e3'], ['d4', 'd3'], ['d4', 'c3'], ['d4', 'c4'], ['d4', 'c5']], text: tr('A király bármelyik irányba léphet, de csak egy mezőt. Ő a legfontosabb figura: ha megtámadják, és nem tud megmenekülni, elvesztetted a partit.') },
        { type: 'stars', fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', stars: ['e3', 'g3', 'f5'], text: tr('Sétáltasd meg a királyt, és gyűjtsd össze a csillagokat!') },
        { type: 'move', fen: '4k3/8/8/8/8/8/r7/4K3 w - - 0 1', goal: 'any', text: tr('A király sosem léphet olyan mezőre, amit az ellenfél támad. A fekete bástya a 2. sort őrzi – lépj biztonságos mezőre!'), success: tr('Pontosan! A király csak biztonságos mezőre léphet.') }
      ]
    },
    {
      id: 'huszar', group: tr('Alapok'), title: tr('A huszár'), icon: '♞', desc: tr('L alakban ugrik. Senki sem tudja, miért. Ő sem.'),
      steps: [
        { type: 'info', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', arrows: [['d4', 'e6'], ['d4', 'f5'], ['d4', 'f3'], ['d4', 'e2'], ['d4', 'c2'], ['d4', 'b3'], ['d4', 'b5'], ['d4', 'c6']], text: tr('A huszár „L” alakban lép: kettőt egy irányba, aztán egyet oldalra. Értéke kb. 3 gyalog.') },
        { type: 'stars', fen: '8/8/8/8/8/8/8/1N6 w - - 0 1', stars: ['c3', 'd5', 'f6', 'h7'], text: tr('Ugrálj végig a csillagokon a huszárral!') },
        { type: 'move', fen: START, goal: 'any', accept: ['g1f3', 'g1h3', 'b1c3', 'b1a3'], text: tr('A huszár az egyetlen figura, amely át tud ugrani másokon. Ugorj ki a gyalogsor mögül!'), success: tr('Hopp! Mint egy kecske a kerítésen.'), fail: tr('Most a huszárral ugorj ki!') }
      ]
    },
    {
      id: 'gyalog', group: tr('Alapok'), title: tr('A gyalog'), icon: '♟', desc: tr('Kicsi, de egyszer még vezér lehet belőle.'),
      steps: [
        { type: 'info', fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', arrows: [['e2', 'e4']], text: tr('A gyalog csak előre lép, egy mezőt. Az első lépésénél választhat: egyet vagy kettőt is léphet.') },
        { type: 'stars', fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', stars: ['e4', 'e6', 'e8'], text: tr('Vidd el a gyalogot egészen a tábla végéig! Ha beér, átváltozik – választhatsz, mivé.') },
        { type: 'move', fen: '4k3/8/8/3np3/4P3/8/8/4K3 w - - 0 1', goal: 'capture', accept: ['e4d5'], text: tr('A gyalog furcsa: egyenesen lép, de ÁTLÓSAN üt. Előtte el van torlaszolva az út – üsd le a huszárt!'), success: tr('Szép ütés! Egy gyalog vitt el egy huszárt. Ez a sakk szépsége.') }
      ]
    },
    {
      id: 'utes', group: tr('Szabályok'), title: tr('Ütés és a figurák értéke'), icon: '⚖️', desc: tr('Mit érdemes leütni, és mit nem?'),
      steps: [
        { type: 'info', fen: '8/8/8/8/8/8/8/8 w - - 0 1', text: tr('A figurák értéke gyalogban mérve: gyalog = 1, huszár = 3, futó = 3, bástya = 5, vezér = 9. A király felbecsülhetetlen!') },
        { type: 'quiz', text: tr('Melyik ér többet?'), options: [{ t: tr('Egy bástya (5)'), ok: true }, { t: tr('Egy huszár és egy gyalog (3 + 1)'), ok: false }], explain: tr('A bástya 5-öt ér, a huszár és a gyalog együtt 4-et. Apró különbség, de számít!') },
        { type: 'move', fen: '4k3/4n3/8/8/q3R3/8/8/4K3 w - - 0 1', goal: 'capture', accept: ['e4a4'], text: tr('Két figurát is leüthetsz a bástyával. Melyiket érdemes?'), success: tr('Így van! A vezér 9-et ér, a huszár csak 3-at.'), fail: tr('Ütöttél, de volt értékesebb célpont is! Próbáld újra.') },
        { type: 'move', fen: '4k3/2p5/3n4/8/6b1/8/8/3Q2K1 w - - 0 1', goal: 'capture', accept: ['d1g4'], text: tr('Vigyázz: nem minden ütés jó! Ha egy figurát egy másik véd, akkor visszaütnek, és te is veszítesz. A vezéreddel most két figurát is leüthetsz. Melyiket nem védi senki?'), success: tr('Okos! A futó védtelen volt, a huszárt viszont a c7-es gyalog védte.'), fail: tr('Hoppá, ezt a huszárt a c7-es gyalog védi! Kapnál 3 pontot, de a gyalog leütné a 9 pontos vezéredet.') }
      ]
    },
    {
      id: 'sakk', group: tr('Szabályok'), title: tr('Sakk!'), icon: '⚠️', desc: tr('Amikor a királyt támadják.'),
      steps: [
        { type: 'info', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', text: tr('Ha egy figura a királyt támadja, azt SAKKNAK hívjuk. Olyan, mint egy figyelmeztetés: „mindjárt elkaplak!” Ilyenkor rögtön meg kell menteni a királyt, mást nem léphetsz.') },
        { type: 'move', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', goal: 'check', text: tr('Adj sakkot a sötét királynak a bástyáddal!'), success: tr('Sakk! A sötét király most kénytelen menekülni.'), fail: tr('Ez nem sakk. Olyan mezőre lépj, ahonnan a bástya támadja a királyt!') },
        { type: 'info', fen: '4r1k1/8/8/8/8/8/3B4/4K3 w - - 0 1', arrows: [['e8', 'e1']], text: tr('Sakkból háromféleképpen lehet kijutni: 1) ellépsz a királlyal, 2) közé lépsz egy figurával, 3) leütöd a támadót.') },
        { type: 'move', fen: '4r1k1/8/8/8/8/8/3B4/4K3 w - - 0 1', goal: 'any', text: tr('Sakkban vagy! Hárítsd el bármelyik módon.'), success: tr('Megmenekültél! A király újra biztonságban.') },
        { type: 'move', fen: '4k3/8/8/8/8/8/4q3/3K4 w - - 0 1', goal: 'capture', accept: ['d1e2'], text: tr('A sötét vezér sakkot ad, de nincs védve. Mi a legjobb megoldás?'), success: tr('Bátor király! Leütötte a támadót.'), fail: tr('Kijutottál, de lett volna jobb is: a támadó védtelen!') }
      ]
    },
    {
      id: 'matt', group: tr('Szabályok'), title: tr('Matt!'), icon: '🏆', desc: tr('A játék célja.'),
      steps: [
        { type: 'info', fen: 'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', highlight: ['g8'], text: tr('MATT: a király sakkban van, és nincs olyan lépés, amivel kijuthatna. Aki mattot ad, megnyeri a játszmát!') },
        { type: 'move', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', goal: 'mate', text: tr('Adj mattot egy lépésben! Tipp: a sötét királyt a saját gyalogjai zárják be.'), success: tr('Hátsó sori matt! Az egyik leggyakoribb matt a világon.') },
        { type: 'move', fen: '7k/8/6K1/8/8/8/8/Q7 w - - 0 1', goal: 'mate', text: tr('A királyod segít a vezérnek. Adj mattot!'), success: tr('Matt! A király és a vezér remek csapat.') },
        { type: 'move', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', goal: 'mate', text: tr('Most a huszár a hős. A sötét királyt a saját figurái fojtják meg...'), success: tr('Fojtott matt! Ez az egyik legszebb matt. Szinte meghatódtam.') }
      ]
    },
    {
      id: 'kulonleges', group: tr('Szabályok'), title: tr('Különleges lépések'), icon: '✨', desc: tr('Sáncolás, en passant, átváltozás.'),
      steps: [
        { type: 'info', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', arrows: [['e1', 'g1'], ['h1', 'f1']], text: tr('SÁNCOLÁS: az egyetlen lépés, amikor két figurád mozog egyszerre. A király kettőt lép a bástya felé, a bástya pedig átugrik a túloldalára. Így a király biztonságba kerül. Csak akkor lehet, ha még egyikük sem lépett, üres köztük a sor, és a királyt sem most, sem útközben nem támadják.') },
        { type: 'move', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', goal: 'castle', text: tr('Sáncolj! Fogd meg a királyt, és lépj vele két mezőt valamelyik bástya felé.'), success: tr('Tökéletes! A király most biztonságban pihenhet a sarokban.') },
        { type: 'info', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', arrows: [['e5', 'd6']], text: tr('EN PASSANT („menet közben”): ha az ellenfél gyalogja kettőt lépve melléd ér, rögtön a következő lépésben leütheted, mintha csak egyet lépett volna.') },
        { type: 'move', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', goal: 'ep', text: tr('A sötét gyalog épp most lépett d7-ről d5-re. Üsd le en passant!'), success: tr('En passant! Most már igazi sakkozó vagy – ezt sokan nem is ismerik.') },
        { type: 'move', fen: '4k3/1P6/8/8/8/8/8/4K3 w - - 0 1', goal: 'promote', text: tr('ÁTVÁLTOZÁS: ha a gyalog beér az utolsó sorba, vezérré (vagy bástyává, futóvá, huszárrá) változik. Változtasd át!'), success: tr('Új vezér született! A királyság ünnepel.') }
      ]
    },
    {
      id: 'patt', group: tr('Szabályok'), title: tr('Patt és döntetlen'), icon: '🤝', desc: tr('Amikor senki sem nyer.'),
      steps: [
        { type: 'info', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', highlight: ['h8'], text: tr('PATT: a soron következő félnek nincs szabályos lépése, de NINCS sakkban. Ez döntetlen! Itt sötét lépne, de nem tud.') },
        { type: 'move', fen: '7k/8/6K1/8/8/8/5Q2/8 w - - 0 1', goal: 'mate', text: tr('Adj mattot – de vigyázz, nehogy patt legyen belőle!'), success: tr('Matt, és nem patt! Bölcs döntés.') },
        { type: 'info', fen: '8/8/8/4k3/8/3K4/8/8 w - - 0 1', text: tr('Döntetlen még: ha háromszor ugyanaz az állás ismétlődik, ha 50 lépésig nincs ütés és gyaloglépés, vagy ha egyik fél sem tud mattot adni (pl. két csupasz király).') }
      ]
    },
    {
      id: 'megnyitas', group: tr('Stratégia és taktika'), title: tr('Megnyitási alapelvek'), icon: '🏰', desc: tr('Centrum, fejlesztés, sáncolás.'),
      steps: [
        { type: 'info', fen: START, highlight: ['d4', 'e4', 'd5', 'e5'], text: tr('A parti elején három dologra figyelj: 1) lépj gyaloggal a tábla közepére, a megjelölt mezőkre, 2) hozd ki a huszárokat és a futókat a hátsó sorból, 3) sáncolj, hogy a király biztonságban legyen. Miért? Mert a figurák középről sokfelé léphetnek, a hátsó sorban viszont csak várakoznak.') },
        { type: 'move', fen: START, goal: 'any', accept: ['e2e4', 'd2d4'], text: tr('Lépj egy gyaloggal a tábla közepére! Ezzel utat nyitsz egy futónak és a vezérnek is.'), success: tr('Remek kezdés! A gyalog mögül most már ki tud jönni a futó és a vezér.'), fail: tr('Nem ez az. Lépj kettőt előre a d vagy az e oszlopban álló gyaloggal!') },
        { type: 'move', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2', goal: 'any', accept: ['g1f3', 'b1c3'], text: tr('Most hozz ki egy huszárt a tábla közepe felé! Onnan több mezőre tud ugrani, mint a tábla széléről.'), success: tr('Szép! A huszár innen a tábla közepére is oda tud ugrani.'), fail: tr('Huszárral lépj, a tábla közepe felé: az f3-ra vagy a c3-ra!') },
        { type: 'move', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', goal: 'castle', text: tr('A huszárod és a futód már kint van, ezért a király és a bástya között üres a sor. Sáncolj, hogy a király biztonságba kerüljön!'), success: tr('Így kell ezt! A királyt most a gyalogok védik, a bástya pedig játékba lépett.') },
        { type: 'quiz', text: tr('Melyik NEM jó megnyitási szokás?'), options: [{ t: tr('Korán kihozni a vezért, és sokat lépni vele'), ok: true }, { t: tr('Huszárokat és futókat fejleszteni'), ok: false }, { t: tr('Sáncolni a király biztonságáért'), ok: false }], explain: tr('A korán kihozott vezért az ellenfél figurái kergetik, és közben ő fejlődik. A vezér a parti ászlapja – ne játszd ki túl korán!') }
      ]
    },
    {
      id: 'villa', group: tr('Stratégia és taktika'), title: tr('Taktika: a villa'), icon: '🍴', desc: tr('Egy lépés, két támadás.'),
      steps: [
        { type: 'info', fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', arrows: [['c7', 'e8'], ['c7', 'a8']], text: tr('VILLA: egy figura egyszerre két ellenséges figurát támad. Az ellenfél csak az egyiket mentheti meg!') },
        { type: 'move', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', goal: 'any', accept: ['d5c7'], text: tr('Keress egy huszárvillát, amely a királyt és a bástyát is támadja!'), success: tr('Királyi villa! A király elmenekül, a bástya a tiéd.'), fail: tr('Nem ez az. Keress egy mezőt, ahonnan a huszár a királyt ÉS a bástyát is támadja!') },
        { type: 'move', fen: '4k3/8/2n1b3/8/3P4/8/8/4K3 w - - 0 1', goal: 'any', accept: ['d4d5'], text: tr('A gyalog is tud villát adni! Támadj meg egyszerre két figurát!'), success: tr('Gyalogvilla! A legolcsóbb figura két tisztet fenyeget.'), fail: tr('Nézd meg, melyik mezőről támadná a gyalog egyszerre a huszárt és a futót!') }
      ]
    },
    {
      id: 'kotes', group: tr('Stratégia és taktika'), title: tr('Taktika: kötés és nyárs'), icon: '📌', desc: tr('Szegezd le az ellenfél figuráit.'),
      steps: [
        { type: 'info', fen: '4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1', arrows: [['b5', 'e8']], text: tr('KÖTÉS: a megtámadott figura nem léphet el, mert mögötte egy értékesebb figura (itt a király) állna támadásban.') },
        { type: 'move', fen: '4k3/8/2n5/8/8/8/8/3BK3 w - - 0 1', goal: 'any', accept: ['d1a4'], text: tr('Kösd meg a huszárt a királyhoz a futóddal!'), success: tr('Megkötötted! A huszár most mozdulni sem tud.'), fail: tr('Olyan mezőt keress, ahonnan a futó a huszáron át a királyra néz!') },
        { type: 'info', fen: '4q3/8/8/4k3/8/8/8/4R1K1 b - - 0 1', arrows: [['e1', 'e8']], text: tr('NYÁRS: a kötés fordítottja. Az értékesebb figurát támadod, és amikor elmenekül, a mögötte állót ütöd le.') },
        { type: 'move', fen: '4q3/8/8/4k3/8/8/8/R5K1 w - - 0 1', goal: 'any', accept: ['a1e1'], text: tr('Adj nyársat: sakk a királynak, és mögötte ott a vezér!'), success: tr('Nyárs! A király elmegy, a vezér a tiéd.'), fail: tr('Keress olyan sakkot, ahol a király mögött a vezér áll!') }
      ]
    },
    {
      id: 'nyitottvonal', group: tr('Stratégia és taktika'), title: tr('Stratégia: nyitott vonal'), icon: '🛣️', desc: tr('A bástyák a szabad utakat szeretik.'),
      steps: [
        { type: 'info', fen: 'r5k1/pp3ppp/2p5/8/8/8/PP3PPP/2R3K1 w - - 0 1', highlight: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8'], text: tr('NYITOTT VONAL: olyan oszlop, amelyen egyik félnek sincs gyalogja. A bástya itt a legerősebb, mert akadály nélkül törhet előre.') },
        { type: 'move', fen: 'r5k1/pp3ppp/2p5/8/8/8/PP3PPP/2R3K1 w - - 0 1', goal: 'any', accept: ['c1d1', 'c1e1'], text: tr('A c-vonalon a sötét c6-gyalog útban van. Vidd a bástyádat egy nyitott vonalra!'), success: tr('Így van! A nyitott vonalon a bástya az ellenfél táborába is betörhet.'), fail: tr('Keress olyan oszlopot, ahol egyáltalán nincs gyalog!') },
        { type: 'info', fen: '6k1/pp1R1ppp/8/8/8/8/PP3PPP/6K1 b - - 0 1', highlight: ['a7', 'b7', 'f7', 'g7', 'h7'], text: tr('A 7. sorra betört bástya egyszerre sok gyalogot támad, és a királyt is a szélhez szorítja. Régi mondás: „bástya a hetediken – fél győzelem”.') },
        { type: 'move', fen: '6k1/pp3ppp/8/8/8/8/PP3PPP/3R2K1 w - - 0 1', goal: 'any', accept: ['d1d7'], text: tr('Törj be a hetedik sorra!'), success: tr('Bent vagy! A b7 és f7 gyalog máris veszélyben van.'), fail: tr('A d-vonal nyitott – menj végig rajta a hetedik sorig!') }
      ]
    },
    {
      id: 'vegjatek', group: tr('Végjáték'), title: tr('Alapmattok'), icon: '🏁', desc: tr('Vezérrel és bástyákkal a győzelemig.'),
      steps: [
        { type: 'info', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', text: tr('Ha a végjátékban több anyagod van, tudnod kell mattot adni! A módszer: szorítsd a királyt a tábla szélére, majd hozd oda a saját királyodat is.') },
        { type: 'play', fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1', goal: 'mate', maxMoves: 25, text: tr('Lépcsőmatt: a két bástya felváltva szorítja ki a királyt a szélre. Adj mattot – én védekezem!'), success: tr('Lépcsőmatt! Lépésről lépésre, mint a lépcsőn.') },
        { type: 'play', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', maxMoves: 35, text: tr('Most vezérrel és királlyal! Vigyázz, nehogy patt legyen. Ha elakadsz, kérj tippet.'), success: tr('Matt! Ezzel a tudással már sok partit hazaviszel.') }
      ]
    },
    {
      id: 'szabadgyalog', group: tr('Végjáték'), title: tr('Szabadgyalog és a négyzetszabály'), icon: '🏃', desc: tr('Kis gyalog, nagy álmok.'),
      steps: [
        { type: 'info', fen: '8/7k/8/2P5/8/8/5K2/8 w - - 0 1', highlight: ['c5'], text: tr('SZABADGYALOG: előtte és a szomszédos oszlopokon nincs ellenséges gyalog, ami megállíthatná. A végjátékban aranyat ér: tolni kell!') },
        { type: 'info', fen: '8/7k/8/2P5/8/8/5K2/8 w - - 0 1', highlight: ['c5', 'c6', 'c7', 'c8', 'd5', 'd6', 'd7', 'd8', 'e5', 'e6', 'e7', 'e8', 'f5', 'f6', 'f7', 'f8'], text: tr('NÉGYZETSZABÁLY: rajzolj négyzetet a gyalogtól az átváltozási mezőig. Ha az ellenséges király nem tud belelépni, már nem éri utol a gyalogot. Itt a sötét király kívül van!') },
        { type: 'play', fen: '8/7k/8/2P5/8/8/5K2/8 w - - 0 1', goal: 'promote', maxMoves: 6, text: tr('Vidd be a gyalogot! Én a királlyal üldözlek...'), success: tr('Új vezér! Nem értem utol – a négyzetszabály nem hazudik.') }
      ]
    },
    {
      id: 'oppozicio', group: tr('Végjáték'), title: tr('A király a végjátékban'), icon: '🤴', desc: tr('A végjátékban a király harcos.'),
      steps: [
        { type: 'info', fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', text: tr('A végjátékban a király erős harcos: a középre kell vinni, és a gyalog ELŐTT kell haladnia, hogy utat nyisson neki.') },
        { type: 'info', fen: '4k3/8/4K3/8/4P3/8/8/8 b - - 0 1', arrows: [['e6', 'e8']], text: tr('OPPOZÍCIÓ: a két király szemben áll, és csak egy üres mező van köztük. Egymás mellé nem léphetnek, ezért akinek lépnie kell, az kénytelen félreállni. Itt sötét jön, tehát ő ad utat.') },
        { type: 'play', fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', goal: 'promote', maxMoves: 15, text: tr('Vidd be a gyalogot vezérré! Tipp: a király menjen előre, a gyalog csak utána. Ha elakadsz, kérj tippet.'), success: tr('Kiváló végjátéktechnika! Ezt sok klubjátékos sem tudja.') }
      ]
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);