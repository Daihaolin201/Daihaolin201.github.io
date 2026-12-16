const controlLocaleLink = document.getElementById('tool-language') as HTMLAnchorElement | null;
if (controlLocaleLink) {
  // A link that picks the language by ?lang= (subdomain pages) keeps its own value.
  const targetLang = new URL(controlLocaleLink.href).searchParams.get('lang');
  const updateLocaleLink = () => {
    const next = new URL(controlLocaleLink.href);
    next.search = location.search;
    if (targetLang) next.searchParams.set('lang', targetLang);
    next.hash = location.hash;
    controlLocaleLink.href = next.href;
  };
  updateLocaleLink();
  for (const event of ['focus', 'pointerenter', 'pointerdown', 'click', 'contextmenu']) {
    controlLocaleLink.addEventListener(event, updateLocaleLink);
  }
  window.addEventListener('hashchange', updateLocaleLink);
  window.addEventListener('popstate', updateLocaleLink);
}
