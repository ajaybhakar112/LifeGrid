import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, HOME, USERS } from '../auth/auth';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('patient');
  const [password, setPassword] = useState('demo123');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const user = login(username, password);
    if (user) navigate(HOME[user.role]);
    else setError('Wrong username or password.');
  };

  return (
    <div style={{ maxWidth: 380, margin: '10vh auto', padding: 16 }}>
      <form className="card stack" onSubmit={submit}>
        <h2>Sign in to LifeGrid</h2>
        <label className="field">Sign in as
          <select className="input" value={username} onChange={(e) => setUsername(e.target.value)}>
            {USERS.map((u) => <option key={u.username} value={u.username}>{u.name}</option>)}
          </select>
        </label>
        <label className="field">Password
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <div className="notice notice-danger">{error}</div>}
        <button className="btn btn-primary" type="submit">Sign in</button>
        <span className="muted">Demo password: demo123</span>
      </form>
    </div>
  );
}