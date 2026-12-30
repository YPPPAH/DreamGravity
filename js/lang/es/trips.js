// Spanish: expeditions: the signpost, sending cards out, what comes back.
// Glossary: js/lang/es/core.js (expedición, cuadrilla: a loadout, grupo: the squad).
export const FILES = ['js/ui/screens/expeditions.js', 'js/game/expeditions.js'];
export const OPS = ['startExpedition', 'claimExpedition'];
export const STRICT = true;

/** Texts the scanner finds that are code (class names, css), or stay as they are. */
export const KEEP = [
    'unknown expedition: {}',       // (a code error: a length of trip that does not exist, never met in play)
];

export default {
    // (before their level: js/game/ops.js startExpedition)
    'Expeditions open at level {n}.': 'Las expediciones abren en el nivel {n}.',
    // ---- what the moves say (js/game/ops.js)
    'There is no such expedition.': 'Esa expedición no existe.',
    'All your expeditions are out. Wait for one to come back.': 'Todas tus expediciones están fuera. Espera a que vuelva una.',
    'Choose at least one creature to send.': 'Elige al menos una criatura para enviar.',
    'An expedition takes {n} creatures at most.': 'Una expedición lleva {n} criaturas como máximo.',
    'Creatures in your squad cannot go. Take them out first.': 'Las criaturas de tu grupo no pueden ir. Sácalas primero.',
    'That creature is already out on an expedition.': 'Esa criatura ya está en una expedición.',
    'That expedition is not back yet.': 'Esa expedición aún no ha vuelto.',

    // ---- the signpost (js/ui/screens/expeditions.js)
    'Back from {n} expeditions': 'De vuelta de {n} expediciones',
    'Back from the expedition': 'De vuelta de la expedición',
    'Send again ({n})': 'Reenviar ({n})',
    'Send again': 'Reenviar',
    'Send': 'Enviar',
    '1 of Loadout {n} cannot go now (in your squad or out).': '1 de la Cuadrilla {n} no puede ir ahora (está en tu grupo o fuera).',
    '{n} of Loadout {n2} cannot go now (in your squad or out).': '{n} de la Cuadrilla {n2} no pueden ir ahora (están en tu grupo o fuera).',
    '{n} of {n2} out': '{n} de {n2} fuera',
    'Collect all ({n})': 'Recoger todo ({n})',
    'How long': 'Duración',
    'All {n} expeditions are out: a loadout can go when one is back.': 'Las {n} expediciones están fuera: una cuadrilla podrá ir cuando vuelva una.',
    'The chance of a Rare item, for each creature chosen': 'La probabilidad de una carta Rara, por cada criatura elegida',
    'trip::Rare {odds}': 'Rara {odds}',
    'trip::{time} left': 'quedan {time}',
    'trip::{time} · ': '{time} · ',
    // a length's chip: its first word alone on a phone (T.expedition.tiers: Short Expedition, Long Trek, Far Journey)
    'trip::Short': 'Corta',
    'trip::Expedition': 'expedición',
    'trip::Long': 'Larga',
    'trip::Trek': 'travesía',
    'trip::Far': 'Lejano',
    'trip::Journey': 'viaje',
};
