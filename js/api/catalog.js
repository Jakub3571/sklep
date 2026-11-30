window.Integracje = window.Integracje || {};

(function () {
  function ladnaKategoria(s) {
    return String(s).replace(/-/g, " ").replace(/^\w/, function (c) { return c.toUpperCase(); });
  }

  function normalizuj(p) {
    const mapa = window.MAPA_KATEGORII || {};
    const idKategorii = p.kategoria_id !== undefined ? p.kategoria_id : p.category_id;
    let kategoria = p.kategoria || "";
    if (!kategoria && idKategorii !== undefined && idKategorii !== null && mapa[String(idKategorii)]) {
      kategoria = mapa[String(idKategorii)];
    }
    if (!kategoria && p.category && mapa[String(p.category)]) kategoria = mapa[String(p.category)];
    if (!kategoria && p.category) kategoria = ladnaKategoria(p.category);
    if (!kategoria && idKategorii !== undefined && idKategorii !== null) kategoria = mapa[String(idKategorii)] || "";
    if (!kategoria) {
      kategoria = "Inne";
      console.warn("[Katalog] Produkt bez kategorii trafia do \"Inne\":", p.sku || p.id, p.nazwa || p.name || p.title);
    }
    const marza = (window.Config && typeof window.Config.marzaDomyslna === "number") ? window.Config.marzaDomyslna : 0.3;
    const cenaHurtowa = Number(p.cenaHurtowa || p.cena_hurtowa || p.cena_netto || 0);
    let cena;
    if (p.cena !== undefined && p.cena !== null) cena = Number(p.cena);
    else if (p.price !== undefined && p.price !== null) cena = Number(p.price);
    else cena = Math.round(cenaHurtowa * (1 + marza) * 100) / 100;
    const stan = Number(p.stan !== undefined ? p.stan : (p.stock !== undefined ? p.stock : 10));
    let dostepny;
    if (p.dostepny !== undefined) dostepny = Boolean(p.dostepny);
    else if (p.availabilityStatus) dostepny = String(p.availabilityStatus).toLowerCase() !== "out of stock";
    else dostepny = stan > 0;
    const specyfikacja = (p.specyfikacja && Object.keys(p.specyfikacja).length) ? p.specyfikacja : {};
    if (!Object.keys(specyfikacja).length) {
      if (p.brand) specyfikacja["Marka"] = p.brand;
      if (p.rating !== undefined) specyfikacja["Ocena"] = (typeof p.rating === "object" ? p.rating.rate : p.rating) + " / 5";
      if (p.discountPercentage) specyfikacja["Rabat"] = "-" + p.discountPercentage + "%";
      if (p.weight) specyfikacja["Waga"] = p.weight + " g";
      if (p.warrantyInformation) specyfikacja["Gwarancja"] = p.warrantyInformation;
      if (p.shippingInformation) specyfikacja["Wysyłka"] = p.shippingInformation;
      if (p.availabilityStatus) specyfikacja["Status w API"] = p.availabilityStatus;
      if (Array.isArray(p.tags) && p.tags.length) specyfikacja["Tagi"] = p.tags.join(", ");
    }
    return {
      sku: String(p.sku || p.id || ""),
      nazwa: p.nazwa || p.name || p.title || "",
      kategoria: kategoria,
      cena: cena,
      stan: stan,
      dostepny: dostepny,
      zdjecie: p.zdjecie || p.image || (Array.isArray(p.images) && p.images.length ? p.images[0] : "") || p.thumbnail || "",
      obrazek: p.obrazek || "📦",
      kolor: Number(p.kolor || 210),
      opis: p.opis || p.description || "",
      specyfikacja: specyfikacja,
      pliki: p.pliki || []
    };
  }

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
    normalizujProdukt: normalizuj,

    async pobierzProdukty() {
      // TODO: TUTAJ WPISZ PRAWDZIWE API HURTOWNI, np.:
      // const odp = await fetch(window.Config.klucze.KATALOG_API_URL + "/produkty", {
      //   headers: { "Authorization": "Bearer " + window.Config.klucze.KATALOG_API_KEY }
      // });
      // if (!odp.ok) throw new Error("API katalogu zwróciło błąd HTTP " + odp.status);
      // const dane = await odp.json();
      // const lista = Array.isArray(dane) ? dane : (dane.produkty || dane.items || dane.data || []);
      // return lista.map((p) => this.normalizujProdukt(p));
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

  const DummyjsonKatalog = {
    async pobierzProdukty() {
      const limit = 100;
      let skip = 0;
      const wszystkie = [];
      while (true) {
        const odp = await fetch("https://dummyjson.com/products?limit=" + limit + "&skip=" + skip);
        if (!odp.ok) throw new Error("DummyJSON zwrócił błąd HTTP " + odp.status);
        const dane = await odp.json();
        const lista = dane.products || [];
        if (!lista.length) break;
        wszystkie.push.apply(wszystkie, lista);
        if (lista.length < limit || wszystkie.length >= (dane.total || 0)) break;
        skip += limit;
      }
      return wszystkie.map(function (p) { return normalizuj(p); });
    },
    async pobierzProdukt(sku) {
      const wszystkie = await this.pobierzProdukty();
      return wszystkie.find(function (p) { return p.sku === String(sku); }) || null;
    },
    async synchronizujStanyICeny() {
      return this.pobierzProdukty();
    }
  };

  const FakestoreKatalog = {
    async pobierzProdukty() {
      const odp = await fetch("https://fakestoreapi.com/products");
      if (!odp.ok) throw new Error("FakeStoreAPI zwrócił błąd HTTP " + odp.status);
      const dane = await odp.json();
      return dane.map(function (p) { return normalizuj(p); });
    },
    async pobierzProdukt(sku) {
      const wszystkie = await this.pobierzProdukty();
      return wszystkie.find(function (p) { return p.sku === String(sku); }) || null;
    },
    async synchronizujStanyICeny() {
      return this.pobierzProdukty();
    }
  };

  window.Integracje._dostawcyKatalogu = { mock: MockKatalog, api: ApiKatalog, dummyjson: DummyjsonKatalog, fakestore: FakestoreKatalog };
  window.Integracje.katalog = window.Integracje._dostawcyKatalogu.dummyjson;
})();