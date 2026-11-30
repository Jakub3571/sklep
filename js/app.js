(function () {
  let produkty = [];
  let kategoria = "wszystkie";
  let szukaj = "";
  let sortowanie = "domyslnie";

  const siatka = document.getElementById("siatka-produktow");
  const info = document.getElementById("info-wyniki");
  const pasekKategorii = document.getElementById("pasek-kategorii");
  const filtrKategoria = document.getElementById("filtr-kategoria");
  const filtrSortowanie = document.getElementById("filtr-sortowanie");
  const formularz = document.getElementById("formularz-wyszukiwania");
  const pole = document.getElementById("pole-wyszukiwania");

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatujCena(c) {
    return c.toFixed(2).replace(".", ",") + " zł";
  }

  function mediaProduktu(p) {
    if (p.zdjecie) {
      return '<img src="' + p.zdjecie + '" alt="' + esc(p.nazwa) + '" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block;">';
    }
    return p.obrazek;
  }

  function odznakaStanu(p) {
    if (!p.dostepny || p.stan <= 0) return '<span class="stan stan-niedostepny">✗ Niedostępny</span>';
    if (p.stan <= 5) return '<span class="stan stan-ograniczony">Ostatnie sztuki: ' + p.stan + '</span>';
    return '<span class="stan stan-dostepny">✓ Dostępny</span>';
  }

  function kartaProduktu(p) {
    const url = "produkt.html?sku=" + encodeURIComponent(p.sku);
    const moznaKupic = p.dostepny && p.stan > 0;
    return '<article class="karta">' +
      '<a href="' + url + '" class="karta-zdjecie" style="--hue:' + p.kolor + '" aria-label="' + esc(p.nazwa) + '">' + mediaProduktu(p) + '</a>' +
      '<div class="karta-tresc">' +
      '<span class="karta-kategoria">' + esc(p.kategoria) + '</span>' +
      '<h3 class="karta-nazwa"><a href="' + url + '">' + esc(p.nazwa) + '</a></h3>' +
      '<p class="karta-cena">' + formatujCena(p.cena) + '</p>' +
      odznakaStanu(p) +
      '<button class="przycisk przycisk-akcent przycisk-koszyk" data-sku="' + esc(p.sku) + '"' + (moznaKupic ? "" : " disabled") + '>' +
      (moznaKupic ? "Dodaj do koszyka" : "Niedostępny") + '</button>' +
      '</div></article>';
  }

  function filtruj() {
    let wynik = produkty.filter(function (p) {
      return kategoria === "wszystkie" || p.kategoria === kategoria;
    });
    if (szukaj) {
      const s = szukaj.toLowerCase();
      wynik = wynik.filter(function (p) {
        return (p.nazwa + " " + p.kategoria + " " + p.sku).toLowerCase().indexOf(s) !== -1;
      });
    }
    if (sortowanie === "cena-rosnaco") wynik.sort(function (a, b) { return a.cena - b.cena; });
    if (sortowanie === "cena-malejaco") wynik.sort(function (a, b) { return b.cena - a.cena; });
    if (sortowanie === "nazwa") wynik.sort(function (a, b) { return a.nazwa.localeCompare(b.nazwa, "pl"); });
    return wynik;
  }

  function renderuj() {
    const wynik = filtruj();
    siatka.innerHTML = wynik.map(kartaProduktu).join("");
    info.textContent = wynik.length === 0
      ? "Brak produktów spełniających kryteria."
      : "Znaleziono produktów: " + wynik.length;
  }

  function renderujKategorie() {
    const kategorie = ["wszystkie"].concat(produkty.map(function (p) { return p.kategoria; }))
      .filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    pasekKategorii.innerHTML = kategorie.map(function (k) {
      return '<a href="index.html" data-kategoria="' + esc(k) + '" class="' + (k === kategoria ? "aktywna" : "") + '">' +
        (k === "wszystkie" ? "Wszystkie" : esc(k)) + '</a>';
    }).join("");
    filtrKategoria.innerHTML = kategorie.map(function (k) {
      return '<option value="' + esc(k) + '"' + (k === kategoria ? " selected" : "") + '>' +
        (k === "wszystkie" ? "Wszystkie" : esc(k)) + '</option>';
    }).join("");
  }

  pasekKategorii.addEventListener("click", function (e) {
    const link = e.target.closest("[data-kategoria]");
    if (!link) return;
    e.preventDefault();
    kategoria = link.dataset.kategoria;
    pasekKategorii.querySelectorAll("a").forEach(function (a) {
      a.classList.toggle("aktywna", a.dataset.kategoria === kategoria);
    });
    filtrKategoria.value = kategoria;
    renderuj();
  });

  filtrKategoria.addEventListener("change", function () {
    kategoria = filtrKategoria.value;
    renderujKategorie();
    renderuj();
  });

  filtrSortowanie.addEventListener("change", function () {
    sortowanie = filtrSortowanie.value;
    renderuj();
  });

  formularz.addEventListener("submit", function (e) {
    e.preventDefault();
    szukaj = pole.value.trim();
    renderuj();
  });

  pole.addEventListener("input", function () {
    szukaj = pole.value.trim();
    renderuj();
  });

  siatka.addEventListener("click", function (e) {
    const przycisk = e.target.closest(".przycisk-koszyk");
    if (!przycisk || przycisk.disabled) return;
    window.Koszyk.dodaj(przycisk.dataset.sku, 1);
    przycisk.textContent = "Dodano ✓";
    setTimeout(function () { przycisk.textContent = "Dodaj do koszyka"; }, 1200);
  });

  window.Integracje.katalog.pobierzProdukty().then(function (dane) {
    produkty = dane;
    renderujKategorie();
    renderuj();
  }).catch(function (err) {
    siatka.innerHTML = '<p class="pusty">Nie udało się pobrać katalogu: ' + esc(err.message) +
      '<br>Sprawdź konsolę (F12) i konfigurację w js/api/catalog.js</p>';
    console.error(err);
  });
})();