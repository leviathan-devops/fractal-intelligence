// Aether embedding for kernels/event-bus.
// Aether Agents = circuit nodes. JESL = copper. Tokenflow = current.
export const AETHER_MACHINE = {
  schema: "aether-machine-v1" as const,
  kernel: "event-bus",
  current: "tokenflow",
  copper: "jesl",
  ground: "journal:genesis",
  rails: ["Shell","Fs"],
  nodes: [
    { id: "seed", kind: "gate", role: "comparator", agent: "aether-node" },
    { id: "receipt", kind: "triplet-writer", role: "test-point", agent: "aether-node" },
    { id: "sink", kind: "journal-sink", role: "ground-pad", agent: "aether-node" }
  ],
  traces: [{"from":"seed","to":"receipt","via":"seed"},{"from":"receipt","to":"sink","via":"data"}] as const
} as const
