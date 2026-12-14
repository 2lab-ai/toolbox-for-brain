export const minutes = [5, 10, 15, 30, 60];
export const filters = ['shorts', 'home', 'related', 'comments'];
export const limit = 500;

export function domain(input) {
  if (typeof input !== 'string') throw Error('invalid');
  const raw = input.trim().replace(/^\*\./, '');
  if (!raw || /[\s\\*]/.test(raw) || /^[/?#]/.test(raw)) throw Error('invalid');
  const u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
  const h = u.hostname.replace(/\.$/, '').replace(/^www\./, '');
  if (u.username || u.password || h.length > 253 || (!h.includes('.') && h !== 'localhost') ||
      !h.split('.').every(s => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s))) throw Error('invalid');
  return h;
}

export function normalize(input) {
  const host = domain(input.host);
  const {mode, days, start, end} = input;
  if (['strict', 'timed'].includes(mode)) return {host, mode};
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (mode !== 'schedule' || !Array.isArray(days) || !days.length ||
      !days.every(d => Number.isInteger(d) && d >= 0 && d < 7) ||
      typeof start !== 'string' || typeof end !== 'string' ||
      !time.test(start) || !time.test(end) || start === end) throw Error('invalid');
  return {host, mode, days: [...new Set(days)].sort(), start, end};
}

export function merge(existing, incoming) {
  const map = new Map();
  for (const input of [...existing, ...incoming]) {
    const rule = normalize(input);
    map.set(JSON.stringify(rule), rule);
  }
  if (map.size > limit) throw Error('limit');
  return [...map.values()];
}

export function readBackup(data) {
  if (Array.isArray(data)) {
    return merge([], data.map(host => ({host, mode: 'timed'})));
  }
  if (data?.format !== 'toolbox-for-brain/1' || !Array.isArray(data.rules)) throw Error('invalid');
  return merge([], data.rules);
}

const clock = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export function active(rule, now) {
  if (rule.mode !== 'schedule') return true;
  const day = now.getDay();
  const current = now.getHours() * 60 + now.getMinutes();
  const a = clock(rule.start), b = clock(rule.end);
  if (a < b) return rule.days.includes(day) && current >= a && current < b;
  return (rule.days.includes(day) && current >= a) ||
    (rule.days.includes((day + 6) % 7) && current < b);
}

export function nextBoundary(rules, now) {
  let next = Infinity;
  for (const rule of rules) {
    if (rule.mode !== 'schedule') continue;
    const a = clock(rule.start), b = clock(rule.end);
    for (let offset = -1; offset <= 7; offset++) {
      const date = new Date(now);
      date.setDate(date.getDate() + offset);
      if (!rule.days.includes(date.getDay())) continue;
      for (const m of [a, b + (b < a ? 1440 : 0)]) {
        const at = new Date(date).setHours(0, m, 0, 0);
        if (at > now.getTime()) next = Math.min(next, at);
      }
    }
  }
  return next;
}

const within = (host, parent) => host === parent || host.endsWith('.' + parent);
export function plan(rules, pause, now) {
  const hard = new Set(), soft = new Set();
  for (const r of rules) {
    if (active(r, now)) (r.mode === 'timed' ? soft : hard).add(r.host);
  }
  const locked = host => [...hard].some(parent => within(host, parent));
  const eligible = [...soft].filter(h => !locked(h));
  const allowed = pause?.host === '*' ? eligible : eligible.filter(h => h === pause?.host);
  const pass = pause?.until > now.getTime() && allowed.length ? pause : null;
  const blocked = host => locked(host) || (
    !(pass && allowed.some(parent => within(host, parent))) && [...soft].some(parent => within(host, parent))
  );
  const make = (id, hosts, type = 'block') => hosts.size ? [{
    id, priority: id, action: {type},
    condition: { requestDomains: [...hosts].sort(), resourceTypes: ['main_frame', 'sub_frame'] }
  }] : [];
  return {
    dynamic: [...make(1, soft), ...make(3, hard)],
    session: make(2, new Set(pass ? allowed : []), 'allow'),
    next: Math.min(nextBoundary(rules, now), pass?.until ?? Infinity),
    pass, blocked, locked, eligible,
    match: host => eligible.filter(h => within(host, h)).sort((a,b) => b.length-a.length)[0]
  };
}
