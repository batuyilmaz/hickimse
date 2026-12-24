// Eski adres sayfaları: adresteki seçim (?d=…) yeni adrese taşınır. Betik çalışmazsa sayfadaki refresh yönlendirir.
location.replace(new URL(document.querySelector('link[rel=canonical]').href).pathname + location.search + location.hash);
