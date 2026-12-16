# Experimento

Krátké hry a interaktivní experimenty v Three.js. Každý je v jediném souboru: po stažení ho otevři dvojklikem v prohlížeči s WebGL 2. Žádný server, účet ani instalace.

| # | Spustitelný soubor | Co zkusit | Ovládání a zdroje |
| --- | --- | --- | --- |
| 06 | [Potok-2.html](Potok-2.html) | Krátká zastávka u vody. | Samostatná verze · 3D · WebGL 2 |
| 04 | [Mimo-linky.html](Mimo-linky.html) | Ubraň věž. | [Mimo linky](experiments/mimo-linky/) |
| 03 | [Tecka.html](Tecka.html) | Zastav tečku v kroužku. | [Tečka](experiments/tecka/) |
| 02 | [Hlubina.html](Hlubina.html) | Nakresli do vody odpověď na volání z hlubin. | [Hlubina](experiments/hlubina/) |
| 01 | [Posledni-kolecko.html](Posledni-kolecko.html) | Natáhni železniční strojek nebo vrať čas. | [Poslední kolečko](#poslední-kolečko) |

Máš už repozitář na Windows? V jeho složce spusť v PowerShellu:

```powershell
git pull --ff-only
Start-Process .\index.html
```

Pro vývoj stačí jednou spustit `npm ci`. Mimo linky sestaví `npm run build:mimo-linky`, Tečku `npm run build:tecka`, Hlubinu `npm run build:hlubina` a Poslední kolečko `npm run build`. Všechny experimenty ověří `npm test`.

## Poslední kolečko

Malá železnice na jeden den, který trvá necelé dvě minuty. Natáhni strojek a nech vlak jet. Nebo chyť krajinu a zkus, co se stane s melodií, když se čas rozběhne pozpátku.

### Spuštění

**Bez instalace:** otevři soubor `Posledni-kolecko.html` v prohlížeči s WebGL 2. Soubor lze zkopírovat samostatně.

#### Vývoj ze zdrojů

Potřebuješ Node.js 20 nebo novější a npm.

```sh
npm ci
npm run dev
```

Otevři [127.0.0.1:5173](http://127.0.0.1:5173). Vývojový server sestavuje stránku při načtení. Jiný port nastavíš proměnnou `PORT`.

**Přenosná verze:** `npm run build` vytvoří jediný soubor `dist/index.html`. Stačí ho otevřít dvojklikem v prohlížeči. Po sestavení není potřeba server, připojení k internetu ani účet. Před sdílením nové verze překopíruj `dist/index.html` na `Posledni-kolecko.html` v kořeni repozitáře.

### Ovládání

| Akce | Myš nebo dotyk | Klávesnice |
| --- | --- | --- |
| Začít, pozastavit nebo opakovat | Tlačítko pod vlakem | Mezerník |
| Vrátit čas / jet napřed | Táhni krajinou doprava / doleva nebo použij posuvník | ← / →, můžeš i podržet |
| Zahoukat | Klepni na vlak nebo na píšťalu | H |
| Vypnout nebo zapnout zvuk | Reproduktor vpravo nahoře | M |

Tlačítko vedle reproduktoru omezuje pohyb kamery a doprovodné animace. Výchozí volbu přebírá z nastavení systému. Celou jízdu lze absolvovat potichu. Při přepnutí do jiné karty strojek počká.

### Jak strojek funguje

- Jedna poloha na trati řídí krajinu, kola, denní světlo i 192 políček partitury. Osm úseků přejde od šesté ráno do půlnoci. Čas není odpočet ani skóre.
- Modely jsou složené procedurálně v Three.js. Dílky se stejnou povrchovou úpravou se spojují do větších celků; pohyblivé součásti zůstávají samostatné. Oblohu kreslí Canvas 2D.
- Hudbu a píšťalu syntetizuje Web Audio až po interakci. Hra nestahuje nahrávky, nepoužívá analytiku a neukládá uživatelská data.

### Testy

`npm test` ověří průběh jízdy, pauzu, přetáčení, restart, čas a partituru.

Volitelná kontrola v Chromiu s Playwrightem pro Python (desktop a emulovaný dotyk s omezeným pohybem):

```sh
npm run build
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/playthrough.py
```

Lze také nastavit `CHROMIUM_PATH` na vlastní testovací Chromium. Snímky vznikají jen v lokálním adresáři `qa/`.

### Použité knihovny a písma

Three.js (MIT), Fraunces a Bricolage Grotesque (obě SIL OFL 1.1). Plná znění licencí a autorské údaje se při sestavení vkládají do souboru HTML pod identifikátorem `licenses`. Sestavení používá esbuild (MIT).
