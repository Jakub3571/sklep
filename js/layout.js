(function () {
  function aktualizujLicznik() {
    const el = document.getElementById("licznik-koszyka");
    if (el && window.Koszyk) {
      el.textContent = window.Koszyk.liczbaPozycji();
    }
  }
  window.addEventListener("koszyk-zmieniony", aktualizujLicznik);
  document.addEventListener("DOMContentLoaded", aktualizujLicznik);
})();