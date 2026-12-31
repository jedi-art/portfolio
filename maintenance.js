const MAINTENANCE = false; // true = cover on, false = cover off

if (MAINTENANCE) {
  location.replace(new URL('maintenance.html', document.currentScript.src));
}

