import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, Compass, LoaderCircle } from 'lucide-react';
import '@fontsource-variable/manrope';
import './style.css';
import { api } from './api';
import Tracker from './Tracker';

function Login({ demo, onLogin, notice }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState(notice);
  const [busy, setBusy] = useState(false);

  async function submit(values, mode) {
    setBusy(true);
    setError('');
    try {
      onLogin(await api('/auth/' + mode, 'POST', values));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function handleForm(event) {
    event.preventDefault();
    submit(Object.fromEntries(new FormData(event.currentTarget)), register ? 'register' : 'login');
  }

  return <main className="welcome">
    <aside className="cover">
      <div className="brand"><img src="/mark.svg" alt=""/>Shortlist</div>
      <h1>Every application.<br/>One clear path.</h1>
      <p>Plan your next move, from your first saved role<br className="wide"/> to your final offer.</p>
    </aside>
    <section className="auth">
      <form onSubmit={handleForm} key={register}>
        <div className="eyebrow">INTERNSHIP TRACKER</div>
        <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
        <p>{register ? 'Start tracking your internship applications.' : 'Sign in to your Shortlist workspace.'}</p>
        {register && <label>Full name<input name="name" autoComplete="name" required maxLength="60" placeholder="Your name"/></label>}
        <label>Email<input name="email" type="email" required autoComplete="email" maxLength="254" placeholder="you@example.com"/></label>
        <label>Password<input name="password" required type="password" minLength={register ? 8 : 1}
          autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'At least 8 characters' : 'Your password'}/></label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={18}/></button>
        {demo && !register && <button type="button" className="secondary" disabled={busy}
          onClick={() => submit({ email: 'demo@shortlist.test', password: 'Shortlist26!' }, 'login')}>
          <Compass size={18}/> Explore demo account</button>}
        <div className="swap">{register ? 'Already registered?' : 'New to Shortlist?'}{' '}
          <button type="button" className="link" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>
            {register ? 'Sign in' : 'Create account'}
          </button>
        </div>
      </form>
    </section>
  </main>;
}

function App() {
  const [user, setUser] = useState(null);
  const [demo, setDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    async function restore() {
      try {
        setDemo((await api('/health')).demo);
        setUser(await api('/auth/me'));
      } catch (err) {
        if (err.status !== 401) setNotice(err.message);
      } finally {
        setLoading(false);
      }
    }
    restore();
  }, []);

  function signedOut(message = '') {
    setUser(null);
    setNotice(message);
  }

  if (loading) return <div className="loading"><LoaderCircle className="spin"/> Opening Shortlist…</div>;
  if (!user) return <Login demo={demo} notice={notice} onLogin={setUser}/>;
  return <Tracker user={user} onExit={signedOut}/>;
}

createRoot(document.getElementById('root')).render(<App/>);
