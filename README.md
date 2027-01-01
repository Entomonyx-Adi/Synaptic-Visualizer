<p align="center">
  <img src="assets/Banner.png" alt="Synaptic Visualizer, Interactive Neuronal Synapse Simulator" width="100%">
</p>

<h1 align="center">Synaptic Visualizer</h1>

<p align="center"><i>Signals between neurons</i></p>

<p align="center"><b><a href="https://synaptic-visualizer.stark-kodex.workers.dev">Launch the Simulator</a></b></p>

<p align="center">
  <a href="#about">About</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#stages">Stages</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#offline-use">Offline Use</a> ·
  <a href="#technology">Technology</a> ·
  <a href="#credits">Credits</a> ·
  <a href="#license">License</a>
</p>

---

## About

Synaptic Visualizer is an interactive 3D simulation of a chemical synapse for biology classrooms. Students follow one signal along a neuron, into the axon terminal and across the synaptic cleft to the next cell, and can pause, slow down, rotate and zoom at any moment.

| View | What it teaches |
|---|---|
| Neuron | The parts of a neuron and what each one does, with a signal travelling from the dendrites to the axon terminals |
| Synapse | The six stages of transmission at an acetylcholine synapse, from rest to recycling |

It runs in modern browsers on phones, tablets, laptops and classroom smart panels, online or offline.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="assets/screenshots/screen-1.jpg" alt="Labelled synapse at rest"><br><sub><b>1 · Resting State</b> · the synapse with its parts labelled</sub></td>
    <td width="50%"><img src="assets/screenshots/screen-2.jpg" alt="Whole neuron with a signal at a node of Ranvier"><br><sub><b>2 · Neuron View</b> · the signal jumps from node to node</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/screenshots/screen-3.jpg" alt="Action potential spreading down the axon terminal"><br><sub><b>3 · Action Potential</b> · the signal spreads down the terminal</sub></td>
    <td width="50%"><img src="assets/screenshots/screen-4.jpg" alt="Calcium ions entering through open channels"><br><sub><b>4 · Calcium Ions Enter</b> · Ca²⁺ rushes in through open channels</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/screenshots/screen-5.jpg" alt="Vesicles fused with the membrane, releasing acetylcholine"><br><sub><b>5 · Neurotransmitters Released</b> · vesicles fuse and release acetylcholine</sub></td>
    <td width="50%"><img src="assets/screenshots/screen-6.jpg" alt="Close-up of acetylcholine in the receptor's binding pockets"><br><sub><b>6 · Receptor Binding</b> · acetylcholine fits its pocket like a key in a lock</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/screenshots/screen-7.jpg" alt="Acetylcholinesterase splitting acetylcholine in the cleft"><br><sub><b>7 · Clearing and Recycling</b> · acetylcholinesterase splits acetylcholine</sub></td>
    <td width="50%"><img src="assets/screenshots/screen-8.jpg" alt="Blocker molecules filling the binding pockets"><br><sub><b>8 · Blocked Receptors</b> · a curare-like blocker stops the signal</sub></td>
  </tr>
</table>

## Stages

| Stage | What You See | Key Idea |
|---|---|---|
| 1 · Resting State | Vesicles filled with acetylcholine near the membrane | Calcium channels are shut |
| 2 · Action Potential | The signal runs along the axon and into the terminal | It is renewed at each node of Ranvier |
| 3 · Calcium Ions Enter | Channels open and Ca²⁺ flows in | Calcium triggers vesicle fusion |
| 4 · Neurotransmitters Released | Vesicles fuse, a pore opens, acetylcholine crosses the cleft | Exocytosis |
| 5 · Receptor Binding | Close-up of acetylcholine docking; the receptor opens and Na⁺ enters | Lock-and-key fit; a new signal starts |
| 6 · Clearing and Recycling | Acetylcholine is split and choline is taken back up | The signal is switched off and the vesicles refill |

**Concepts:** Action Potential · Saltatory Conduction · Exocytosis · Lock-and-Key Binding · Ligand-Gated Channels · Acetylcholinesterase · Receptor Antagonists

**Simplified for teaching:** sizes, distances and timing are not to scale. The receptor's shape comes from a G-protein-coupled receptor model but is shown opening as an ion channel, and its binding pocket is a teaching shape.

## Controls

| Control | Function |
|---|---|
| Neuron · Synapse switch | Change the view |
| Play, previous, next, slider | Run the lesson, change stage or move to any moment |
| Stage or part row | Play that stage, or read about that part of the neuron |
| Drag, pinch, scroll | Rotate and zoom; a back arrow appears to reset the view |
| Labels | Show or hide the callouts |
| Settings | Speed from 0.25× to 1×; Block the receptors |
| Keyboard | Space plays and pauses; left and right arrows change stage |
| © | Credits |

## Offline Use

The app needs no internet and no installation: the font, three.js and the 3D models ship with it. Keep `index.html` together with `css/` and `js/`, then open `index.html` in a browser.

## Technology

HTML · CSS · JavaScript · WebGL · three.js · glTF · Cloudflare

<details>
<summary><b>Project files</b></summary>

| File | Contents |
|---|---|
| `index.html` | Page layout and credits |
| `css/style.css` · `css/fonts.css` | Styles; IBM Plex Sans embedded for offline use |
| `js/app.js` | Views, player, stage list and settings |
| `js/scene.js` | The 3D scene, camera and animation of every stage |
| `js/models/` | `layout.js` (sizes, colours, helpers) and `parts.js` (membranes, molecules, binding pocket, mitochondria) |
| `js/data/lesson.js` · `js/data/labels.js` | Lesson text and captions; callout labels |
| `js/data/models.js` | The lipid, receptor and neuron models, embedded |
| `js/vendor/three.min.js` | three.js r188 with the glTF loader and orbit controls |
| `assets/` | Banner and screenshots |
| `artifacts/` · `lib/` · `scripts/` | The earlier 2D version, built with React and Vite, and its workspace |

</details>

## Credits

| Contributor | Role |
|---|---|
| Aditya Sai Prasad, M.Sc Agri Entomology (ASRB NET) | Concept and Science |
| Anthropic Claude Opus 5.6 | Development |
| OpenAI Astra 6 | Image Generation |
| Perplexity Sonar 2 | Scientific Reasoning |

<details>
<summary><b>3D models</b></summary>

| Asset | Model | Creator | Licence |
|---|---|---|---|
| Phospholipids | [Cell membrane](https://sketchfab.com/3d-models/cell-membrane-b3564ec834f84397a3188edab5e5acd9) | [Lukas Ded](https://sketchfab.com/Lukas82) | CC BY 4.0 |
| Receptor | [Receptor in the membrane](https://sketchfab.com/3d-models/receptor-in-the-membrane-062973c1c7b741bfb96e1d86660b7da8) | [SourLobster5747](https://sketchfab.com/SourLobster5747) | CC BY 4.0 |

A single lipid and the receptor were extracted from these models, simplified and recoloured. The neuron, vesicles, channels, enzymes, mitochondria and molecules were made for this project. Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

</details>

<details>
<summary><b>Libraries and fonts</b></summary>

| Component | Licence |
|---|---|
| three.js r188 | MIT |
| IBM Plex Sans | SIL OFL 1.1 |

</details>

## License

Code distributed under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE). 3D models keep their own Creative Commons licences (see Credits).

---

<p align="center"><sub><a href="https://github.com/Entomonyx-Adi/Synaptic-Visualizer">GitHub</a> | Hosted on Cloudflare</sub></p>
