import React from 'react';
import { useUser } from '../UserContext.jsx';
export default function UserPicker() {
  const { users, userId, select, error } = useUser();
  return (
    <label className="picker">Acting as{' '}
      <select value={userId ?? ''} onChange={(e) => select(Number(e.target.value))}>
        <option value="">— select user —</option>
        {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
      {error && <span className="err-text"> {error}</span>}
    </label>
  );
}
