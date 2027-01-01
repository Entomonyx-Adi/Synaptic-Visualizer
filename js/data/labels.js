/* Synaptic Visualizer · Callout labels for the synapse view, with the stages they appear in */
'use strict';

const SYN_LABELS = [
  { text: 'Axon terminal', side: 'L', at: V(-2.7, 6.2, -0.6), stages: [1, 2], color: '#a5b4fc' },
  { text: 'Mitochondrion', side: 'R', at: V(2.3, 5.2, -0.9), stages: [1], color: '#fdba74' },
  { text: 'Synaptic vesicle', side: 'L', at: V(-3.6, 1.7, 0), stages: [1, 3], color: '#a5b4fc' },
  { text: 'Presynaptic membrane', side: 'R', at: V(4.9, 0.3, 0), stages: [1, 4], color: '#c7d2fe' },
  { text: 'Synaptic cleft', side: 'L', at: V(-4.4, -1.9, 0), stages: [1, 4], color: '#cbd5e1' },
  { text: 'Receptor', side: 'R', at: V(3.7, -2.9, 0), stages: [1, 4], color: '#d9f07a' },
  { text: 'Postsynaptic neuron', side: 'L', at: V(-4.2, -5.6, -0.2), stages: [1], color: '#6ee7b7' },
  { text: 'Action potential', side: 'R', at: V(1.6, 7, 0), stages: [2], color: '#fbbf24', from: 0.55 },
  { text: 'Calcium channel', side: 'R', at: V(2.7, 0, 0), stages: [2, 3], color: '#c4b5fd' },
  { text: 'Ca²⁺ ions', side: 'L', at: V(-2.7, -0.9, 0), stages: [3], color: '#6ee7b7' },
  { text: 'Fusion pore', side: 'L', at: V(-3.6, 0.15, 0.1), stages: [4], color: '#a5b4fc', from: 0.3 },
  { text: 'Acetylcholine (ACh)', side: 'R', at: V(1.8, -1.5, 0), stages: [4], color: '#dbe7ff', from: 0.45 },
  // close-up
  { text: 'Acetylcholine (ACh)', side: 'L', at: V(-0.37, -1.78, 0.2), stages: [5], color: '#dbe7ff', from: 0.15, to: 0.3, blocked: false },
  { text: 'Binding pocket', side: 'R', at: V(0.36, -2.4, 0), stages: [5], color: '#d9f07a', from: 0.12, to: 0.4, blocked: false },
  { text: 'Shapes match', side: 'L', at: V(-0.4, -2.35, 0), stages: [5], color: '#dbe7ff', from: 0.34, to: 0.64, blocked: false },
  { text: 'Channel opens', side: 'R', at: V(0.25, -3.4, -0.1), stages: [5], color: '#f9a8d4', from: 0.43, to: 0.64, blocked: false },
  { text: 'Blocker in the pocket', side: 'L', at: V(-0.36, -2.25, 0.05), stages: [5], color: '#fca5a5', from: 0.1, to: 0.64, blocked: true },
  { text: 'ACh cannot bind', side: 'R', at: V(0.36, -1.7, 0.2), stages: [5], color: '#dbe7ff', from: 0.28, to: 0.64, blocked: true },
  // wide view
  { text: 'ACh bound', side: 'L', at: V(-2.14, -2.32, -0.2), stages: [5], color: '#dbe7ff', from: 0.7, blocked: false },
  { text: 'Open receptor', side: 'R', at: V(3.9, -3.3, 0), stages: [5], color: '#f9a8d4', from: 0.7, blocked: false },
  { text: 'Na⁺ ions enter', side: 'L', at: V(-1.8, -5.1, 0), stages: [5], color: '#fcd34d', from: 0.7, blocked: false },
  { text: 'New signal', side: 'R', at: V(3.6, -6.2, -0.3), stages: [5], color: '#fcd34d', from: 0.84, blocked: false },
  { text: 'Blocker', side: 'L', at: V(-3.94, -2.3, -0.1), stages: [5], color: '#fca5a5', from: 0.7, blocked: true },
  { text: 'Receptor stays shut', side: 'R', at: V(3.8, -3.3, 0), stages: [5], color: '#d9f07a', from: 0.7, blocked: true },
  { text: 'Choline transporter', side: 'L', at: V(-4.55, 0.1, 0.1), stages: [6], color: '#fdba74' },
  { text: 'Acetylcholinesterase', side: 'R', at: V(2.7, -2.6, 0), stages: [6], color: '#e2e8f0' },
  { text: 'Vesicle refills', side: 'R', at: V(1.8, 1.5, 0), stages: [6], color: '#a5b4fc', from: 0.7 },
];
