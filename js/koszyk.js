(function () {
  const kontener = document.getElementById("koszyk-zawartosc");
  const podsumowanie = document.getElementById("podsumowanie");

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatujCena(c) {
    return c.toFixed(2).replace(".", ",") + " zł";
  }

  function miniMedia(p) {
    if (p.zdjecie) {
      return '<img src="' + p.zdjecie + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">';
    }
    return p.obrazek;
  }

  function renderuj() {
    const pozycje = window.Koszyk.pobierz();
    window.Integracje.katalog.pobierzProdukty().then(function (produkty) {
      if (pozycje.length === 0) {
        kontener.innerHTML = '<p class="pusty">Koszyk jest pusty. <a href="index.html">Wróć do zakupów →</a></p>';
        podsumowanie.innerHTML = "";
        return;
      }

      let suma = 0;
      const wiersze = pozycje.map(function (poz) {
        const p = produkty.find(function (x) { return x.sku === poz.sku; });
        if (!p) return "";
        const razem = p.cena * poz.ilosc;
        suma += razem;
        return '<tr>' +
          '<td><span class="mini-zdjecie" style="--hue:' + p.kolor + '">' + miniMedia(p) + '</span></td>' +
          '<td><a href="produkt.html?sku=' + encodeURIComponent(p.sku) + '">' + esc(p.nazwa) + '</a><br><small style="color:var(--kolor-tekstu-szary)">' + esc(p.sku) + '</small></td>' +
          '<td>' + formatujCena(p.cena) + '</td>' +
          '<td><div class="ilosc">' +
            '<button data-akcja="minus" data-sku="' + esc(p.sku) + '" aria-label="Mniej">−</button>' +
            '<span>' + poz.ilosc + '</span>' +
            '<button data-akcja="plus" data-sku="' + esc(p.sku) + '" aria-label="Więcej">+</button>' +
          '</div></td>' +
          '<td><strong>' + formatujCena(razem) + '</strong></td>' +
          '<td><button class="przycisk przycisk-pusty" data-akcja="usun" data-sku="' + esc(p.sku) + '">Usuń</button></td>' +
          '</tr>';
      }).join("");

      kontener.innerHTML =
        '<table class="tabela-koszyka"><thead><tr><th></th><th>Produkt</th><th>Cena</th><th>Ilość</th><th>Razem</th><th></th></tr></thead>' +
        '<tbody>' + wiersze + '</tbody></table>';

      renderujDostawe(suma);
    });
  }

  function renderujDostawe(suma) {
    const metody = window.Integracje.dostawa.metody;
    const prog = window.Integracje.dostawa.progDarmowejDostawy;
    const opcje = metody.map(function (m) {
      return '<option value="' + m.id + '">' + m.nazwa + '</option>';
    }).join("");

    podsumowanie.innerHTML =
      '<h2>Podsumowanie</h2>' +
      '<p>Produkty: <strong id="suma-produkty">' + formatujCena(suma) + '</strong></p>' +
      '<label for="wybor-dostawy">Dostawa:</label>' +
      '<select id="wybor-dostawy">' + opcje + '</select>' +
      '<p style="margin-top:8px;">Koszt dostawy: <strong id="koszt-dostawy">—</strong></p>' +
      '<p class="razem">Razem: <strong id="razem">—</strong></p>' +
      '<a href="checkout.html" class="przycisk przycisk-akcent przycisk-duzy">Przejdź do kasy</a>' +
      '<p class="dostawa-info">Darmowa dostawa od ' + formatujCena(prog) + ' (poza pobraniem).</p>';

    const select = document.getElementById("wybor-dostawy");

    function aktualizuj() {
      window.Integracje.dostawa.obliczKoszt(select.value, suma).then(function (koszt) {
        if (!koszt) return;
        document.getElementById("koszt-dostawy").textContent = koszt.darmowa ? "GRATIS" : formatujCena(koszt.cena);
        document.getElementById("razem").textContent = formatujCena(suma + (koszt.darmowa ? 0 : koszt.cena));
      });
    }

    select.addEventListener("change", aktualizuj);
    aktualizuj();
  }

  kontener.addEventListener("click", function (e) {
    const przycisk = e.target.closest("[data-akcja]");
    if (!przycisk) return;
    const sku = przycisk.dataset.sku;
    const akcja = przycisk.dataset.akcja;
    const pozycja = window.Koszyk.pobierz().find(function (x) { return x.sku === sku; });
    if (!pozycja) return;
    if (akcja === "usun") window.Koszyk.usun(sku);
    if (akcja === "plus") window.Koszyk.ustawIlosc(sku, pozycja.ilosc + 1);
    if (akcja === "minus") {
      if (pozycja.ilosc <= 1) window.Koszyk.usun(sku);
      else window.Koszyk.ustawIlosc(sku, pozycja.ilosc - 1);
    }
  });

  window.addEventListener("koszyk-zmieniony", renderuj);
  renderuj();
})();