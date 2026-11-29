# ECG Engine Atlas — Phase B

Release baseline for UI: 7b399fd7019aad0ee3dfe049e88c8c846df435d6. Previous isolated core: f7aca15f3aa84fed10cf4f6d034cbbee9688159a. The development branch combines both histories. Release remains unchanged.

## Dependency map

Profiles + lead coefficient tables -> Rhythm timeline -> Morphology sampler -> renderer.
Math primitives and artifacts are now separate injected modules. The inspection module reads the signal API; it does not mutate samples. Both browser clients still use the same engine source files. The CommonJS factory requires no browser.

| Module | Input | Output |
|---|---|---|
| ecg-rhythms | preset, rates, seed, time range | P and QRS onset events |
| ecg-math | time, pulse start/duration, QRS fractions | dimensionless pulse/support |
| ecg-artifacts | time ms, config, phase offset | additive mV |
| ecg-wave | settings, lead, time ms | summed mV |
| ecg-inspection | signal and range | event counts, intervals, mean observed rates |
| sampleFrame | settings, window, Hz, leads | ecg.signal.v1 with explicit units and synthetic provenance |

## Sample frame contract
Half-open time range [startMs,endMs). Sample i occurs at startMs+i*stepMs, stepMs=1000/sampleRateHz. channels[].valuesMv contains synthetic voltage samples, not measured patient data. Includes preset config, event statistics and provenance. Max one million samples, range <=60 seconds, 1–2000 Hz. Do not assume sampleFrame windows share an absolute phase: baseline timeline anchor and PRNG initialization depend on the requested start. Fix this in the next timing milestone. The nominal rate is not the observed rate for AF, blocked rhythms or ectopy.

## Development lab
Serve repo root using python -m http.server 8000; visit /engine/lab/. Change preset, BPM, atrial rate, lead and seed. Inspect onset events, RR/PP and waveform, export a JSON frame. Pulse lab uses actual compact-pulse function. Educational only. Not clinically validated.

## Next work
1. Fixed global timeline origin and deterministic overlapping-window tests.
2. Separate morphology contribution functions and show P/Q/R/S/T/ST/U independently.
3. Evaluate each preset against published medical references and measured intervals; do not treat parity tests as clinical validation.
4. Composable noise and electrode artifacts, SNR and filters.
5. ECG Digitizer: calibration, trace extraction, missing data mask, uncertainty, provenance, re-render. Keep extracted measurements separate from synthesized signals and classification. Benchmark against paired image/waveform data; no accuracy percentage until independently evaluated.
