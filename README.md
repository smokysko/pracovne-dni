# Pracovné dni a sviatky 📅

Kalkulačka pracovných dní pre Slovensko a prehľad štátnych sviatkov. Spočíta počet pracovných dní medzi dvoma dátumami, ukáže fond pracovného času, pracovné dni po mesiacoch aj zoznam sviatkov pre ľubovoľný rok.

**▶ Živá ukážka: [mokanmart.in/pracovne-dni](https://mokanmart.in/pracovne-dni)**

![Pracovné dni a sviatky](docs/screenshot.png)

## Čo vie

* počet pracovných dní medzi dvoma dátumami a fond pracovného času (8 hodín denne)
* pracovné dni po jednotlivých mesiacoch
* zoznam sviatkov a dní pracovného pokoja pre zvolený rok
* upozornenie na najbližší deň pracovného pokoja

Logika je v súbore [`src/PracovneDni.tsx`](src/PracovneDni.tsx). Veľká noc sa počíta algoritmicky (anonymný gregoriánsky algoritmus), takže výsledky sú presné pre každý rok. Zohľadnené sú aj legislatívne zmeny: 1.9. je pracovný od roku 2024, 17.11. od roku 2025 a 8.5. aj 15.9. sú pracovné len v roku 2026 (zákon 261/2025).

Overené: júl 2026 má 23 pracovných dní, rok 2026 má 11 dní pracovného pokoja.

## Technológie

* React 18, TypeScript, Vite, žiadne ďalšie závislosti
* beží celé v prehliadači, dvojjazyčné rozhranie (SK/EN)

## Spustenie

```bash
npm install
npm run dev
```

## Licencia

MIT © [Martin Mokaň](https://mokanmart.in), fullstack vývojár. Ďalšie bezplatné nástroje nájdeš na [mokanmart.in](https://mokanmart.in/#tools).
