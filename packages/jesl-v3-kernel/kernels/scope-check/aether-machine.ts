// Aether embedding for kernels/scope-check.
// Aether Agents = circuit nodes. JESL = copper. Tokenflow = current.
export const AETHER_MACHINE = {
  schema: "aether-machine-v1" as const,
  kernel: "scope-check",
  current: "tokenflow",
  copper: "jesl",
  ground: "journal:genesis",
  rails: ["Shell","Fs"],
  nodes: [
    { id: "seed", kind: "gate", role: "comparator", agent: "aether-node" },
    { id: "scope", kind: "math-eval", role: "math-eval", agent: "aether-node" },
    { id: "assert-scope", kind: "gate", role: "comparator", agent: "aether-node" },
    { id: "receipt", kind: "triplet-writer", role: "test-point", agent: "aether-node" },
    { id: "sink", kind: "journal-sink", role: "ground-pad", agent: "aether-node" }
  ],
  traces: [{"from":"seed","to":"scope","via":"seed"},{"from":"scope","to":"assert-scope","via":"result"},{"from":"assert-scope","to":"receipt","via":"gate"},{"from":"receipt","to":"sink","via":"data"}] as const
} as const
