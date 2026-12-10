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
      // Sklep pobiera produkty z NASZEGO backendu (GET /api/products).
      // Backend sam synchronizuje dane z TIM (GraphQL, token) — dane dostępowe
      // TIM nigdy nie trafiają do przeglądarki klienta.
      const baza = window.Config.apiUrl || "http://localhost:3000";
      try {
        const odp = await fetch(baza + "/api/products");
        if (!odp.ok) throw new Error("HTTP " + odp.status);
        const lista = await odp.json();
        if (!Array.isArray(lista) || !lista.length) throw new Error("backend zwrócił pustą listę (brak synchronizacji z TIM)");
        return lista.map(function (p) { return normalizuj(p); });
      } catch (e) {
        // Fallback tylko na demo, gdy backend nie działa — w produkcji go usuń.
        console.warn("[Katalog] Backend niedostępny (" + e.message + ") — fallback DummyJSON (tylko demo)");
        return window.Integracje._dostawcyKatalogu.dummyjson.pobierzProdukty();
      }
    },
    async pobierzProdukt(sku) {
      const baza = window.Config.apiUrl || "http://localhost:3000";
      try {
        const odp = await fetch(baza + "/api/products/" + encodeURIComponent(sku));
        if (odp.status === 404) return null;
        if (!odp.ok) throw new Error("HTTP " + odp.status);
        return normalizuj(await odp.json());
      } catch (e) {
        const wszystkie = await this.pobierzProdukty();
        return wszystkie.find(function (p) { return p.sku === String(sku); }) || null;
      }
    },
    async synchronizujStanyICeny() {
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
  window.Integracje.katalog = window.Integracje._dostawcyKatalogu.dummyjson;
  window.Integracje._dostawcyKatalogu = { mock: MockKatalog, api: ApiKatalog, dummyjson: DummyjsonKatalog, fakestore: FakestoreKatalog };
  window.Integracje.katalog = window.Integracje._dostawcyKatalogu.api;
})();