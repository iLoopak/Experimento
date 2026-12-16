# Hlubina

Malá žlutá ponorka, světla pod hladinou a pět vět jednoho rozhovoru. Místo řízení ponorky kreslíš do vody zvuk.

**[Hlubina.html](../../Hlubina.html)** stačí uložit na disk a otevřít v prohlížeči s WebGL 2. Zvuk patří k zážitku, ale všechny tóny jsou i vidět. Hra nepoužívá mikrofon.

## Jak odpovědět

- Klikni na **Ponořit se**. Až dozní volání, přidrž zlatý bod a táhni přes rozsvícená světla. Za posledním pusť. Když zlatý bod svítí vpravo, čti melodii zprava doleva.
- Rychlost ani tvar mezi světly se nehodnotí. Můžeš se během tahu vrátit a kousek překreslit. Růžové světlo označí první místo, které jsi minul.
- V poslední části skončí předloha. Začni opět u zlatého bodu a nakresli vlastní melodii až ke světelnému proudu.
- **Zopakovat volání** nebo **R** přehraje předlohu. **M** přepne zvuk. Tlačítko s vlnkami omezí pohyb kamery a zvířat. Po přepnutí do jiné karty hra počká.

### Klávesnice

**Enter** nebo **mezerník** zahájí ponor. Po volání potvrď první tón **Enterem**, výšku dalšího zvol **↑ / ↓** a opět potvrď. **←** vrací jeden tón, **Esc** maže právě rozepsanou odpověď. Tlačítka lze vybrat pomocí **Tab**.

## Vývoj a ověření

Z kořene repozitáře, s Node.js 20+:

```sh
npm ci
npm run build:hlubina
node experiments/hlubina/build.mjs --check
npm test
```

Sestavení zapisuje přímo do kořenového souboru `Hlubina.html`. Volba `--check` jen porovná soubor v repozitáři s novým sestavením. Pro ověření myší, dotykem i klávesnicí v Chromiu:

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 experiments/hlubina/tests/playthrough.py
```

Test otevírá přímo přenosný soubor v režimu offline. Pro vlastní testovací Chromium lze nastavit `CHROMIUM_PATH`. Snímky zůstanou v lokálním adresáři `experiments/hlubina/qa/`.

## Pod hladinou

- Three.js kreslí procedurální tělo a ploutve vlastním shaderem. Pohyb páteře se promítá i do polohy světelných stop. Podmořský les a svazky světla vznikají na Canvasu.
- Souřadnice tahu se převádějí na čas a výšku. Web Audio syntetizuje volání i odpověď přímo z křivky, nikoli výběrem z nahrávek. Kresby existují jen v paměti stránky.
- HTML obsahuje Three.js (MIT), písmo Bricolage Grotesque (SIL OFL 1.1) i znění jejich licencí. K sestavení se používá esbuild (MIT).
