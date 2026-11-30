import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GitBranch, GitPullRequest, MousePointerClick } from 'lucide-react';
import { useApi } from '../api';
import type { Branch, Person, TicketView } from '../types';
import { Avatar, ErrorBox, PageSkeleton, StatePill, TicketTag } from '../components/ui';
import { useSession } from '../components/Layout';

interface TreeData {
  days: string[];
  branches: Branch[];
  hotFiles: { file: string; branches: number }[];
  people: Person[];
  tickets: TicketView[];
}

type Filter = 'todas' | 'choques' | 'mias';

const LABEL_W = 250;
const ROW_H = 66;
const HEAD_H = 34;
const W = 940;

export function Tree() {
  const { data, error } = useApi<TreeData>('/tree');
  const { session } = useSession();
  const [filter, setFilter] = useState<Filter>('todas');
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <PageSkeleton />;

  const me = session?.user.id;
  const main = data.branches[0];
  const rest = data.branches.slice(1).filter((b) => (filter === 'choques' ? b.clash : filter === 'mias' ? b.personId === me : true));
  const rows = [main, ...rest];
  const H = HEAD_H + rows.length * ROW_H + 10;
  const nDays = data.days.length - 1;
  const x = (d: number) => LABEL_W + 30 + (d / nDays) * (W - LABEL_W - 60);
  const y = (r: number) => HEAD_H + r * ROW_H + ROW_H / 2;
  const person = (id?: string) => data.people.find((p) => p.id === id);
  const sel = data.branches.find((b) => b.name === (selected ?? hover)) ?? null;
  const clashPartners = (b: Branch) =>
    data.branches.filter((o) => o !== b && o.clash && b.clash && o.files.some((f) => b.files.includes(f)));

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'todas', label: 'Todas las ramas', count: data.branches.length - 1 },
    { key: 'choques', label: 'Solo con choques', count: data.branches.filter((b) => b.clash).length },
    { key: 'mias', label: 'Mis ramas', count: data.branches.filter((b) => b.personId === me).length },
  ];

  return (
    <div className="page">
      <header className="page-head">
        <div className="page-head__title">
          <h1>Árbol en vivo</h1>
          <span className="page-head__sub">cinematch · {data.branches.length - 1} ramas activas</span>
        </div>
        <div className="tabs" role="tablist">
          {filters.map((f) => (
            <button key={f.key} role="tab" className="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label} <span className="chip__count">{f.count}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="card card--pad row row--wrap" style={{ gap: 22 }} aria-label="Cómo leer el árbol">
        <span className="small strong">Cómo leerlo:</span>
        <span className="legend__item small muted">
          <svg width="40" height="12"><line x1="0" x2="40" y1="6" y2="6" style={{ stroke: 'var(--muted)' }} strokeWidth="2" /></svg> cada fila es una rama
        </span>
        <span className="legend__item small muted">
          <svg width="14" height="14"><circle cx="7" cy="7" r="5" style={{ fill: 'var(--card)', stroke: 'var(--muted)' }} strokeWidth="2" /></svg> día en que salió de main
        </span>
        <span className="legend__item small muted">
          <svg width="14" height="14"><circle cx="7" cy="7" r="5" style={{ fill: 'var(--muted)' }} /></svg> commit
        </span>
        <span className="legend__item small muted">
          <svg width="40" height="12"><line x1="0" x2="40" y1="6" y2="6" style={{ stroke: 'var(--red)' }} strokeWidth="3" /></svg> choca con otra rama (mismos archivos)
        </span>
        <span className="legend__item small muted">
          <MousePointerClick size={14} /> tocá una rama para ver el detalle
        </span>
      </div>

      <div className="tree-wrap">
        <section className="tree" aria-label="Gráfico de ramas">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Ramas activas por día">
            {data.days.map((d, i) => (
              <g key={d}>
                <line x1={x(i)} x2={x(i)} y1={HEAD_H - 6} y2={H} className={i === nDays ? 'tg-now' : 'tg-grid'} strokeDasharray={i === nDays ? '4 4' : undefined} />
              </g>
            ))}
            <rect x="0" y="0" width={W} height={HEAD_H - 6} className="tg-head" opacity="0.6" />
            {data.days.map((d, i) => (
              <text key={`t${d}`} x={x(i)} y={20} textAnchor="middle" fontSize="12" className={i === nDays ? 'tg-label--now' : 'tg-label'}>
                {d}
              </text>
            ))}

            {rows.map((b, r) => {
              const p = person(b.personId);
              const isSel = sel?.name === b.name;
              const color = b.clash ? 'var(--red)' : b === main ? 'var(--text)' : 'var(--muted)';
              const fade = sel && !isSel && b !== main ? 0.35 : 1;
              const yr = y(r);
              const end = x(nDays);
              return (
                <g
                  key={b.name}
                  className="tree-branch-label"
                  opacity={fade}
                  onMouseEnter={() => setHover(b.name)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => setSelected(selected === b.name ? null : b.name)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect x="0" y={yr - ROW_H / 2} width={W} height={ROW_H} className={isSel ? 'tg-row--sel' : undefined} fill="transparent" />
                  <line x1="0" x2={W} y1={yr + ROW_H / 2} y2={yr + ROW_H / 2} className="tg-grid" />
                  {/* label */}
                  <circle cx="26" cy={yr} r="13" className={b === main ? 'tg-avatar tg-avatar--main' : 'tg-avatar'} />
                  <text x="26" y={yr + 4} textAnchor="middle" fontSize="11" fontWeight="700" className={b === main ? 'tg-avatar-text--main' : 'tg-avatar-text'}>
                    {b === main ? 'm' : p?.name[0]}
                  </text>
                  <text x="48" y={yr - 6} fontSize="13" fontWeight="700" className="tg-name" fontFamily="JetBrains Mono, monospace">
                    {b.name.length > 24 ? `${b.name.slice(0, 23)}…` : b.name}
                  </text>
                  <text x="48" y={yr + 11} fontSize="11" className={b.clash ? 'tg-note tg-note--clash' : 'tg-note'}>
                    {p ? `${p.name} · ` : ''}
                    {b.note}
                  </text>
                  {/* lane */}
                  {b === main ? (
                    <line x1={x(0)} x2={end + 14} y1={yr} y2={yr} style={{ stroke: color }} strokeWidth="3" />
                  ) : (
                    <>
                      <path
                        d={`M ${x(b.startDay)} ${y(0)} C ${x(b.startDay)} ${(y(0) + yr) / 2}, ${x(b.startDay)} ${yr}, ${x(b.startDay) + 18} ${yr}`}
                        fill="none"
                        style={{ stroke: color }}
                        strokeWidth={b.clash ? 3 : 2}
                      />
                      <line x1={x(b.startDay) + 18} x2={end} y1={yr} y2={yr} style={{ stroke: color }} strokeWidth={b.clash ? 3 : 2} />
                      <circle cx={x(b.startDay) + 18} cy={yr} r="5.5" className="tg-hollow" style={{ stroke: color }} strokeWidth="2" />
                    </>
                  )}
                  {b.commits.map((c) => (
                    <circle key={c} cx={x(c)} cy={yr} r="6" className="tg-commit-ring" style={{ fill: color }} strokeWidth="2" />
                  ))}
                </g>
              );
            })}
          </svg>
        </section>

        <aside className="stack">
          <section className="card light-2 card--pad stack" style={{ gap: 10 }} aria-live="polite">
            {sel && sel !== main ? (
              <BranchDetail b={sel} person={person(sel.personId)} ticket={data.tickets.find((t) => t.id === sel.ticketId)} partners={clashPartners(sel)} />
            ) : (
              <>
                <div className="row">
                  <GitBranch size={16} />
                  <h2 className="card__title">Detalle de rama</h2>
                </div>
                <p className="small muted">
                  Pasá el mouse o tocá una rama para ver su ticket en Linear, la PR, el último commit y los archivos que toca.
                </p>
              </>
            )}
          </section>

          <section className="card light card--pad">
            <h2 className="card__title" style={{ marginBottom: 8 }}>
              Archivos con más actividad
            </h2>
            {data.hotFiles.map((f) => (
              <div key={f.file} className="hot-file">
                <div className="row">
                  <span className="mono small strong">{f.file}</span>
                  <span className="spacer" />
                  <span className={`small ${f.branches > 1 ? 'hot-file--clash' : 'muted'}`}>
                    {f.branches} {f.branches === 1 ? 'rama' : 'ramas'}
                  </span>
                </div>
                <div className="bar bar--thin">
                  <span style={{ width: `${(f.branches / 3) * 100}%`, background: f.branches > 1 ? 'var(--red)' : 'var(--gray)' }} />
                </div>
              </div>
            ))}
            <p className="small muted" style={{ marginTop: 8 }}>
              Un archivo en más de una rama abierta es un choque en potencia.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function BranchDetail({ b, person, ticket, partners }: { b: Branch; person?: Person; ticket?: TicketView; partners: Branch[] }) {
  return (
    <>
      <div className="row">
        {person && <Avatar person={person} />}
        <div style={{ minWidth: 0 }}>
          <div className="mono small strong" style={{ wordBreak: 'break-all' }}>
            {b.name}
          </div>
          <div className="small muted">{person?.name}</div>
        </div>
      </div>
      {ticket && (
        <div className="stack" style={{ gap: 6 }}>
          <div className="small muted">Ticket en Linear</div>
          <div className="row row--wrap" style={{ gap: 6 }}>
            <TicketTag id={ticket.id} /> <span className="strong small">{ticket.title}</span>
            <StatePill ticket={ticket} />
          </div>
        </div>
      )}
      {b.prId && (
        <Link to={`/pull-requests/${b.prId}`} className="btn btn--outline-ink btn--sm" style={{ alignSelf: 'flex-start' }}>
          <GitPullRequest size={13} /> Ver PR #{b.prId}
        </Link>
      )}
      <div className="stack" style={{ gap: 6 }}>
        <div className="small muted">Archivos que toca</div>
        <div className="row row--wrap" style={{ gap: 6 }}>
          {b.files.length ? b.files.map((f) => <span key={f} className="file-chip">{f}</span>) : <span className="small muted">todavía ninguno</span>}
        </div>
      </div>
      {partners.length > 0 && (
        <div className="callout callout--red small">
          Choca con {partners.map((p) => p.name).join(', ')} en {b.files.filter((f) => partners.some((p) => p.files.includes(f))).join(', ')}.
        </div>
      )}
      <div className="small muted">{b.commits.length} commits · {b.note}</div>
    </>
  );
}
