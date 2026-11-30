(function () {
  const KOSZYK_KLUCZ = "moj-sklep-koszyk";

  const Koszyk = {
    pobierz: function () {
      try {
        return JSON.parse(localStorage.getItem(KOSZYK_KLUCZ)) || [];
      } catch (e) {
        return [];
      }
    },
    zapisz: function (pozycje) {
      localStorage.setItem(KOSZYK_KLUCZ, JSON.stringify(pozycje));
      window.dispatchEvent(new Event("koszyk-zmieniony"));
    },
    dodaj: function (sku, ilosc) {
      ilosc = ilosc || 1;
      const pozycje = this.pobierz();
      const istniejaca = pozycje.find(function (p) { return p.sku === sku; });
      if (istniejaca) {
        istniejaca.ilosc += ilosc;
      } else {
        pozycje.push({ sku: sku, ilosc: ilosc });
      }
      this.zapisz(pozycje);
    },
    usun: function (sku) {
      this.zapisz(this.pobierz().filter(function (p) { return p.sku !== sku; }));
    },
    ustawIlosc: function (sku, ilosc) {
      const pozycje = this.pobierz();
      const pozycja = pozycje.find(function (p) { return p.sku === sku; });
      if (!pozycja) return;
      pozycja.ilosc = Math.max(1, ilosc);
      this.zapisz(pozycje);
    },
    wyczysc: function () {
      this.zapisz([]);
    },
    liczbaPozycji: function () {
      return this.pobierz().reduce(function (suma, p) { return suma + p.ilosc; }, 0);
    }
  };

  window.Koszyk = Koszyk;
})();