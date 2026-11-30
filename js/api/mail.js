window.Integracje = window.Integracje || {};

(function () {
  const MockMail = {
    async wyslij(mail) {
      console.log("[MAIL-DEMO]", mail);
      return { wyslano: true, demo: true };
    }
  };

  const ApiMail = {
    async wyslij(mail) {
      // TODO: W PRODUKCJI e-maile (rejestracja, zamówienie, wysyłka, zwrot) wysyła backend
      // przez SMTP / SendGrid / Mailgun — klucze zostają na serwerze.
      // Przykład: await fetch(window.Config.apiUrl + "/api/mail", { method: "POST",
      //   headers: { "Content-Type": "application/json" }, body: JSON.stringify(mail) });
      throw new Error("Skonfiguruj apiUrl w js/config.local.js i endpoint /api/mail na własnym backendzie.");
    }
  };

  window.Integracje.mail = MockMail;
  window.Integracje._dostawcyMail = { mock: MockMail, api: ApiMail };
})();