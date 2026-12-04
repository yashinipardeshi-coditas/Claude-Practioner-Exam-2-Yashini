import React, { useState } from 'react';
import { api } from '../api.js';
import { useUser } from '../UserContext.jsx';
import { SEVERITIES } from './Severity.jsx';
export default function IncidentForm({ onCreated, onError }) {
  const { userId } = useUser();
  const [f, setF] = useState({ title: '', description: '', severity: 'SEV3' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const i = await api.create(userId, f); setF({ title: '', description: '', severity: 'SEV3' }); onCreated(i); }
    catch (err) { onError(err.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="form">
      <h2>Declare incident</h2>
      <input placeholder="Title" value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <textarea placeholder="Description (optional)" value={f.description} maxLength={5000} onChange={(e) => setF({ ...f, description: e.target.value })} />
      <select value={f.severity} onChange={(e) => setF({ ...f, severity: e.target.value })}>
        {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <button disabled={!userId || busy} title={userId ? '' : 'Select a user first'}>Create</button>
      {!userId && <small> Select a user to enable actions.</small>}
    </form>
  );
}
