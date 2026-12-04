import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import UserPicker from './components/UserPicker.jsx';
import IncidentList from './components/IncidentList.jsx';
import IncidentForm from './components/IncidentForm.jsx';
import IncidentDetail from './components/IncidentDetail.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';

export default function App() {
  const [incidents, setIncidents] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api.list().then(setIncidents).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="app">
      <header><h1>Incident Tracker</h1><UserPicker /></header>
      <ErrorBanner message={error} onClose={() => setError('')} onRetry={load} />
      {selected ? (
        <IncidentDetail id={selected} onBack={() => { setSelected(null); load(); }} onError={setError} />
      ) : (
        <>
          <IncidentForm onCreated={(i) => { load(); setSelected(i.id); }} onError={setError} />
          <IncidentList incidents={incidents} onOpen={setSelected} />
        </>
      )}
    </div>
  );
}
