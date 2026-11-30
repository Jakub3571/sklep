window.Integracje = window.Integracje || {};

(function () {
  const MockPlatnosci = {
    async zainicjujPlatnosc(zamowienie) {
      return {
        sukces: true,
        demo: true,
        komunikat: "Demo: płatność symulowana. Podłącz prawdziwego operatora w js/api/payments.js.",
        urlPrzekierowania: ""
      };
    },
    async obsluzWebhook(suroweDane) {
      return { otrzymano: true, demo: true };
    }
  };

  const ApiPlatnosci = {
    async zainicjujPlatnosc(zamowienie) {
      // TODO: Wybierz operatora i zaimplementuj inicjację płatności:
      // - Przelewy24: POST /api/v1/transaction/register z kluczami
      //   P24_MERCHANT_ID, P24_POS_ID, P24_API_KEY, P24_CRC_KEY (patrz js/config.local.js)
      // - PayU: POST /api/v2_1/payments (OAuth) z PAYU_OAUTH_CLIENT_ID / PAYU_OAUTH_SECRET
      // - Stripe: PaymentIntent tworzysz WYŁĄCZNIE na serwerze (klucz tajny nigdy
      //   w przeglądarce), w kliencie tylko STRIPE_PUBLIC_KEY do potwierdzenia.
      // - BLIK idzie przez Przelewy24 lub PayU.
      throw new Error("Brak konfiguracji płatności — uzupełnij klucze P24/PAYU/STRIPE w js/config.local.js i odkomentuj kod operatora.");
    },
    async obsluzWebhook(suroweDane) {
      // TODO: W PRODUKCJI webhooki przychodzą na Twój backend (endpoint /api/webhooks/platnosci),
      // NIGDY nie oznaczaj zamówienia jako opłaconego na podstawie powrotu "dziękujemy" ze strony.
      // Zamówienie = opłacone WYŁĄCZNIE po zweryfikowanym webhooku od operatora (idempotentnie,
      // z logowaniem każdej transakcji i obsługą zwrotów).
      return { otrzymano: true };
    }
  };

  window.Integracje.platnosci = MockPlatnosci;
  window.Integracje._dostawcyPlatnosci = { mock: MockPlatnosci, api: ApiPlatnosci };
})();