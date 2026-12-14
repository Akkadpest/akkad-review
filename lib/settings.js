// Chemicals and team come from /data/*.json (in GitHub, the same for every phone)
// plus changes the admin makes on this device.
import baseChems from '@/data/chemicals.json';
import baseTeam from '@/data/team.json';
import { db } from './db';

export const DEFAULT_PIN = '1234';

function merge(base, local) {
  if (!local) return base.slice();
  const removed = new Set(local.removed || []);
  const map = new Map(base.filter(x => !removed.has(x.id)).map(x => [x.id, x]));
  (local.items || []).forEach(x => map.set(x.id, x));
  return [...map.values()];
}

export async function loadSettings() {
  const [c, t, pin] = await Promise.all([db.get('chemicals'), db.get('team'), db.get('adminPin')]);
  return { chemicals: merge(baseChems, c), team: merge(baseTeam, t), adminPin: pin || DEFAULT_PIN };
}

async function change(key, fn) {
  const cur = (await db.get(key)) || { items: [], removed: [] };
  fn(cur);
  await db.set(key, cur);
}
export const saveItem = (key, item) => change(key, c => {
  c.items = c.items.filter(x => x.id !== item.id).concat(item);
  c.removed = c.removed.filter(id => id !== item.id);
});
export const removeItem = (key, id) => change(key, c => {
  c.items = c.items.filter(x => x.id !== id);
  if (!c.removed.includes(id)) c.removed.push(id);
});
export const setAdminPin = pin => db.set('adminPin', pin);
