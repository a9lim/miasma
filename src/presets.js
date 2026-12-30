// presets.js — six experiments, and the strip that runs them.
//
// Each preset is an experiment rather than coverage, the design 2.1 built
// them to (2026-10-24): one knob, a phenomenon to look for, a number measured
// live in the figure caption (caption.js presetMeasure) and, where theory
// gives one, the predicted number beside it. The ten presets they replaced
// all sat 4–21× above the lattice threshold and read as one ring at different
// speeds. The mechanics the cut presets showed stay reachable from the Model
// tab. A two-scenario sandbox is under discussion (docs/ROADMAP.md).
//
// Each entry is a partial override over DEFAULT_PARAMS + DEFAULT_TOGGLES:
//   key, label   — stable identifier and the strip's name
//   topology     — Topology enum value
//   toggles, params — merged over the defaults; a preset sets every key it
//                  relies on and turns off what its experiment doesn't use,
//                  because applyPreset resets to the defaults first
//   knob         — { key, label, min, max, step, digits, reset? }: the one
//                  slider; `reset` restarts the run with the new value (the
//                  world must be rebuilt), otherwise it acts live
//   marks(params) — where the knob's ruler is ticked: a predicted threshold
//                  where theory gives one, else the regimes the survey found
//   measure      — which measured sentence the caption carries
//   warmup       — days the opening runs before it is shown (opening preset)
//   fadeDays     — the isochrones' fade horizon, if not FADE_DAYS (isochrones.js)
//   view         — the view the plate is drawn in when the preset is applied (else State)
//   seed         — false: no cases placed by hand; the run's own sources start it
//
// Calibration: every preset was surveyed headlessly
// across at least ten seeds (tools/presets-survey.mjs); the numbers below are
// for the default 24,031-cell world (re-surveyed 2026-10-25; the presets were
// first tuned on the 10,621-cell one), and say so where they differ from
// textbook values.

import { Topology } from './config.js';
import { DEFAULT_PARAMS } from './default-params.js';
import { DEFAULT_TOGGLES } from './default-toggles.js';

// ─── The theory the knobs are marked with ─────────────────────────────────
// Bond percolation threshold of the triangular lattice, the hex cells'
// adjacency graph.
const P_C = 2 * Math.sin(Math.PI / 18);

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

/** 1 − 1/R₀ with R₀ = 6·T, the mean-field herd-immunity threshold. */
export function meanFieldHerd(P) {
    return 1 - 1 / (6 * edgeT(P.beta, P.gamma + P.mu));
}

// Everything secondary off: the textbook core, which presets then extend.
const QUIET_TOGGLES = Object.freeze({
    V: false, M: false, Z: false, L: false, C: false, F: false,
    vax_rollout: false, auto_hospital: false, auto_quarantine: false
});
const NO_ANIMALS = Object.freeze({ animal_density: 0, spillover_rate: 0, reverse_spillover_rate: 0 });
const NO_DEMOGRAPHY = Object.freeze({
    birth_rate: 0, mortality_baseline: 0, mortality_age_max: 0,
    health_degrade_per_tick: 0, health_mortality_mult: 1,
    age_susceptibility_mult: 1, age_severity_mult: 1
});
const NO_EVOLUTION = Object.freeze({ mutation_rate: 0, ag_step: 0, ag_jump: 0, recombination_rate: 0 });

export const PRESETS = Object.freeze([
    {
        // From the opening's two 7-cell seeds, final size jumps from about 2%
        // to 85% between β 0.060 and 0.080 (2% at 0.060, 7% at 0.065, 20% at
        // 0.070, where 6 of 10 seeds take off, 85% at 0.080, where all 10
        // do). At β 0.11 (T ≈ 0.50, 1.8× critical) the front stays ragged
        // and holed, reaches the world's edge in about 190 days and fills 97%
        // of cells; the opening shows it at day 300, about 30% reached.
        key: 'threshold',
        label: 'Threshold',
        topology: Topology.TORUS,
        toggles: { ...QUIET_TOGGLES },
        params: {
            beta: 0.11, sigma: 0.25, gamma: 0.12, mu: 0.003,
            immunity_strength: 1, season_amp: 0, vax_coverage: 0,
            ...NO_EVOLUTION, ...NO_DEMOGRAPHY, ...NO_ANIMALS
        },
        knob: { key: 'beta', label: 'β', min: 0.04, max: 0.3, step: 0.005, digits: 3 },
        marks: (P) => [{ at: criticalBeta(P.gamma + P.mu), label: 'critical' }],
        measure: 'threshold',
        warmup: 300
    },
    {
        // Random coverage at efficacy 1: from the opening seeds the wave
        // fills 92% of the unvaccinated at coverage 0.44, 66% at 0.48, 10% at
        // 0.50, 3% at 0.52 and 2% at 0.55 (medians of ten seeds; on the
        // 10,621-cell world, more finite, 92, 73, 39, 15 and 5%), against the
        // mean-field threshold 1 − 1/R0 ≈ 82%.
        key: 'herd-immunity',
        label: 'Herd immunity',
        topology: Topology.TORUS,
        toggles: { ...QUIET_TOGGLES, V: true },
        params: {
            beta: 0.55, sigma: 0.16, gamma: 0.07, mu: 0.018,
            vax_efficacy: 1, immunity_strength: 1, vax_coverage: 0.48, season_amp: 0,
            ...NO_EVOLUTION, ...NO_DEMOGRAPHY, ...NO_ANIMALS
        },
        knob: { key: 'vax_coverage', label: 'Coverage', min: 0, max: 0.9, step: 0.01, digits: 2, reset: true },
        marks: (P) => [{ at: 0.5, label: 'lattice' }, { at: meanFieldHerd(P), label: '1 − 1/R₀' }],
        measure: 'herd'
    },
    {
        // Drawn in the Strain view (the trunk on the map) with the isochrones
        // fading over a season. Twenty seeds, 3,000 days on the 10,621-cell world: no extinctions,
        // waves locked to the 365-day season (peaks 358 days apart, troughs
        // at 12% of the peaks), mean prevalence 8.6%, peaks 19%; on the
        // 24,031-cell world ten seeds never end either and peak at 19%. A low mutation rate keeps
        // each wave to a few variants, so the strain view shows coherent
        // sectors rather than confetti. Evolution is antigenic only: no
        // genome noise, no recombination, which would otherwise let
        // selection inflate β. Births and deaths run at their defaults to
        // recruit susceptibles.
        key: 'antigenic-drift',
        label: 'Antigenic drift',
        topology: Topology.TORUS,
        toggles: { ...QUIET_TOGGLES },
        params: {
            beta: 0.18, sigma: 0.5, gamma: 0.25, mu: 0.003,
            immunity_strength: 0.98, mutation_rate: 0.002, mutation_strength: 0,
            ag_step: 1.2, ag_jump: 0.02, recombination_rate: 0,
            season_amp: 0.3, vax_coverage: 0,
            ...NO_ANIMALS
        },
        knob: { key: 'ag_step', label: 'Antigenic step', min: 0, max: 1.5, step: 0.05, digits: 2 },
        // a season: each year's wave carries the labels, and last year's lines sink to the floor
        fadeDays: 180,
        view: 'strain',
        // one antigenic unit: a step that long meets 1/e of the immunity to its parent
        marks: () => [{ at: 1, label: '1 AU' }],
        measure: 'drift'
    },
    {
        // Emergence: every human chain starts at a spillover from the rodents
        // (no case is placed by hand) and the knob is human β. The rodents
        // carry the infection chronically (recovery 0.01 a day, old age at
        // 800 days, a mean life of about 415), 5% of them infected at the
        // start, and about 20% stay infected. Spillover is rare (0.001) so
        // most people are naive when a chain starts: at 0.02 the reservoir
        // alone immunizes 40–60% of people, and no β up to 0.1 lets chains
        // grow past about 2.4 cases on average. Ten seeds, 3,000 days, the
        // mean size of chains closed in the first year and after day 1,000:
        // β 0.02 3.2 and 2.8; 0.03 (the default, T ≈ 0.25) 5.6 and 4.2, with
        // human Re 0.77 and 24% of human cases from the reservoir; 0.04 8.9
        // and 5.6; 0.05 12.6 and 6.9; 0.06 15.6 and 8.2; 0.08 20.2 and 10.4,
        // Re 0.91, 10%. The branching process's mean diverges at β 0.023
        // (T = 0.2); on the lattice chains stay finite through it, lengthen
        // most steeply between 0.04 and 0.05, about the percolation threshold
        // (0.048), and past it no one chain takes over: the reservoir starts
        // new chains everywhere, so they tile the world, each finite.
        key: 'spillover',
        label: 'Spillover',
        topology: Topology.PLANE,
        view: 'descent',
        seed: false,
        toggles: { ...QUIET_TOGGLES },
        params: {
            beta: 0.03, sigma: 0.15, gamma: 0.07, mu: 0.025,
            immunity_strength: 1, ...NO_EVOLUTION, season_amp: 0, vax_coverage: 0,
            animal_density: 0.35, animal_seed: 0.05,
            animal_beta: 0.08, animal_gamma: 0.01, animal_mu: 0.002, animal_max_age: 800,
            animal_d_disposal: 0.05,
            spillover_rate: 0.001, reverse_spillover_rate: 0.001
        },
        knob: { key: 'beta', label: 'β', min: 0, max: 0.12, step: 0.002, digits: 3 },
        // a chain is a branching process whose cases each meet five fresh
        // neighbours: its mean size 1 + 6T/(1 − 5T) diverges at T = 0.2; on
        // the lattice a chain in fresh hosts is a percolation cluster, finite
        // until T reaches the threshold Plate I marks
        marks: (P) => [{ at: betaFor(0.2, P.gamma + P.mu), label: 'branching', align: 'end' }, { at: criticalBeta(P.gamma + P.mu), label: 'lattice', align: 'start' }],
        measure: 'spillover'
    },
    {
        // An oncovirus spreads through the tissue (β 0.3, mostly latent),
        // integrated provirus occasionally transforms a cell, transformed
        // clones grow by contact, and surveillance kills them where they
        // touch healthy tissue (z_die_fighting rolls per encounter, so a
        // tumour's interior is shielded). Necrotic cells clear and tissue
        // regrows into the gaps. Ten seeds, 3,000 days: surveillance 0.25
        // escapes (5,400 transformed cells by day 1,000, 6,800 by 3,000), 0.29
        // holds (about 850 by day 1,000, 1,700 by 3,000, turning over), 0.32
        // or more shrinks it (at 0.35, 47 cells by day 1,000 and 30 by
        // 3,000). Each transformation founds a clone (descent.js); the most
        // cells one clone holds at the end are 361 at 0.25, 120 at 0.29, 15
        // at 0.32 and 8 at 0.35. At 0.29 the sizes of the clones surveillance
        // clears fall as s^−1.49 over sizes 2–512 (four seeds, 4,753 clones),
        // the critical branching process's −3/2: the setting where the tumour
        // holds sits near the critical point (new transformations feed clones
        // in, so holding does not force it there). At 0.32 the slope is
        // −1.88, at 0.35 −2.03, and at 0.25 hardly any clone is cleared.
        key: 'immunoediting',
        label: 'Immunoediting',
        topology: Topology.TORUS,
        toggles: { ...QUIET_TOGGLES, Z: true, L: true },
        params: {
            beta: 0.3, sigma: 0.2, gamma: 0.03, mu: 0.001,
            l_seed: 0.3, l_reactivate: 0.0001, l_transform: 0.0003,
            dz_dead: 0, dz_alive: 0,
            z_convert_unopposed: 0.3, z_fight_kill: 0, z_fight_infect: 0, z_fight_expose: 0,
            z_die_fighting: 0.29, z_die_natural: 0, z_exhaust_threshold: 5, z_exhaust: 0.05,
            d_disposal: 0.01, birth_rate: 0.03, birth_threshold: 2,
            mortality_baseline: 0, mortality_age_max: 0,
            health_degrade_per_tick: 0, health_mortality_mult: 1,
            age_susceptibility_mult: 1, age_severity_mult: 1,
            immunity_strength: 1, ...NO_EVOLUTION, season_amp: 0, vax_coverage: 0,
            ...NO_ANIMALS
        },
        knob: { key: 'z_die_fighting', label: 'Surveillance', min: 0, max: 0.5, step: 0.005, digits: 3 },
        marks: () => [{ at: 0.25, label: 'escapes', align: 'end' }, { at: 0.32, label: 'shrinks', align: 'start' }],
        measure: 'immunoediting'
    },
    {
        // Corpses of the infected rise (F → Z); every encounter between a
        // zombie and the living resolves as a kill, an infecting kill, an
        // exposure or a conversion, and the zombie dies in the fight with
        // chance `z_die_fighting`. The living breed back into cleared
        // ground. Ten seeds, 3,000 days: fight-back 0.03 is overrun (the
        // living about 450 by day 1,000 and 140 by 3,000, and half the runs
        // end with nobody left), 0.06 holds a standoff (about 3,300 zombies
        // against 1,600–1,800 living, and none of ten burns out), and the
        // living gain ground as it rises (0.10: about 2,100 against 3,200).
        key: 'zombie-apocalypse',
        label: 'Zombie apocalypse',
        topology: Topology.PLANE,
        toggles: { ...QUIET_TOGGLES, Z: true, F: true },
        params: {
            beta: 0.30, sigma: 0.18, gamma: 0.07, mu: 0.025,
            f_decay: 0.04, f_transmit_mult: 0.5, d_disposal: 0.05,
            dz_dead: 0.05, dz_alive: 0.001,
            z_convert_unopposed: 0.05, z_fight_kill: 0.20, z_fight_infect: 0.30, z_fight_expose: 0.05,
            z_die_fighting: 0.06, z_die_natural: 0.007, z_exhaust_threshold: 5, z_exhaust: 0.04,
            l_transform: 0,
            birth_rate: 0.1, birth_threshold: 2,
            mortality_baseline: 0, mortality_age_max: 0,
            health_degrade_per_tick: 0, health_mortality_mult: 1,
            age_susceptibility_mult: 1, age_severity_mult: 1,
            immunity_strength: 0.9, ...NO_EVOLUTION, season_amp: 0, vax_coverage: 0,
            ...NO_ANIMALS
        },
        knob: { key: 'z_die_fighting', label: 'Fight-back', min: 0, max: 0.2, step: 0.005, digits: 3 },
        marks: () => [{ at: 0.03, label: 'overrun' }, { at: 0.10, label: 'upper hand' }],
        measure: 'zombie'
    }
]);

/**
 * Whether the live params and toggles differ from what the preset `key` (or,
 * for null, the sandbox) puts in place, leaving out its knob and the
 * vaccine's antigen, which the experiment itself moves.
 */
export function modelChanged(key, params, toggles) {
    const p = getPreset(key);
    const P = Object.assign({}, DEFAULT_PARAMS, p ? p.params : null);
    const T = Object.assign({}, DEFAULT_TOGGLES, p ? p.toggles : null);
    if (!T.V) T.vax_rollout = false;
    const skip = new Set(['vax_ag_x', 'vax_ag_y', p ? p.knob.key : '']);
    for (const k in P) if (!skip.has(k) && Math.abs((params[k] || 0) - (P[k] || 0)) > 1e-9) return true;
    for (const k in T) if (k !== 'animalDisplay' && !!toggles[k] !== !!T[k]) return true;
    return false;
}

/** Look up a preset by its `key`. Returns null when missing. */
export function getPreset(key) {
    for (const p of PRESETS) if (p.key === key) return p;
    return null;
}

/**
 * Apply a preset to live mutable state. Mutates params, toggles, and sim
 * in place — the run loop and UI panels keep their existing references.
 * The caller rebuilds the world (main.js applyScene), which copies the
 * params into strain α's genome.
 *
 * @param {Object} preset — an entry from PRESETS (or a preset-shaped object)
 * @param {Object} params — live params object (mutated in place)
 * @param {Object} toggles — live toggles object (mutated in place)
 * @param {Object} sim — sim state (sim.topology is set; sim.tick is not touched)
 * @returns {boolean} true if applied
 */
export function applyPreset(preset, params, toggles, sim) {
    if (!preset || !params || !toggles || !sim) return false;
    for (const k in DEFAULT_PARAMS) params[k] = DEFAULT_PARAMS[k];
    for (const k in DEFAULT_TOGGLES) toggles[k] = DEFAULT_TOGGLES[k];
    if (preset.params) for (const k in preset.params) params[k] = preset.params[k];
    if (preset.toggles) for (const k in preset.toggles) toggles[k] = preset.toggles[k];
    if (!toggles.V) toggles.vax_rollout = false;
    if (typeof preset.topology === 'number') sim.topology = preset.topology;
    return true;
}

// ─── The list of plates ────────────────────────────────────────────────────
// The experiments are the atlas's plates, numbered in order; the sandbox
// closes the list unnumbered. Choosing one applies it. Built from DOM nodes,
// without innerHTML.

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** The plate numeral of a preset, or null (the sandbox). */
export function plateNumeral(key) {
    const k = PRESETS.findIndex((p) => p.key === key);
    return k < 0 ? null : NUMERALS[k];
}

/**
 * Build the list into `el` (an <ol>). hooks: { onApply(key), onRestore() }.
 * Returns { show(key, changed) } to mark the running plate without applying
 * anything; `changed` says its model has been edited, which offers Restore.
 */
export function buildExperimentList(el, hooks) {
    if (!el) return { show() {} };
    while (el.firstChild) el.removeChild(el.firstChild);
    const entries = [];
    const note = document.createElement('p');
    note.className = 'plate-changed';
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'text-btn';
    restore.textContent = 'Restore';
    restore.addEventListener('click', () => { if (hooks.onRestore) hooks.onRestore(); });
    note.append(restore);
    const add = (key, numeral, title) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'plate-entry';
        b.dataset.preset = key || '';
        const n = document.createElement('span');
        n.className = 'plate-n';
        n.textContent = numeral || '';
        const t = document.createElement('span');
        t.className = 'plate-title';
        t.textContent = title;
        b.append(n, t);
        b.addEventListener('click', () => {
            if (b.getAttribute('aria-current') === 'true') return;
            if (hooks.onApply) hooks.onApply(key || null);
        });
        li.appendChild(b);
        el.appendChild(li);
        entries.push(b);
    };
    PRESETS.forEach((p, k) => add(p.key, NUMERALS[k], p.label));
    add(null, '', 'Sandbox');

    function show(key, changed) {
        for (const b of entries) {
            const on = b.dataset.preset === (key || '');
            b.setAttribute('aria-current', on ? 'true' : 'false');
            if (on && changed && note.parentNode !== b.parentNode) b.parentNode.appendChild(note);
        }
        if (!changed && note.parentNode) note.parentNode.removeChild(note);
    }
    return { show };
}

// ─── The knob ──────────────────────────────────────────────────────────────
// Beside the figure caption, which measures it: the running experiment's one
// slider, drawn as a ruler ticked where theory (or the survey) puts its
// thresholds. Hidden in the sandbox.

/**
 * Build the knob into `el`. hooks: { onKnob(key, value, knob) }. Returns
 * { show(key, params) }.
 */
export function buildKnob(el, hooks) {
    if (!el) return { show() {} };
    while (el.firstChild) el.removeChild(el.firstChild);
    const label = document.createElement('label');
    label.className = 'knob-label';
    const ruler = document.createElement('div');
    ruler.className = 'knob-ruler';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'knob-slider';
    slider.id = 'knob-slider';
    label.htmlFor = slider.id;
    const marks = document.createElement('div');
    marks.className = 'knob-marks';
    marks.setAttribute('aria-hidden', 'true');
    ruler.append(slider, marks);
    const value = document.createElement('output');
    value.className = 'knob-value';
    value.htmlFor = slider.id;
    el.append(label, ruler, value);

    let current = null;
    const fmt = (v) => (current ? Number(v).toFixed(current.knob.digits) : '');
    const fill = () => {
        const k = current.knob;
        slider.style.setProperty('--fill', ((slider.value - k.min) / (k.max - k.min) * 100) + '%');
    };
    slider.addEventListener('input', () => {
        if (!current) return;
        value.textContent = fmt(slider.value);
        fill();
        if (!current.knob.reset && hooks.onKnob) hooks.onKnob(current.knob.key, parseFloat(slider.value), current.knob);
    });
    slider.addEventListener('change', () => {
        if (current && current.knob.reset && hooks.onKnob) hooks.onKnob(current.knob.key, parseFloat(slider.value), current.knob);
    });

    function show(key, params) {
        current = getPreset(key);
        el.hidden = !current;
        if (!current) return;
        const k = current.knob;
        label.textContent = k.label;
        slider.min = String(k.min); slider.max = String(k.max); slider.step = String(k.step);
        slider.value = String(params[k.key]);
        slider.setAttribute('aria-label', k.label);
        value.textContent = fmt(params[k.key]);
        fill();
        while (marks.firstChild) marks.removeChild(marks.firstChild);
        const list = current.marks ? current.marks(params) : [];
        for (const m of list) {
            if (!(m.at >= k.min && m.at <= k.max)) continue;
            const tick = document.createElement('span');
            tick.className = 'knob-mark' + (m.align ? ' knob-mark-' + m.align : '');
            tick.style.setProperty('--at', ((m.at - k.min) / (k.max - k.min)).toFixed(4));
            const em = document.createElement('em');
            em.textContent = m.label;
            tick.appendChild(em);
            marks.appendChild(tick);
        }
        el.title = list.length ? list.map((m) => `${m.label}: ${Number(m.at).toFixed(k.digits)}`).join('; ') : '';
    }
    return { show };
}
