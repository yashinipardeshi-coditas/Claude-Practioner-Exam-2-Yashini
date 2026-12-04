import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useUser } from '../UserContext.jsx';
import { Badge, SEVERITIES } from './Severity.jsx';
import PostmortemView from './PostmortemView.jsx';

const NEXT = { Open: 'Investigating', Investigating: 'Mitigated', Mitigated: 'Resolved' };

export default function IncidentDetail({ id, onBack, onError }) {
  const { userId } = useUser();
  const [inc, setInc] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(null);
  const load = useCallback(() => api.get(id).then(setInc).catch((e) => (e.status === 404 ? setNotFound(true) : onError(e.message))), [id, onError]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => {
    setBusy(true);
    try { setInc(await fn()); setEdit(null); } catch (e) { onError(e.message); load(); } finally { setBusy(false); }
  };
  if (notFound) return <div><button onClick={onBack}>← Back</button><p>Incident not found.</p></div>;
  if (!inc) return <p>Loading…</p>;
  const resolved = inc.status === 'Resolved';
  const disabled = !userId || busy;
  return (
    <div className="detail">
      <button onClick={onBack}>← Back</button>
      {edit ? (
        <div className="form">
          <input value={edit.title} maxLength={200} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
          <textarea value={edit.description} maxLength={5000} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
          <button disabled={disabled} onClick={() => act(() => api.patch(userId, id, edit))}>Save</button>
          <button onClick={() => setEdit(null)}>Cancel</button>
        </div>
      ) : (
        <>
          <h2>#{inc.id} {inc.title}</h2>
          <p className="desc">{inc.description || '(no description)'}</p>
          <button disabled={disabled || resolved} onClick={() => setEdit({ title: inc.title, description: inc.description })}>Edit</button>
        </>
      )}
      <dl>
        <dt>Status</dt><dd>{inc.status}</dd>
        <dt>Severity</dt>
        <dd><Badge sev={inc.severity} />{' '}
          <select value={inc.severity} disabled={disabled || resolved} onChange={(e) => act(() => api.patch(userId, id, { severity: e.target.value }))}>
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select></dd>
        <dt>Created by</dt><dd>{inc.created_by_name}</dd>
        <dt>Created</dt><dd>{inc.created_at} UTC</dd>
        <dt>Updated</dt><dd>{inc.updated_at} UTC</dd>
        <dt>Resolved</dt><dd>{inc.resolved_at ? `${inc.resolved_at} UTC` : '—'}</dd>
      </dl>
      {!resolved && (
        <button disabled={disabled} onClick={() => act(() => api.transition(userId, id, NEXT[inc.status]))}>
          Advance to {NEXT[inc.status]}
        </button>
      )}
      <PostmortemView incident={inc} onError={onError} />
    </div>
  );
}
