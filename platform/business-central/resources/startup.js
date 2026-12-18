// BC-StartupScript des Control Add-ins "PW Prozesswerk".
// Läuft nach prozesswerk.js (Scripts) im Add-in-Frame; startet die gemeinsame Web-App.
// Hostspezifische Logik liegt in src/hosts/business-central (Adapter), nicht hier.
(function () {
  'use strict';
  function report(code, message) {
    try {
      Microsoft.Dynamics.NAV.InvokeExtensibilityMethod('ErrorOccurred', [code, message]);
    } catch (_) {
      /* außerhalb von BC (z. B. Mock-Test) ignorieren */
    }
  }
  if (typeof Prozesswerk === 'undefined' || typeof Prozesswerk.bootBusinessCentral !== 'function') {
    report('bundle-missing', 'prozesswerk.js wurde nicht geladen (Build-Übergabe prüfen).');
    return;
  }
  Prozesswerk.bootBusinessCentral(document.getElementById('controlAddIn')).catch(function (e) {
    report('boot-failed', String((e && e.message) || e));
  });
})();
