# Galerie na Vercelu

Ve Vercelu vyber **Add New → Project** a importuj `iLoopak/Experimento`. Nech **Root Directory** v kořeni repozitáře a produkční větev `main`. Nastavení v `vercel.json` vybere **Other**, přeskočí instalaci balíčků, spustí `node scripts/build-site.mjs` a naservíruje `site-dist`. Žádné proměnné prostředí nejsou potřeba.

Na `/` se otevře galerie. Hry fungují i na vlastních adresách a samostatné HTML lze dál otevřít dvojklikem. Galerie nemá JavaScript ani externí zdroje.

Lokálně otevři `index.html`. Pokud chceš přesnou výstupní složku pro nasazení:

```sh
node scripts/build-site.mjs
python -m http.server 4173 --directory site-dist
```

Při přidání hry ulož samostatný soubor `Nazev.html` do kořene a přidej kartu do `index.html`. Anchor musí mít atributy `data-experiment href="./Nazev.html"` v tomto pořadí. Skript převezme jen galerii a HTML her, které jsou v ní uvedené; složky se zdrojovým kódem a testy se nepublikují.
