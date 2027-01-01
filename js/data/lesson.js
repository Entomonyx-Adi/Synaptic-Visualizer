/* Synaptic Visualizer · All lesson text. Edit wording here.
   ms is how long a stage lasts at 1x speed, in milliseconds. */
'use strict';

const STAGES = [
  { id: 1, name: 'Resting State', role: 'Vesicles ready', color: '#818cf8', ms: 8000,
    desc: 'The neuron is at rest. Tiny sacs called synaptic vesicles are lined up at the end of the axon. They are filled with a chemical messenger (neurotransmitter) called acetylcholine, or ACh. The calcium channels are shut.' },
  { id: 2, name: 'Action Potential', role: 'Signal arrives', color: '#fbbf24', ms: 18000,
    desc: 'An electrical signal called an action potential travels down the axon, jumping from one node of Ranvier to the next, until it reaches the axon terminal. This is what scientists mean when they say a neuron is "firing".' },
  { id: 3, name: 'Calcium Ions Enter', role: 'Ca²⁺ rushes in', color: '#34d399', ms: 14000,
    desc: 'The electrical signal opens special gates called calcium ion channels in the terminal membrane. Calcium ions (Ca²⁺) rush in from outside and trigger the vesicles to join with the membrane.' },
  { id: 4, name: 'Neurotransmitters Released', role: 'ACh released', color: '#60a5fa', ms: 15000,
    desc: 'The vesicles fuse with the presynaptic membrane and open, releasing acetylcholine (ACh) into the synaptic cleft. The molecules drift across this tiny fluid-filled gap.' },
  { id: 5, name: 'Receptor Binding', role: 'ACh opens receptors', color: '#f472b6', ms: 24000,
    desc: 'Each receptor has two pockets that match the shape of ACh, so ACh fits like a key in a lock. When both are filled, the receptor changes shape and opens, and sodium ions (Na⁺) flow in. If enough enter, a new electrical signal starts in the postsynaptic neuron.' },
  { id: 6, name: 'Clearing and Recycling', role: 'ACh removed', color: '#fb923c', ms: 18000,
    desc: 'The signal must be switched off. ACh leaves the receptors, which shut. The enzyme acetylcholinesterase splits ACh into choline and acetate. Choline is carried back into the sending neuron to make new ACh, and the vesicles re-form and refill.' },
];
const BLOCKED_DESC = 'The blocker has a charged end like the one on ACh, so it fits into the pocket, but it does not open the receptor. ACh is released as usual but has nowhere to bind, so no sodium enters and the signal stops here. The arrow poison curare works this way.';
/** Short captions shown on the picture: [from this point in the stage, text]. */
const CAPTIONS = [
  [[0, 'At rest: vesicles ready, channels shut']],
  [[0, 'The signal crosses the cell body'], [0.12, 'It jumps from node to node along the axon'], [0.34, 'It reaches the axon terminal'], [0.55, 'The signal spreads down the terminal']],
  [[0, 'Calcium channels open'], [0.25, 'Ca²⁺ ions rush in'], [0.6, 'Ca²⁺ draws vesicles to the membrane']],
  [[0, 'Vesicles touch the membrane'], [0.14, 'Vesicles fuse and a pore opens'], [0.34, 'Acetylcholine pours into the cleft'], [0.72, 'It drifts across the cleft']],
  [[0, 'ACh reaches the receptors'], [0.1, 'ACh matches the shape of the pocket'], [0.27, 'ACh binds, like a key in a lock'], [0.4, 'The receptor changes shape and opens'], [0.52, 'Na⁺ ions flow in'], [0.76, 'A new signal starts']],
  [[0, 'ACh leaves and the receptors shut'], [0.2, 'The enzyme splits ACh in two'], [0.48, 'Choline is taken back up'], [0.84, 'Vesicles refill with new ACh']],
];
const BLOCKED_CAPTIONS = [[0, 'Blockers already fill the pockets'], [0.28, 'ACh has no free pocket'], [0.5, 'The receptor stays shut'], [0.72, 'No Na⁺ enters, so no new signal']];
const PARTS = [
  { name: 'Dendrites', role: 'Receive signals', color: '#f0a897', desc: 'Branches that pick up signals from other neurons. Their tiny spines give more room for synapses.' },
  { name: 'Cell body (soma)', role: 'Adds signals up', color: '#d9796c', desc: 'Keeps the cell alive and adds up the incoming signals. If they are strong enough, the axon fires.' },
  { name: 'Nucleus', role: 'Control centre', color: '#9b7be0', desc: 'Holds the DNA, with the instructions for making proteins, including receptors and enzymes.' },
  { name: 'Myelin sheath', role: 'Insulates', color: '#e6dfc8', desc: 'A fatty wrapping around the axon, made by Schwann cells in our nerves. It makes the signal travel much faster.' },
  { name: 'Node of Ranvier', role: 'Boosts the signal', color: '#f2c14e', desc: 'A small gap in the myelin. The signal is renewed here, so it seems to jump from node to node.' },
  { name: 'Axon terminals', role: 'Pass the signal on', color: '#8ea2ff', desc: 'The ends of the axon. Each swollen tip forms a synapse with the next cell. This is where the Synapse view zooms in.' },
];
const NEURON_CAPTIONS = [[0, 'Press play to send a signal'], [0.005, 'Dendrites receive the signal'], [0.1, 'The cell body passes it to the axon'], [0.29, 'It jumps from node to node'], [0.76, 'It reaches the axon terminals'], [1, 'Next, the signal must cross a synapse']];
