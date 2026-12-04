import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
export default function PostmortemView({ incident, onError }) {
  const [md, setMd] = useState(null);
  const resolved = incident.status === 'Resolved';
  useEffect(() => { setMd(null); }, [incident.id, incident.status]);
  const gen = () => api.postmortem(incident.id).then((r) => setMd(r.markdown)).catch((e) => onError(e.message));
  return (
    <section>
      <h3>Postmortem</h3>
      <button disabled={!resolved} title={resolved ? '' : 'Available once the incident is Resolved'} onClick={gen}>Generate draft</button>
      {md && (
        <>
          <button onClick={() => navigator.clipboard?.writeText(md)}>Copy</button>
          <pre className="pm">{md}</pre>
          <h4>Status-change log</h4>
          <table><tbody>
            {incident.log.map((l) => (
              <tr key={l.id}><td>{l.created_at}</td><td>{l.event_type}</td><td>{l.from_value ?? '—'} → {l.to_value}</td><td>{l.actor_name}</td></tr>
            ))}
          </tbody></table>
        </>
      )}
    </section>
  );
}
