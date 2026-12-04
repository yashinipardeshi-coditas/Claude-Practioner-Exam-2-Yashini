import React from 'react';
import { Badge } from './Severity.jsx';
export default function IncidentList({ incidents, onOpen }) {
  if (!incidents) return <p>Loading…</p>;
  if (!incidents.length) return <p className="empty">No incidents yet. Create one above.</p>;
  return (
    <table>
      <thead><tr><th>ID</th><th>Title</th><th>Severity</th><th>Status</th><th>Creator</th><th>Created (UTC)</th></tr></thead>
      <tbody>
        {incidents.map((i) => (
          <tr key={i.id} onClick={() => onOpen(i.id)} className="row">
            <td>{i.id}</td><td className="title">{i.title}</td><td><Badge sev={i.severity} /></td>
            <td>{i.status}</td><td>{i.created_by_name}</td><td>{i.created_at}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
