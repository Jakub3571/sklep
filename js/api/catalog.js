window.Integracje = window.Integracje || {};

(function () {
  const MockKatalog = {
    async pobierzProdukty() {
      return window.DaneMock.map(function (p) { return Object.assign({}, p); });
    },
    async pobierzProdukt(sku) {
      const produkt = window.DaneMock.find(function (p) { return p.sku === sku; });
      return produkt ? Object.assign({}, produkt) : null;
    },
    async synchronizujStanyICeny() {
      return { zsynchronizowano: window.DaneMock.length, czas: new Date().toISOString() };
    }
  };

  const ApiKatalog = {
    normalizujProdukt: function (p) {
      const mapa = window.MAPA_KATEGORII || {};
      let kategoria = p.kategoria || p.category || p.kategoriaNazwa || "";
      const idKategorii = p.kategoria_id !== undefined ? p.kategoria_id : p.category_id;
      if (!kategoria && idKategorii !== undefined && idKategorii !== null) {
        kategoria = mapa[String(idKategorii)] || "";
      }
      if (!kategoria) {
        kategoria = "Inne";
        console.warn("[Katalog] Produkt bez kategorii trafia do \"Inne\":", p.sku || p.id, p.nazwa || p.name);
      }
      const cenaHurtowa = Number(p.cenaHurtowa || p.cena_hurtowa || p.cena_netto || p.price || 0);
      const marza = (window.Config && typeof window.Config.marzaDomyslna === "number") ? window.Config.marzaDomyslna : 0.3;
      const cena = p.cena ? Number(p.cena) : Math.round(cenaHurtowa * (1 + marza) * 100) / 100;
      const stan = Number(p.stan || p.stock || p.ilosc || 0);
      return {
        sku: String(p.sku || p.id || ""),
        nazwa: p.nazwa || p.name || "",
        kategoria: kategoria,
        cena: cena,
        stan: stan,
        dostepny: (p.dostepny !== undefined) ? Boolean(p.dostepny) : stan > 0,
        obrazek: p.obrazek || "📦",
        kolor: Number(p.kolor || 210),
        opis: p.opis || p.description || "",
        specyfikacja: p.specyfikacja || {},
        pliki: p.pliki || []
      };
    },

    async pobierzProdukty() {
      // TODO: TUTAJ WPISZ PRAWDZIWE API HURTOWNI, np.:
      // const odp = await fetch(window.Config.klucze.KATALOG_API_URL + "/produkty", {
      //   headers: { "Authorization": "Bearer " + window.Config.klucze.KATALOG_API_KEY }
      // });
      // const dane = await odp.json();
      // return dane.map((p) => this.normalizujProdukt(p));
      // Każdy produkt przechodzi przez normalizujProdukt: ID kategorii z mapy
      // (js/data/mapaKategorii.js) zamienia się na nazwę, a cenaHurtowa
      // NIGDY nie wychodzi poza adapter — na front wychodzi tylko cena sprzedaży.
      throw new Error("Brak konfiguracji katalogu: skopiuj js/config.local.example.js do js/config.local.js i uzupełnij KATALOG_API_URL oraz KATALOG_API_KEY.");
    },
    async pobierzProdukt(sku) {
      const wszystkie = await this.pobierzProdukty();
      return wszystkie.find(function (p) { return p.sku === sku; }) || null;
    },
    async synchronizujStanyICeny() {
      // TODO: w produkcji synchronizację co 15-60 min robi backend (cron),
      // tutaj zostawiamy tylko ręczne odświeżenie dla demo.
      return this.pobierzProdukty();
    }
  };

  window.Integracje.katalog = MockKatalog;
  window.Integracje._dostawcyKatalogu = { mock: MockKatalog, api: ApiKatalog };
})();