// presets.js — the two worlds, and the strip that runs them.
//
// Miasma opens on one of two worlds, as World has two (a9, 2026-12-30). The
// population is the sandbox tuned once: every mechanic runs at once
// (demography, seasons, strain drift, the reservoir, hospitals, quarantine
// and the vaccine's rollout), and the visitor's verbs are the brushes and the
// Model tab. The tissue is Immunoediting's H&E section as 2.1 built it, with
// its one knob. The five other experiments 2.1 built (Threshold, Herd
// immunity, Antigenic drift, Spillover, Zombie apocalypse) went on
// 2026-12-30, since each preset is tuning and upkeep for as long as the model
// changes; their measured numbers are the Counts tab's thresholds, read
// beside the theory's (theory.js), and their calibrations are in git history
// (`git show 4eb60e9:src/presets.js`).
//
// Each entry is a partial override over DEFAULT_PARAMS + DEFAULT_TOGGLES:
//   key, label   — stable identifier and the strip's name
//   topology     — Topology enum value
//   toggles, params — merged over the defaults; a world sets every key it
//                  relies on and turns off what it doesn't use, because
//                  applyPreset resets to the defaults first
//   knob         — optional { key, label, min, max, step, digits, reset? }:
//                  one slider under the plate; `reset` restarts the run with
//                  the new value (the world must be rebuilt), otherwise it
//                  acts live
//   marks(params) — where the knob's ruler is ticked
//   measure      — which measured sentence the caption carries (caption.js)
//   fadeDays     — the isochrones' horizon, if not FADE_DAYS (isochrones.js)
//   warmup       — days the opening runs before it is shown
//   view         — the view the plate is drawn in when applied (else State)
//
// Calibration: each world was surveyed headlessly across at least ten seeds
// (tools/presets-survey.mjs) on the default 24,031-cell world.

import { Topology } from './config.js';
import { DEFAULT_PARAMS } from './default-params.js';
import { DEFAULT_TOGGLES } from './default-toggles.js';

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
        // A town the disease comes back to every winter. Demography,
        // seasons, antigenic drift, the reservoir and hospitals run at once;
        // latency, carriers, automatic quarantine and the vaccine's rollout
        // wait in the Model tab, since quarantine and vaccination are the
        // brushes' to place, and with the latent pool (a mean stay of 400
        // days) or carriers on, prevalence settled flat at 7–15% with no
        // winter wave. Drift is punctuated as Antigenic drift's was (rare
        // mutations, long steps, no genome noise, which let selection inflate
        // β), so a wave is a few variants rather than a confetti of them, and
        // the rodents carry it for 50 days (animal_gamma 0.02), so the
        // reservoir keeps it from burning out between waves. β 0.12 puts T at
        // 0.53, twice the critical β (0.061) and above it all year. Ten
        // seeds, 1,500 days: all ten take off; the exposed and infectious are
        // 1.7–3.5% of cells on day 200, the first wave peaks near day 350 at
        // 4–7%, and waves recur near days 800 (4–7%) and 1,150 (9–11%) over
        // troughs of 1–2.5% near days 600, 950 and 1,300; 50–90 strains live
        // at the end; 68–85% of the living are recovered or carry maternal
        // immunity; at most 2,500 cells lie dead. The opening shows day 200,
        // a summer trough before the first winter.
        key: 'population',
        label: 'Population',
        topology: Topology.TORUS,
        toggles: { L: false, C: false, vax_rollout: false, auto_quarantine: false },
        params: {
            beta: 0.12, season_amp: 0.3,
            immunity_strength: 0.98, mutation_rate: 0.002, mutation_strength: 0,
            ag_step: 1.2, ag_jump: 0.02, recombination_rate: 0,
            animal_gamma: 0.02
        },
        // a season: each year's wave carries the labels, and last year's lines sink to the floor
        fadeDays: 180,
        warmup: 200
    },
    {
        // Immunoediting, read as an H&E section. An oncovirus spreads
        // through the tissue (β 0.3, mostly latent), integrated provirus
        // occasionally transforms a cell, transformed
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
        key: 'tissue',
        label: 'Tissue',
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
    }
]);

/**
 * Whether the live params and toggles differ from what the world `key` puts
 * in place, leaving out its knob and the vaccine's antigen, which the brushes
 * and the Strains tab move.
 */
export function modelChanged(key, params, toggles) {
    const p = getPreset(key);
    const P = Object.assign({}, DEFAULT_PARAMS, p ? p.params : null);
    const T = Object.assign({}, DEFAULT_TOGGLES, p ? p.toggles : null);
    if (!T.V) T.vax_rollout = false;
    const skip = new Set(['vax_ag_x', 'vax_ag_y', p && p.knob ? p.knob.key : '']);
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
// The worlds are the atlas's plates, numbered in order. Choosing one applies
// it. Built from DOM nodes, without innerHTML.

const NUMERALS = ['I', 'II', 'III', 'IV'];

/** The plate numeral of a world, or null. */
export function plateNumeral(key) {
    const k = PRESETS.findIndex((p) => p.key === key);
    return k < 0 ? null : NUMERALS[k];
}

/**
 * Build the list into `el` (an <ol>). hooks: { onApply(key), onRestore() }.
 * Returns { show(key, changed) } to mark the running plate without applying
 * anything; `changed` says its model has been edited, which offers Restore.
 */
export function buildWorldList(el, hooks) {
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
        b.dataset.preset = key;
        const n = document.createElement('span');
        n.className = 'plate-n';
        n.textContent = numeral || '';
        const t = document.createElement('span');
        t.className = 'plate-title';
        t.textContent = title;
        b.append(n, t);
        b.addEventListener('click', () => {
            if (b.getAttribute('aria-current') === 'true') return;
            if (hooks.onApply) hooks.onApply(key);
        });
        li.appendChild(b);
        el.appendChild(li);
        entries.push(b);
    };
    PRESETS.forEach((p, k) => add(p.key, NUMERALS[k], p.label));

    function show(key, changed) {
        for (const b of entries) {
            const on = b.dataset.preset === key;
            b.setAttribute('aria-current', on ? 'true' : 'false');
            if (on && changed && note.parentNode !== b.parentNode) b.parentNode.appendChild(note);
        }
        if (!changed && note.parentNode) note.parentNode.removeChild(note);
    }
    return { show };
}

// ─── The knob ──────────────────────────────────────────────────────────────
// Beside the figure caption, which measures it: a world's one slider, drawn
// as a ruler ticked where its survey put the regimes. Hidden in a world
// without one.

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
        const p = getPreset(key);
        current = p && p.knob ? p : null;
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
