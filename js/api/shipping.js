window.Integracje = window.Integracje || {};

(function () {
  const MockDostawa = {
    metody: [
      { id: "paczkomat", nazwa: "InPost Paczkomat", cena: 12.99 },
      { id: "kurier-dpd", nazwa: "Kurier DPD", cena: 19.99 },
      { id: "kurier-dhl", nazwa: "Kurier DHL", cena: 21.99 },
      { id: "poczta", nazwa: "Poczta Polska", cena: 14.99 },
      { id: "pobranie", nazwa: "Płatność za pobraniem (+5,00 zł)", cena: 5.00 }
    ],
    progDarmowejDostawy: 300,

    async pobierzPaczkomaty() {
      // TODO: prawdziwe API InPost ShipX: GET https://api-shipx-pl.easypack24.net/v1/points
      // z nagłówkiem Authorization: Bearer INPOST_API_KEY (klucz tylko po stronie serwera).
      return [
        { kod: "KRA01M", nazwa: "KRA01M Kraków", adres: "ul. Przykładowa 1, 30-000 Kraków" },
        { kod: "WAW05A", nazwa: "WAW05A Warszawa", adres: "ul. Testowa 12, 00-001 Warszawa" }
      ];
    },

    async obliczKoszt(metodaId, kwotaZamowienia) {
      const metoda = this.metody.find(function (m) { return m.id === metodaId; });
      if (!metoda) return null;
      if (kwotaZamowienia >= this.progDarmowejDostawy && metoda.id !== "pobranie") {
        return Object.assign({}, metoda, { cena: 0, darmowa: true });
      }
      return metoda;
    },

    async utworzPrzesylke(zamowienie) {
      // TODO: ShipX — utworzenie przesyłki, etykiety i numeru śledzenia
      // (POST /v1/organizations/{id}/shipments z INPOST_API_KEY po stronie serwera).
      // Status przesyłki wysyłamy klientowi mailem i pokazujemy na koncie.
      return { numerPrzesylki: "DEMO-000000000000", etykietaUrl: "#" };
    }
  };

  window.Integracje.dostawa = MockDostawa;
})();