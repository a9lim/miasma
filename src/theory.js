// theory.js — the lattice's thresholds, which the Counts tab reads beside the
// run's own numbers (stats.js): the critical β, the branching threshold and
// the mean-field herd-immunity threshold, each from the rates set in the
// Model tab.
//
// On the lattice each infectious cell meets its six neighbours, and infects a
// given one before it leaves I with chance T (edgeT), so an outbreak in fresh
// hosts is bond percolation on the triangular lattice, the hex cells'
// adjacency graph: it spreads without end only past T = 2 sin(π/18) ≈ 0.347.
// A chain read as a branching process, each case meeting five fresh
// neighbours, has mean size 1 + 6T/(1 − 5T), which diverges at T = 0.2; on
// the lattice a chain stays a finite percolation cluster between the two.

// Bond percolation threshold of the triangular lattice.
export const P_C = 2 * Math.sin(Math.PI / 18);
// Where the branching process's mean chain size diverges.
export const T_BRANCH = 0.2;

/** Chance an infectious cell infects a given neighbour before leaving I (geometric stay). */
export function edgeT(beta, exit) {
    return 1 - exit * (1 - beta) / (1 - (1 - exit) * (1 - beta));
}

/** β at which edgeT reaches `T`, for exit rate `exit`. */
export function betaFor(T, exit) {
    let lo = 0, hi = 1;
    for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (edgeT(m, exit) < T) lo = m; else hi = m; }
    return lo;
}

/** β at which edgeT reaches the percolation threshold, for exit rate `exit`. */
export function criticalBeta(exit) {
    return betaFor(P_C, exit);
}

/** 1 − 1/R₀ with R₀ = 6·T, the mean-field herd-immunity threshold (0 below R₀ = 1). */
export function meanFieldHerd(P) {
    return Math.max(0, 1 - 1 / (6 * edgeT(P.beta, P.gamma + P.mu)));
}
