/* Bob Chess – szolgáltatói beállítások.
   TESZTMÓD (alapértelmezés): demóhirdetés és szimulált támogatás – egyértelmű jelöléssel, valódi bevétel / fizetés NINCS.
   Éles működéshez töltsd ki az azonosítókat és állítsd át a módot (lásd README: "Reklám és támogatás beállítása").
   Titkos kulcs (pl. Stripe secret key) SOHA ne kerüljön ide – csak a server/ mappában lévő végpont környezeti változójába. */
(function (G) {
  G.BC = G.BC || {};
  G.BC.CONFIG = {
    ads: {
      mode: 'off',               // 'test' | 'google' | 'off'
      adsenseClient: '',          // pl. 'ca-pub-1234567890123456' (Google AdSense fiók)
      bannerSlot: '',             // AdSense display hirdetési egység azonosítója az alsó sávhoz
      h5TestMode: true,           // H5 Games Ads (Ad Placement API) tesztmód, amíg a fiók nincs jóváhagyva
      // Natív (Android) AdMob: saját azonosítók. Az appId-nek egyeznie kell az AndroidManifest.xml-lel (a policy teszt ellenőrzi).
      // testing: true = a bővítmény Google-teszthirdetést kér, bevétel nincs. A zárt teszt alatt ez így jó: a tesztelők kattintásai
      // valódi hirdetésnél érvénytelen forgalomnak számítanának. Éles kiadáskor: testing: false + közzétett GDPR-üzenet az AdMobban.
      // A hozzájárulást a monetize.js kéri (UMP); közzétett üzenet nélkül élesben nem jelenik meg hirdetés.
      native: {
        appId: 'ca-app-pub-5359068363718852~9730116244',
        bannerId: 'ca-app-pub-5359068363718852/3359526899',
        rewardId: 'ca-app-pub-5359068363718852/5901929750',
        testing: true             // éles kiadáskor: false
      }
    },
    support: {
      mode: 'off',               // 'test' | 'stripe' | 'off'
      paymentLinks: { 1: '', 3: '', 5: '' },   // Stripe Payment Link URL-ek (havi ismétlődő árak: 1 / 3 / 5 USD)
      verifyUrl: '',              // a server/stripe-verify.mjs végpont nyilvános URL-je
      portalUrl: '',              // Stripe ügyfélportál bejelentkezési linkje (lemondás, kártyaadatok)
      graceDays: 7                // internetkimaradás esetén ennyi nappal a lejárat után is érvényes marad a támogatói állapot
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);