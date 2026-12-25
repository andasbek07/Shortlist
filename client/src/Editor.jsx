import React, { useEffect, useRef, useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import { stages } from './views';

const blank = { company: '', role: '', stage: 'Saved', location: '', next_step: '', due_date: '', notes: '' };

export default function Editor({ item, onClose, onSave, onDelete }) {
  const dialog = useRef(null);
  const [draft, setDraft] = useState({ ...blank, ...item, due_date: item.due_date || '' });
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const closed = draft.stage === 'Closed';

  useEffect(() => { dialog.current.showModal(); }, []);

  function change(event) {
    const { name, value } = event.target;
    setDraft({ ...draft, [name]: value });
  }

  async function commit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (confirm) await onDelete(item.id);
      else await onSave({ ...draft, due_date: closed ? null : draft.due_date || null,
        next_step: closed ? '' : draft.next_step });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return <dialog ref={dialog} aria-labelledby="editor-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <form onSubmit={commit}>
      <div className="between">
        <h2 id="editor-title">{confirm ? 'Delete application?' : item.id ? 'Edit application' : 'Add application'}</h2>
        <button type="button" disabled={busy} aria-label="Close" className="icon" onClick={onClose}><X size={20}/></button>
      </div>
      {confirm ? <p>This will permanently remove <b>{item.role}</b> at <b>{item.company}</b> from your tracker.</p> :
        <div className="fields">
          <label>Company<input name="company" value={draft.company} onChange={change} required maxLength="80" placeholder="e.g. Steppe Labs"/></label>
          <label>Role<input name="role" value={draft.role} onChange={change} required maxLength="100" placeholder="e.g. Data Analyst Intern"/></label>
          <label>Location<input name="location" value={draft.location} onChange={change} required maxLength="80" placeholder="City or remote"/></label>
          <label>Stage<select name="stage" value={draft.stage} onChange={change}>
            {stages.map(stage => <option key={stage}>{stage}</option>)}
          </select></label>
          {!closed && <>
            <label>Next step<input name="next_step" value={draft.next_step} onChange={change} maxLength="100" required={!!draft.due_date} placeholder="e.g. Prepare for interview"/></label>
            <label>Due date<input name="due_date" type="date" value={draft.due_date} onChange={change} min="1000-01-01" max="9999-12-31"/></label>
          </>}
          {closed && <small className="full">Saving as Closed will clear the next step and due date.</small>}
          <label className="full">Notes<textarea name="notes" rows="3" maxLength="1500" value={draft.notes} onChange={change} placeholder="Requirements, contacts, or interview questions…"/></label>
        </div>}
      {error && <p role="alert">{error}</p>}
      <footer>
        {item.id && !confirm && <button type="button" className="icon danger" aria-label="Delete application" title="Delete application" disabled={busy}
          onClick={() => { setConfirm(true); setError(''); }}><Trash2 size={18}/></button>}
        <button type="button" className="secondary" disabled={busy}
          onClick={() => { if (confirm) setConfirm(false); else onClose(); setError(''); }}>Cancel</button>
        <button className={confirm ? 'destructive' : 'primary'} disabled={busy}>
          {busy ? 'Working…' : confirm ? 'Delete' : item.id ? 'Save changes' : 'Add application'}
        </button>
      </footer>
    </form>
  </dialog>;
}
