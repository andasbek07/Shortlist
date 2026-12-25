import React, { useState, useEffect } from 'react';
import { ArrowDownWideNarrow, BriefcaseBusiness, CalendarDays, Columns3, List, LoaderCircle,
  LogOut, Plus, Search, X, CheckCircle2, FolderOpen } from 'lucide-react';
import { api } from './api';
import Editor from './Editor';
import { stages, dateText, Table, Board } from './views';

export default function Tracker({ user, onExit }) {
  const [items, setItems] = useState([]);
  const [editing, edit] = useState(null);
  const [agenda, setAgenda] = useState(false);
  const [view, setView] = useState('List');
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('Recent');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  async function request(path, method, data) {
    try {
      return await api(path, method, data);
    } catch (err) {
      if (err.status === 401) onExit(err.message);
      throw err;
    }
  }

  async function loadItems() {
    setLoading(true);
    setError('');
    try {
      setItems(await request('/applications'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  function resetFilters() {
    setFilter('All');
    setSearch('');
  }

  function goTo(showAgenda) {
    setAgenda(showAgenda);
    resetFilters();
  }

  async function save(draft) {
    const values = { ...draft };
    // Only the server assigns ownership, identifiers and timestamps.
    delete values.id;
    delete values.user_id;
    delete values.updated_at;
    const saved = draft.id
      ? await request('/applications/' + draft.id, 'PUT', values)
      : await request('/applications', 'POST', values);
    setItems(current => [saved, ...current.filter(row => row.id !== saved.id)]);
    if (!draft.id || (filter !== 'All' && filter !== saved.stage)) resetFilters();
    if (agenda && !saved.due_date) goTo(false);
    edit(null);
    setToast(draft.id ? 'Changes saved' : 'Application added');
  }

  async function remove(id) {
    await request('/applications/' + id, 'DELETE');
    setItems(current => current.filter(row => row.id !== id));
    edit(null);
    setToast('Application deleted');
  }

  async function signOut() {
    try {
      await request('/auth/logout', 'POST');
      onExit();
    } catch (err) {
      setError(err.message);
    }
  }

  const source = agenda ? items.filter(row => row.due_date) : items;
  const query = search.trim().toLowerCase();
  const rows = source.filter(row => (filter === 'All' || row.stage === filter) &&
    [row.company, row.role, row.location, row.next_step].some(field => field.toLowerCase().includes(query)));
  if (sort === 'Due' || agenda) {
    rows.sort((a, b) => (a.due_date || 'z').localeCompare(b.due_date || 'z'));
  } else if (sort === 'Company') {
    rows.sort((a, b) => a.company.localeCompare(b.company));
  }
  const showBoard = !agenda && view === 'Board';
  const empty = !source.length;
  const initials = user.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();

  return <>
    <header><div className="wrap navbar">
      <div className="brand"><img src="/mark.svg" alt=""/>Shortlist</div>
      <nav>
        <button aria-pressed={!agenda} onClick={() => goTo(false)}><BriefcaseBusiness size={17}/>Applications</button>
        <button aria-pressed={agenda} onClick={() => goTo(true)}><CalendarDays size={17}/>Agenda</button>
      </nav>
      <div className="profile" title={user.email}><span>{initials}</span><b>{user.name}</b></div>
      <button className="icon" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={18}/></button>
    </div></header>

    <main className="wrap">
      <section className="banner">
        <div className="eyebrow">{dateText(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}</div>
        <h1>{agenda ? 'Upcoming steps' : 'My applications'}</h1>
        <button className="primary" onClick={() => edit({})}><Plus size={18}/>Add application</button>
      </section>
      <div className="filters" aria-label="Filter by stage">
        {['All', ...stages].map(stage => <button key={stage} className={stage} aria-pressed={filter === stage} onClick={() => setFilter(stage)}>
          {stage !== 'All' && <i/>}{stage}<span>{stage === 'All' ? source.length : source.filter(item => item.stage === stage).length}</span>
        </button>)}
      </div>
      <div className="toolbar">
        <div className="search">
          <Search size={18}/>
          <input type="search" placeholder="Search roles, companies, locations…" aria-label="Search" value={search} onChange={e => setSearch(e.target.value)}/>
          {search && <button aria-label="Clear search" onClick={() => setSearch('')}><X size={16}/></button>}
        </div>
        {agenda ? <span className="muted hint">Dated steps · Earliest first</span> : <>
          <div className="sort"><ArrowDownWideNarrow size={16}/>
            <select aria-label="Sort applications" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="Recent">Recently updated</option>
              <option value="Due">Due date</option>
              <option value="Company">Company A–Z</option>
            </select>
          </div>
          <div className="switch">
            <button aria-label="List view" title="List view" aria-pressed={!showBoard} onClick={() => setView('List')}><List size={18}/></button>
            <button aria-label="Board view" title="Board view" aria-pressed={showBoard} onClick={() => setView('Board')}><Columns3 size={17}/></button>
          </div>
        </>}
      </div>
      {error && <p role="alert">{error} <button className="link" onClick={loadItems}>Retry</button></p>}
      {loading ? <div className="loading"><LoaderCircle className="spin"/> Loading applications…</div>
        : !rows.length ? <div className="empty">
          <FolderOpen size={32}/>
          <h2>{empty ? (agenda ? 'No scheduled steps' : 'Your tracker is empty') : 'No matching applications'}</h2>
          {empty ? <p>{agenda ? 'Add a next step with a due date to see it here.' : 'Add your first application to get started.'}</p>
            : <button className="link" onClick={resetFilters}>Clear filters</button>}
        </div>
        : showBoard ? <Board rows={rows} filter={filter} edit={edit}/> : <Table rows={rows} edit={edit}/>}
    </main>
    {editing && <Editor item={editing} onClose={() => edit(null)} onSave={save} onDelete={remove}/>}
    {toast && <div className="toast" role="status"><CheckCircle2 size={18}/>{toast}</div>}
  </>;
}
