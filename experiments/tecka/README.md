# Tečka

Experiment 03 · Three.js

Otevři [Tecka.html](../../Tecka.html) v prohlížeči s WebGL 2. Zastav tečku v kroužku: podrž **mezerník**, levé tlačítko myši nebo prst na hrací ploše. Pak pusť. Hra nepotřebuje server, připojení ani instalaci.

Hlasitost přepíná **M** nebo tlačítko s reproduktorem. Tlačítko s vlnkami omezuje doprovodné animace; počáteční volba respektuje nastavení systému. Po přepnutí do jiné karty hra počká. Zvuk vzniká v prohlížeči pomocí Web Audio, nic se nenahrává ani nestahuje.

## Vývoj

Z kořene repozitáře, s Node.js 20+:

```sh
npm ci
npm run build:tecka
node experiments/tecka/build.mjs --check
npm test
```

Sestavení zapisuje přímo do kořenového souboru `Tecka.html`. Volba `--check` jen porovná soubor v repozitáři s novým sestavením. Volitelný test zkontroluje celý průchod myší, dotykem i klávesnicí v Chromiu a může prozradit děj hry:

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 experiments/tecka/tests/playthrough.py
```

Pro vlastní testovací Chromium lze nastavit `CHROMIUM_PATH`. Test otevírá přenosný soubor offline; lokální snímky v `experiments/tecka/qa/` se neukládají do repozitáře.

Vizuály a zvuk jsou procedurální. Samostatný HTML soubor obsahuje Three.js (MIT), Bricolage Grotesque (SIL OFL 1.1) a znění jejich licencí. K sestavení se používá esbuild (MIT).
