// Loads Rapier from Gravity from Touch's node_modules (Active Sensing has no packages of its own).
import RAPIER from '../../gravity-from-touch/node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs';
let ready = null;
export async function loadRapier() { if (!ready) ready = RAPIER.init().then(() => RAPIER); return ready; }
