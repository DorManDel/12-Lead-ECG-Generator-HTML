<div align="center">

# ECG 12 Lead Generator

<a href="https://dormandel.github.io/12-Lead-ECG-Generator-HTML/" target="_blank" rel="noopener noreferrer">
  <img src="assets/icon-try.png" alt="ECG Generator Logo - Click to open live demo" width="96" />
</a>

<br />

### Click the logo to open the live demo ⬆️

  ---

  **Educational 12-lead ECG simulator built with HTML, CSS, and JavaScript.**

  <br />

  [![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2ea44f?style=for-the-badge&logo=github)](https://dormandel.github.io/12-Lead-ECG-Generator-HTML/)
  ![HTML](https://img.shields.io/badge/HTML-5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
  ![CSS](https://img.shields.io/badge/CSS-3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
  ![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=111)

</div>

---

> [!WARNING]
> This project is for **educational and visual simulation purposes only**.  
> It is **not a medical device** and must **not** be used for diagnosis, treatment, monitoring, or clinical decision-making.

---


## Preview

<p align="center">
  <img src="assets/readme-hero.png" alt="ECG 12 Lead Generator preview" width="900" />
</p>

---

## Demo Video

<p align="center">
  <a href="assets/demo.mp4">
    <img src="assets/demo-thumbnail.png" alt="Watch ECG Generator demo" width="800" />
  </a>
</p>

<p align="center">
  <sub>Click the preview image to open the demo video.</sub>
</p>

---

## About The Project

**ECG 12 Lead Generator** is a browser-based simulator that generates an ECG-style printable sheet with a 12-lead layout.

The goal of the project is to create a clean, expandable, educational ECG generator that can later support more rhythm profiles, waveform modifiers, ECG conditions, and sample-based reference patterns.

The project is currently focused on:

- clean visual ECG rendering
- 12-lead layout
- rhythm profile selection
- live waveform controls
- print / PDF support
- local preference saving
- dark mode and page settings
- future ECG-condition expansion

---

## Features

| Feature | Status |
|---|---|
| 12-lead ECG layout | ✅ Working |
| Long Lead II rhythm strip | ✅ Working |
| Rhythm selection | ✅ Working |
| Heart rate control | ✅ Working |
| Noise control | ✅ Working |
| Right ECG labels | ✅ Working |
| ECG waveform drawer | ✅ Working |
| P / Q / R / S / T controls | ✅ Working |
| QRS and T width controls | ✅ Working |
| Page scale control | ✅ Working |
| Grid opacity control | ✅ Working |
| Dark mode | ✅ Working |
| Print / PDF | ✅ Working |
| Watermark | ✅ Working |
| LocalStorage preferences | ✅ Working |
| Real ECG sample matching | 🚧 Planned |
| Additive ECG anomalies | 🚧 Planned |
| Debug panel | 🚧 Planned |

---

## Current Rhythm Profiles

The simulator currently includes:

- Normal Sinus Rhythm
- Sinus Bradycardia
- Sinus Tachycardia
- Atrial Fibrillation
- PVC
- Hyperkalemia look
- Anterior STEMI look

More profiles are planned as the waveform engine becomes more realistic.

---

## ECG Controls

The project includes an ECG Controls drawer for live waveform tuning.

Current controls include:

| Control | Purpose |
|---|---|
| Beat spacing | Changes RR-like spacing visually |
| P height | Controls P wave height |
| Q depth | Controls Q wave depth |
| R height | Controls R wave height |
| S depth | Controls S wave depth |
| T height | Controls T wave height / inversion |
| QRS width | Controls QRS complex width |
| T width | Controls T wave width |

---

## Page Settings

The Page Settings drawer includes:

- dark mode
- ECG page scale
- grid opacity
- reset to default

Settings are saved locally in the browser using `localStorage`.

---

## How It Works

```mermaid
flowchart TD
    A[index.html] --> B[User Controls]
    B --> C[script.js]
    C --> D[Read Preferences]
    D --> E[Choose Rhythm Profile]
    E --> F[Generate ECG Waveform]
    F --> G[Draw Grid + Leads on Canvas]
    G --> H[Print / PDF Output]
```

## Project Structure

```txt
12-Lead-ECG-Generator-HTML/
│
├── index.html
├── style.css
├── script.js
├── README.md
│
├── assets/
│   ├── icon-try.png
│   ├── favicon.svg
│   ├── preview.png
│   ├── readme-hero.png
│   ├── readme-dark.png
│   ├── readme-controls.png
│   ├── demo-thumbnail.png
│   └── demo.mp4
│
├── data/
│   └── rhythm-profiles.js
│
└── js/
    ├── ecg-grid.js
    ├── ecg-leads.js
    ├── ecg-wave.js
    ├── ecg-rhythms.js
    ├── ecg-renderer.js
    └── ecg-print.js
```

Main Files
File	Responsibility
index.html	Page structure, controls, canvas, drawers, script loading
style.css	UI layout, dark mode, responsive design, print styling
script.js	Main app controller, preferences, events, ECG drawing
data/rhythm-profiles.js	Rhythm profile definitions
js/ecg-grid.js	ECG grid drawing logic
js/ecg-leads.js	Lead labels and lead modifiers
js/ecg-wave.js	Future waveform helpers
js/ecg-rhythms.js	Future rhythm helpers
js/ecg-renderer.js	Future render separation
js/ecg-print.js	Future print/PDF helpers
Roadmap
Near-term
 Clean and reorganize style.css
 Remove duplicate CSS patches
 Move waveform logic into smaller modules
 Add a debug panel
 Add paper speed controls
 Add gain controls
 Improve print layout
ECG realism
 Inferior MI
 LBBB
 RBBB
 LVH
 RVH
 WPW
 Prolonged QT
 AV blocks
 SVT
 Atrial flutter
 VT
 VF
 Asystole
 PVC patterns
Advanced ideas
 Additive ECG anomalies
 Combine rhythm + morphology modifiers
 Import real ECG reference samples
 Save custom presets
 Export as image
 Export as PDF
 Shareable preset links
Reference ECG Sample Roadmap

Planned reference categories include:

<details> <summary>Open ECG sample list</summary>

```
1. Sinus 120
2. Sinus 80
3. Sinus 50
4. Inferior MI 80
5. Inferior MI 80
6. Inferior MI 80
7. Anterior MI 80
8. Anterior MI 80
9. Anterior MI 80
10. Anterior MI late 80
11. LBBB 75
12. RBBB 100
13. LVH 90
14. WPW 70
15. WPW 100
16. Sinus + R.A.D 60
17. RVH 90
18. Prolong QT 70
19. 1° AV block 70
20. 2° AV block type 1 / Wenckebach 3:2 60
21. 2° AV block type 1 / Wenckebach 4:3 60
22. 2° AV block type 1 / Wenckebach 5:4 60
23. 2° AV block type 2 / Mobitz type 2
24. 2° AV block type 2
25. 2° AV block type 2
26. 3° Complete AV block
27. SVT 120
28. Atrial Tachycardia + Wandering Pacemaker
29. Atrial Flutter 4:1
30. Atrial Flutter 3:1
31. Atrial Flutter 2:1
32. Atrial Fibrillation
33. Atrial Fibrillation
34. Junctional Rhythm 60
35. Junctional Rhythm 150
36. Idioventricular
37. VT 140
38. VT 200
39. Torsades de Pointes
40. High Amplitude VF
41. Medium Amplitude VF
42. Low Amplitude VF / Fine VF
43. Asystole
44. Sinus 60 + Unifocal PVC
45. Sinus 60 + Coupled PVC
```

</details>

---

### Running Locally

#### Clone the repository:
```cmd
git clone https://github.com/DorManDel/12-Lead-ECG-Generator-HTML.git
cd 12-Lead-ECG-Generator-HTML
```

Open index.html directly, or use a local server such as the VS Code Live Server extension.

---

### Development Notes

This project is intentionally built with:

vanilla HTML
vanilla CSS
vanilla JavaScript
no framework
no build step

That keeps the project easy to understand, portable, and simple to host on GitHub Pages.

---

## Screenshots

Main view
<p align="center"> <img src="assets/readme-hero.png" alt="Main ECG generator view" width="850" /> </p>
ECG controls drawer
<p align="center"> <img src="assets/readme-controls.png" alt="ECG controls drawer" width="850" /> </p>
Dark mode
<p align="center"> <img src="assets/readme-dark.png" alt="Dark mode ECG generator" width="850" /> </p>

---

#### License:
```
This project currently has no formal license.
```

<div align="center">

```
Made by Dor Mandel
```
</div> 

### ECG Studio development preview

Open `mobile/` to try the responsive SVG viewer on a desktop browser. On phones, the root opens this view automatically. Choose a single lead or all 12 from the chart heading in either orientation. Landscape combines the chart heading and zoom controls in the top bar. Presenter preserves the lead selection and layouts reset to fit on orientation changes. Zoom and pan move the viewport over the same paper coordinates. Settings exposes the display grid size, screen gain, and a debug view for checking layout and zoom.

The shared educational engine is split into three steps:

1. `js/ecg-rhythms.js` schedules atrial and ventricular events in milliseconds. For regular sinus rhythm, RR = 60,000 / BPM. PR is the time from atrial onset to a conducted QRS. Complete AV block exposes independent atrial and ventricular rates. Irregular, ectopic, and blocked patterns use distinct event rules.
2. `js/ecg-wave.js` sums compact wave components in millivolts, then adds seeded synthetic artifacts. P and T durations are set in ms. Q, R, and S width controls scale each modeled component inside the overall QRS window. The limb leads in `js/ecg-leads.js` derive from I and II: III = II − I, aVR = −(I + II) / 2, aVL = I − II / 2, and aVF = II − I / 2. Precordial shapes use illustrative component axes. The 31 preset examples are in `data/rhythm-profiles.js`.
3. The screen and print render the same signal. The A4 SVG uses 25 mm/s and 10 mm/mV, so the 200 ms, 1 mV pulse is 5 mm wide and 10 mm tall. Display zoom and screen gain can be adjusted independently of print calibration. In Right-sided ECG, V3R–V6R replace V3–V6 on screen and in print, with V1, V2 and the limb leads retained. The separate inferior-plus-RV preset adds an illustrative ST shift on the right chest. The calibration pulse precedes the first trace. The author signature is part of the sheet.

Run `node --test tests/ecg-engine.test.cjs` to check timing, control isolation, lead equations, deterministic rhythm events, and SVG calibration. Before release, check dragging and rotation on a physical Android device, measure a page printed at actual size (100%), and review the synthetic morphologies with a clinician.

References for the modeled features: [ECG units and lead conventions](https://www.ncbi.nlm.nih.gov/books/NBK549803/), [arrhythmia morphology](https://www.merckmanuals.com/professional/cardiovascular-disorders/overview-of-arrhythmias-and-conduction-disorders/overview-of-arrhythmias), and [ST and electrolyte patterns](https://pmc.ncbi.nlm.nih.gov/articles/PMC6009807/).

### Mobile teaching explorer

The mobile Manual includes a schematic anatomical lead map, standard/right-sided chest views, a frontal limb-axis view and live four-second traces sampled from the same engine. Compare all 12 uses a shared display gain; presets and BPM use the simulator state. The PQRST control indicator is a schematic reference, not a measured component boundary. The original vector anatomy is illustrative, not a clinical placement trainer. See the references in the guide.

Mobile UX review: all 12 leads on startup, SVG paper signature, left navigation, continuous BPM swipe and swipe-to-dismiss waveform controls. Verify these gestures on an actual phone before release.

Final mobile review: AF teaching example defaults to 150 BPM (rapid ventricular response; not a clinical target), P-wave controls remain unavailable for AF. Screen zoom up to 500%; larger transparent author marks. The guide offers an unmodified standard electrode-placement reference (Jmarchn, CC BY-SA 3.0) and Gray's Anatomy plate 1216 (public domain), alongside the selectable schematic. Reference plates are external images with source links; they are not calibrated interactive overlays.

### Release candidate entrypoint

The root chooses the classic desktop canvas layout for mouse/trackpad users and the responsive mobile layout for primary coarse touch input without hover. Explicit `?view=desktop` and `?view=mobile` overrides remain supported. The desktop toolbar does not expose the mobile preview button. The guide highlights measuring electrodes/polarity and the frontal lead axis, including all six limb leads and six chest leads. Gray's Anatomy plate 1216 is the main reference; anatomical reference images are separately credited and the interactive body remains schematic. The printed signature uses a 5.5 mm SVG font size, translucent and embedded in the paper. GitHub Pages must publish the release branch from its root to make these changes public.

Release V1 polish: the guide's extra learning resources are grouped under a single collapsed disclosure. The print signature is larger (5.5 mm SVG font), translucent, and moved up into the paper. This is visual attribution, not copy protection; the signature can still be removed by editing or cropping an image. Chest close-up refinement is deferred.

Desktop compatibility: the classic desktop layout is again the default on large screens. It now uses the same Lead Explorer, shared ECG1-compatible preset schema, full artifact selector, independent wave widths, atrial rate, lead picker, and active wave reference. Browser/phone parity is subject to visual acceptance testing; desktop page-scale/gesture behavior is layout-specific.

Desktop polish: the duplicate footer attribution is removed; attribution within the ECG canvas and printed SVG remains. Both device layouts share the ECG1 session schema.

Responsive routing v3: automatic layout is recalculated on viewport resize, including DevTools emulation; compact <=760px or coarse/no-hover or <=1100px and <=520px tall selects mobile. Both pages auto-route in either direction. Explicit `?view=desktop`, `?view=mobile`, and `?view=preview` pin the layout. Automatic switches transfer the ECG1 waveform, lead, side and theme in tab-scoped session storage; zoom and open dialogs are not transferred. Development snapshot preferences use separate keys.
