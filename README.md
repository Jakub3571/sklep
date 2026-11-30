# Sklep — demonstracyjny front-end

Lekki szablon sklepu internetowego w HTML, CSS i czystym JavaScript. Katalog przykładowy, karta produktu, koszyk i wybór dostawy działają lokalnie w przeglądarce. Nie jest to gotowy system sprzedażowy: checkout, konta, panel administracyjny oraz integracje z dostawcami wymagają backendu.

## Uruchomienie

1. Otwórz PowerShell w katalogu projektu.
2. Uruchom lokalny serwer statyczny:

   ```powershell
   py -m http.server 8000
   ```

3. Otwórz `http://localhost:8000` w przeglądarce.

Możesz też użyć dowolnego lokalnego serwera HTTP. Serwer jest zalecany zamiast otwierania pliku bezpośrednio, między innymi dla prawidłowego działania pamięci koszyka.

## Co działa w wersji demo

- Filtrowanie katalogu według kategorii i wyszukiwanie produktów.
- Strony produktów dostępne przez kliknięcie karty w katalogu.
- Koszyk zapisany w `localStorage`, zmiana ilości, usuwanie produktów i wybór dostawy.
- Darmowa dostawa od progu ustawionego w konfiguracji.
- Strony informacyjne oraz szkielety checkoutu, konta i panelu administratora.

Koszyk jest przechowywany wyłącznie w przeglądarce. Zamówienia nie są wysyłane, płatności nie są pobierane, a dane klienta nie są przetwarzane.

## Konfiguracja

`js/config.js` zawiera bezpieczne ustawienia publiczne. Aby je nadpisać lokalnie:

1. Skopiuj `js/config.local.example.js` do `js/config.local.js`.
2. Wstaw ustawienia, które mogą być publicznie dostępne w przeglądarce.
3. Dodaj `<script src="js/config.local.js"></script>` bezpośrednio przed `js/config.js` w stronach, które korzystają z konfiguracji.

Plik `js/config.local.js` jest wykluczony z Git. **Nie umieszczaj kluczy prywatnych, sekretów API ani danych dostępowych w żadnym pliku JavaScript ładowanym przez stronę** — kod i konfiguracja front-endu są widoczne dla każdego odwiedzającego. Sekrety przechowuj po stronie serwera.

## Integracje wymagające backendu

- `js/api/catalog.js` — adapter katalogu demo; połączenie z hurtownią wymaga własnego endpointu serwerowego.
- `js/api/payments.js` — płatności są celowo nieaktywne. Integracja musi obsługiwać utworzenie płatności i weryfikację podpisanych webhooków po stronie serwera.
- `js/api/shipping.js` — wymaga serwerowej integracji ShipX/InPost lub innego przewoźnika.
- `js/api/mail.js` — e-maile transakcyjne wymagają dostawcy poczty skonfigurowanego po stronie serwera.

Nie podłączaj płatności ani danych klientów bez HTTPS, walidacji serwerowej, kontroli dostępu i właściwej obsługi błędów. `checkout.html`, `konto.html` i `admin.html` są tylko nieaktywnymi szkieletami.

## Treści prawne

`regulamin.html`, `polityka-prywatnosci.html` i `zwroty.html` zawierają miejsca do uzupełnienia. Przed uruchomieniem sprzedaży uzupełnij prawdziwe dane firmy i procedury oraz zleć weryfikację treści pod kątem aktualnych przepisów.
