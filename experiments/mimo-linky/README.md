# Mimo linky: tři arény

Ubraň věž před devíti vlnami. Věž střílí automaticky; mezi vlnami si zvolíš střelbu a utratíš inkoust za poškození nebo opravy. Ve dvou dalších arénách se mění skutečné přístupové trasy nepřátel. Vylepšení, životy i inkoust se v jedné hře přenesou mezi arénami.

**Hrát:** v kořeni otevři `Mimo-linky.html` v prohlížeči a zvol **Začít**. Bez internetu, instalace nebo serveru.

- **Mezerník** spustí připravenou vlnu. **1–3** vyberou při výběru kartu.
- **1 / 2 / 4** mění rychlost v boji, **R** rychlosti přepíná dokola.
- **E** odpálí skvrny, **C** sebere bonus a **P** hru pozastaví. Všechno jde i tlačítky.
- Body z milníků a různých prvních výher lze utratit za trvalé vylepšení. Inkoust a karty platí do konce aktuální hry. Při zakázaném úložišti běží hra bez ukládání.

## Reprodukovatelný build a ověření

Z kořene Experimento s Node 20.6+ a verzemi Three.js, esbuild a Bricolage Grotesque z hlavního lockfile:

```sh
npm ci
node experiments/mimo-linky/build.mjs
node --test experiments/mimo-linky/tests/model.test.mjs
node experiments/mimo-linky/tests/balance.mjs 64
```

Plný klikací browser test vyžaduje Python Playwright a Chromium. Případně nastav `CHROMIUM_PATH` na Chromium. Testovací profily jsou `desktop`, `mobile` nebo `fallback`.

```sh
python3 experiments/mimo-linky/tests/browser.py desktop
python3 experiments/mimo-linky/tests/browser.py mobile
python3 experiments/mimo-linky/tests/browser.py fallback
MIMO_V1_HTML=/cesta/k/drive-stazenemu-Mimo-linky.html python3 experiments/mimo-linky/tests/save-compat.py
```

Test ukládání ověřuje původní a nový soubor v dočasném adresáři. Herní data mají stejný formát jako ve v1. Jak je úložiště pro `file://` sdílené mezi různými soubory, záleží na prohlížeči a profilu.

Výstup je jedno HTML s offline zvukem ze syntézy a vlastní kresbou. Three.js (MIT, licence uvnitř výstupu) kreslí pohyblivé entity do ortografického pohledu; Canvas2D fallback používá stejné herní jádro. Písmo Bricolage Grotesque je zabalené lokálně pod licencí SIL OFL 1.1, která je ve výstupu. Hra nepoužívá síť, analytiku ani externí grafiku či zvuk.

### Balanc: model, ne naměřená doba hráče

Jádro běží po krocích 1/30 s se seedem z `?list=1024`. Rychlosti 1×/2×/4× volí počet kroků za sekundu, ale nemění velikost kroku ani pořadí simulace. Sem patří skutečný pohyb po trasách, zásahy, načasování nepřátel a bossů, doba bonusů i nabíjení skvrn.

Základní síla čáry je 12 + 3,6 za ostření + 4 za vybranou kartu Silnější střely, pak násobená typem střelby. Tempo je základní 0,73–1,05 dávky za s podle typu, násobené `1 + 0,18 × úroveň Rychlejší střelby`, případně dočasně ×1,55. Zdraví běžných nepřátel je základní zdraví × `1 + 0,105 × (vlna−1) + 0,022 × max(0,vlna−4)^2`.

Simulace porovnává spárované seedy: bez vylepšování; výběr karet a včasné použití bonusů; odpálení hned po nabití a sběr jen každého třetího bonusu; a výběr karet bez použití aktivních akcí. Její herní čas nezahrnuje čtení karet, přestávky ani reálnou obsluhu počítače.

### Přidání do galerie

Existující karta v kořenovém `index.html` odkazuje na `./Mimo-linky.html`. Vercel sestavuje povolené soubory z karet. Po sestavení ověř `node scripts/build-site.mjs`, že se hra objeví jako `site-dist/Mimo-linky.html`.
