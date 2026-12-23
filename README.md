# ApexMind

[Race the trained driver](https://mustafa-elsherif.github.io/ApexMind/) · [Inspect all lap times](results.json) · [Review stress tests](stress.json)

**Can a learned driver beat a geometric controller, and where does it fail?**

ApexMind is a browser racing lab by [Mustafa ElSherif](https://github.com/Mustafa-elsherif). A 158-parameter network competes against Pure Pursuit. Watch the policy steer, evolve a new driver in a Web Worker, then compare lap times and failure rates on held-out circuits.

![Simulated trajectories and speeds on dry circuit 201](docs/lap.svg)

**14.5% lower mean lap time** across 90 paired simulations. The 95% cluster bootstrap interval is 13.90–15.07%. At grip 0.32 the network finishes only 10/50 laps. Explore the trade-off in [Benchmarks](https://mustafa-elsherif.github.io/ApexMind/).

## Engineering and evidence

| Component | Implementation | Inspect |
| --- | --- | --- |
| Machine learning | Dense tanh policy, seeded neuroevolution, elitism and sparse mutation | [Training loop](train.js) · [Weights](dist/model.json) |
| Data pipeline | Procedural circuit generator, separate seed ranges and per-generation logging | [360 generations](data/training.csv) · [90 paired laps](data/laps.csv) |
| Evaluation | Pure Pursuit baseline, stress tests and 10,000 cluster resamples | [Analysis](analysis.js) · [Model and data card](docs/MODEL.md) |
| Inference | JavaScript typed arrays, Web Workers, Canvas and browser-local JSON import | [Runtime](dist/core.js) · [Worker](dist/worker.js) |
| Delivery | Node.js 24, deterministic tests and GitHub Pages | [CI](.github/workflows/checks.yml) · [Releases](https://github.com/Mustafa-elsherif/ApexMind/releases) |

## Run it

Serve the contents of `dist/` with a static HTTP server. With Python 3 installed, run `python -m http.server 8080 --directory dist` and visit http://localhost:8080. Keep the files together so module imports, the worker and the model resolve. Deploy the same directory to static hosting. No build step, API key or external runtime service is required.

1. In Simulator, switch from Dry to Ice. Watch the orange and cyan traces and export lap telemetry as CSV.
2. In Training, choose random weights or start from the bundled policy. Run 40 generations. Save the best driver as JSON, or race it directly. Load a saved policy to replay later.
3. In Benchmarks, compare both drivers and expand the low-grip stress test. Reload to restore the original policy.

## Reproduce

Use Node.js 24. No package installation is needed.

| Command | Output |
| --- | --- |
| `node --test` | Controller invariants and regression checks against saved results |
| `node train.js` | Replaces dist/model.json as validation fitness improves |
| `node evaluate.js` | Writes results.json with all 90 paired outcomes |
| `node stress.js` | Writes stress.json with completion counts across seven grip levels |

Run training in a separate checkout to preserve the bundled checkpoint. Floating-point differences can change evolutionary trajectories. For exact replay use the included model.

## Measurements

Each row compares the same 30 test tracks (seeds 201–230). Both policies finished all 90 runs. The neural driver recorded a lower simulated time on every pair.

| Surface | Neural mean | Pure Pursuit mean |
| --- | ---: | ---: |
| Dry | 44.27 s | 51.84 s |
| Damp | 47.99 s | 56.13 s |
| Wet | 52.15 s | 60.92 s |
| Overall | 48.14 s | 56.30 s |

The 14.5% reduction applies to this simulator and baseline configuration. The baseline uses a conservative curvature-based speed planner. These results combine steering and speed control. Repeated surfaces on the same track are correlated.

![The neural policy finishes 10 of 50 laps at grip 0.32 and all 50 at 0.72 or above. Pure Pursuit completes all laps.](docs/grip.svg)

**Failure case.** On 50 separate tracks (301–350), the neural policy completed 43 laps at grip 0.52 and only 10 at 0.32. Pure Pursuit finished all 50 at both levels. See [stress.json](stress.json) for the full sweep.

## How it works

- **Physics** — Fixed 80 ms integration step with drag, acceleration, braking, grip-limited yaw and a 6–75 m/s speed range. The local nearest centerline sample determines progress. A 14 m departure or 145 s timeout ends a lap. Cars run independently with a small visual offset.
- **Observations** — Normalized speed, lateral error, grip and seven projected lateral displacements at 9–144 m lookahead. Both controllers have access to track geometry and grip.
- **Policy** — A dense 10 → 12 → 2 tanh network predicts signed steering and throttle/brake. Hidden weights are stored per unit with bias first. The output layer stores two biases and alternating steering and acceleration weights.
- **Selection** — Seed 6372, 360 generations of 96 candidates. Twelve elites survive each round. Sparse additive mutations decrease in scale. Training rotates through seeds 1–40. A completed lap earns 300 points, otherwise 240 times the completed fraction. Each second costs 0.65 plus penalties for squared offset and steering. The best validation fitness across seeds 101–112 selected generation 357.
- **Browser training** — A smaller experiment uses 32 candidates, four elites and four fixed training circuits. The displayed score is training fitness. Repeatedly choosing models by benchmark results turns those tracks into a tuning set.
- **Limits** — Synthetic planar tracks, ideal state observations, no tire slip dynamics or vehicle interactions. This project has no real-world driving validation.

## Code map

The simulator and policy live in [core.js](dist/core.js). [evolve.js](dist/evolve.js) implements selection and mutation for both training paths. [benchmark.js](dist/benchmark.js) runs the same evaluation in Node and the browser. [render.js](dist/render.js) draws the circuit, gauges and activations.

## License and reporting

[MIT](LICENSE) · [Security policy](SECURITY.md) · [Mustafa ElSherif](https://github.com/Mustafa-elsherif)
