import React from 'react';
import { CalendarDays, MapPin, Pencil, Plus } from 'lucide-react';

export const stages = ['Saved', 'Applied', 'Interview', 'Offer', 'Closed'];

export function dateText(date, options = { month: 'short', day: 'numeric' }) {
  return date.toLocaleDateString('en-US', options);
}

function Company({ item }) {
  const { company, role } = item;
  const colors = ['#265fd1', '#e0453c', '#98df43', '#183759', '#108467', '#8646bf', '#252731', '#277747'];
  const index = company.charCodeAt(0) + company.length;
  const demoColors = { 'Kolesa Group': 0, 'Kaspi.kz': 1, inDrive: 2, 'Air Astana': 3, 'Halyk Bank': 4 };
  const color = colors[demoColors[company] ?? index % colors.length];
  return <span className="company">
    <span className="avatar" style={{ background: color, color: color === colors[2] ? '#12261d' : 'white' }}>
      {company === 'inDrive' ? 'in' : company.slice(0, 1).toUpperCase()}
    </span>
    <span><b>{role}</b><small>{company}</small></span>
  </span>;
}

function DateLabel({ value }) {
  if (!value) return <span className="muted">—</span>;
  const date = new Date(value + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  let text = dateText(date, date.getFullYear() !== today.getFullYear()
    ? { month: 'short', day: 'numeric', year: 'numeric' } : undefined);
  if (+date === +today) text = 'Today';
  if (+date === +tomorrow) text = 'Tomorrow';
  return <time dateTime={value} title={value} className={date < today ? 'danger' : date <= tomorrow ? 'soon' : ''}>
    <CalendarDays size={15}/>{text}
  </time>;
}

export function Table({ rows, edit }) {
  return <div className="table">
    <div className="row labels"><span>Role & company</span><span>Location</span><span>Stage</span><span>Next step</span><span>Due date</span></div>
    {rows.map(item => <button className="row record" key={item.id} onClick={() => edit(item)}>
      <Company item={item}/>
      <span className="place"><MapPin size={15}/>{item.location}</span>
      <span className={'badge ' + item.stage}><i/>{item.stage}</span>
      <span className="task">{item.next_step || '—'}</span>
      <DateLabel value={item.due_date}/>
      <Pencil size={15} className="edit"/>
    </button>)}
  </div>;
}

export function Board({ rows, edit, filter }) {
  const columns = filter === 'All' ? stages : [filter];
  return <div className="board">
    {columns.map(stage => {
      const items = rows.filter(row => row.stage === stage);
      return <section key={stage} className="column">
        <div className="between"><b className={stage}><i/>{stage} · {items.length}</b>
          <button className="icon" aria-label={'Add to ' + stage} onClick={() => edit({ stage })}><Plus size={17}/></button></div>
        {items.map(item => <button className="card" key={item.id} onClick={() => edit(item)}>
          <Company item={item}/><span className="place"><MapPin size={14}/>{item.location}</span>
          {item.next_step && <span className="task">{item.next_step}</span>}
          {item.due_date && <DateLabel value={item.due_date}/>}
        </button>)}
      </section>;
    })}
  </div>;
}
