import { requirePassword } from '../../auth.js';

if (!await requirePassword({ key: 'planlegger', hash: '2a123b24b5b9e172341992531a565c07b8e242e0a0daa2b63656f7c9ca1f32d1', redirectOnCancel: '../' })) {
  throw new Error('auth failed');
}
document.querySelector('main').style.display = 'block';

const modules = {
  sjekkliste: () => import('./sjekkliste.js'),
  budsjett: () => import('./budsjett.js'),
  gjesteliste: () => import('./gjesteliste.js'),
  leverandorer: () => import('./leverandorer.js'),
  program: () => import('./program.js'),
  musikk: () => import('./musikk.js'),
  gaveliste: () => import('./gaveliste-edit.js'),
  bordkart: () => import('./bordkart.js'),
};
const initialized = new Set();

async function activate(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `panel-${name}`));
  if (!initialized.has(name)) {
    initialized.add(name);
    try {
      const mod = await modules[name]();
      const panel = document.getElementById(`panel-${name}`);
      mod.init(panel);
    } catch (err) {
      console.error(`Kunne ikkje laste modul ${name}:`, err);
    }
  }
}

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => activate(tab.dataset.tab));
});
activate('sjekkliste');
