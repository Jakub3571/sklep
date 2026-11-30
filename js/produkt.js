(function () {
  const params = new URLSearchParams(window.location.search);
  const sku = params.get("sku");
  const kontener = document.getElementById("produkt");

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatujCena(c) {
    return c.toFixed(2).replace(".", ",") + " zł";
  }

  function mediaProduktu(p) {
    if (p.zdjecie) {
      return '<img src="' + p.zdjecie + '" alt="' + esc(p.nazwa) + '" style="width:100%;height:100%;object-fit:cover;display:block;">';
    }
    return p.obrazek;
  }

  function odznakaStanu(p) {
    if (!p.dostepny || p.stan <= 0) return '<span class="stan stan-niedostepny">✗ Niedostępny</span>';
    if (p.stan <= 5) return '<span class="stan stan-ograniczony">Ostatnie sztuki: ' + p.stan + '</span>';
    return '<span class="stan stan-dostepny">✓ Dostępny</span>';
  }

  if (!sku) {
    kontener.innerHTML = '<p class="pusty">Nie wybrano produktu. <a href="index.html">Wróć do katalogu</a></p>';
    return;
  }

  window.Integracje.katalog.pobierzProdukt(sku).then(function (p) {
    if (!p) {
      kontener.innerHTML = '<p class="pusty">Nie znaleziono produktu. <a href="index.html">Wróć do katalogu</a></p>';
      return;
    }

    document.title = p.nazwa + " — Mój Sklep";

    const moznaKupic = p.dostepny && p.stan > 0;
    const wierszeSpecyfikacji = Object.keys(p.specyfikacja || {}).map(function (k) {
      return "<tr><td>" + esc(k) + "</td><td>" + esc(p.specyfikacja[k]) + "</td></tr>";
    }).join("");
    const listaPlikow = (p.pliki || []).map(function (f) {
      return '<li><a href="' + f.url + '" download>📄 ' + esc(f.nazwa) + '</a></li>';
    }).join("");

    kontener.innerHTML =
      '<nav class="okruszka"><a href="index.html">Strona główna</a> / ' + esc(p.kategoria) + ' / <span>' + esc(p.nazwa) + '</span></nav>' +
      '<div class="strona-produktu">' +
        '<div class="produkt-zdjecie" style="--hue:' + p.kolor + '">' + mediaProduktu(p) + '</div>' +
        '<div class="produkt-info">' +
          '<span class="karta-kategoria">' + esc(p.kategoria) + '</span>' +
          '<h1>' + esc(p.nazwa) + '</h1>' +
          '<p class="karta-cena produkt-cena">' + formatujCena(p.cena) + '</p>' +
          odznakaStanu(p) +
          '<div class="produkt-akcje">' +
            '<input type="number" id="ilosc" min="1" max="' + Math.max(p.stan, 1) + '" value="1"' + (moznaKupic ? "" : " disabled") + ' aria-label="Ilość">' +
            '<button class="przycisk przycisk-akcent" id="dodaj-do-koszyka"' + (moznaKupic ? "" : " disabled") + '>Dodaj do koszyka</button>' +
          '</div>' +
          '<p class="komunikat-ok" id="komunikat"></p>' +
        '</div>' +
      '</div>' +
      '<section class="produkt-opis"><h2>Opis</h2><p>' + esc(p.opis) + '</p></section>' +
      '<section class="produkt-specyfikacja"><h2>Specyfikacja techniczna</h2>' +
        '<table class="specyfikacja">' + wierszeSpecyfikacji + '</table></section>' +
      (listaPlikow ? '<section class="produkt-pliki"><h2>Pliki do pobrania</h2><ul>' + listaPlikow + '</ul></section>' : '');

    document.getElementById("dodaj-do-koszyka").addEventListener("click", function () {
      const ilosc = Math.max(1, parseInt(document.getElementById("ilosc").value, 10) || 1);
      window.Koszyk.dodaj(sku, ilosc);
      document.getElementById("komunikat").innerHTML =
        'Dodano do koszyka: ' + ilosc + ' szt. <a href="koszyk.html">Przejdź do koszyka →</a>';
    });
  }).catch(function (err) {
    kontener.innerHTML = '<p class="pusty">Nie udało się pobrać produktu: ' + esc(err.message) + '</p>';
    console.error(err);
  });
})();