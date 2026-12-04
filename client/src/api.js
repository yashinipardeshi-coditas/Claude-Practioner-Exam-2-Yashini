async function request(method, url, body) {
  let res;
  try {
    res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  } catch { throw new Error('Cannot reach the server'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || `Request failed (${res.status})`); e.status = res.status; throw e; }
  return data;
}
export const api = {
  users: () => request('GET', '/api/users'),
  list: () => request('GET', '/api/incidents'),
  get: (id) => request('GET', `/api/incidents/${id}`),
  create: (actorId, b) => request('POST', '/api/incidents', { ...b, actorId }),
  patch: (actorId, id, b) => request('PATCH', `/api/incidents/${id}`, { ...b, actorId }),
  transition: (actorId, id, targetStatus) => request('POST', `/api/incidents/${id}/transition`, { targetStatus, actorId }),
  postmortem: (id) => request('GET', `/api/incidents/${id}/postmortem`),
};
