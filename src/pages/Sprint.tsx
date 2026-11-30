import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowDown, Bell, ChevronDown, UserRoundCog } from 'lucide-react';
import { clock, post, useApi, waitingFor } from '../api';
import type { ActivityItem, Person, PersonId, PrSummary, SprintInfo, TicketStatus, TicketView } from '../types';
import { Avatar, ErrorBox, PageSkeleton, STATE_LABEL, TicketTag, ticketState, useToast } from '../components/ui';

interface SprintData {
  sprint: SprintInfo;
  people: Person[];
  tickets: TicketView[];
  activity: ActivityItem[];
  prs: PrSummary[];
}

type Filter = 'all' | 'listo' | 'en_review' | 'bloqueado' | 'choque';

const COLUMNS: { key: TicketStatus; label: string }[] = [
  { key: 'por_hacer', label: 'Por hacer' },
  { key: 'en_curso', label: 'En curso' },
  { key: 'en_review', label: 'En review' },
  { key: 'listo', label: 'Listo' },
];

const SEG_COLOR: Record<TicketStatus, string> = {
  listo: 'var(--green)',
  en_review: '#c084fc',
  en_curso: 'var(--primary)',
  por_hacer: 'var(--border-strong)',
};

const CELL_LIMIT = 3;

export function Sprint() {
  const { data, error, reload } = useApi<SprintData>('/sprint');
  const [filter, setFilter] = useState<Filter>('all');
  const [expanded, setExpanded] = useState<Set<PersonId>>(new Set());
  const navigate = useNavigate();
  const toast = useToast();

  const derived = useMemo(() => {
    if (!data) return null;
    const pts = (s: TicketStatus) => data.tickets.filter((t) => t.status === s).reduce((n, t) => n + t.estimate, 0);
    const total = data.tickets.reduce((n, t) => n + t.estimate, 0);
    const byStatus = { listo: pts('listo'), en_review: pts('en_review'), en_curso: pts('en_curso'), por_hacer: pts('por_hacer') };
    const clashIds = new Set(
      data.tickets.filter((t) => t.availability === 'choca' || (t.pr && t.pr.clashesWith.length > 0)).map((t) => t.id),
    );
    const real = data.sprint.burndown.filter((d) => d.real !== null);
    const lastIdx = real.length - 1;
    const rate = lastIdx > 0 ? (real[0].real! - real[lastIdx].real!) / lastIdx : 0;
    const projectedLeft = Math.max(0, Math.round(real[lastIdx].real! - rate * (data.sprint.burndown.length - 1 - lastIdx)));
    const elapsed = data.sprint.totalDays - data.sprint.daysLeft;
    return { total, byStatus, clashIds, rate, projectedLeft, elapsed, lastIdx };
  }, [data]);

  if (error) return <ErrorBox message={error} />;
  if (!data || !derived) return <PageSkeleton />;

  const { total, byStatus, clashIds, projectedLeft, elapsed } = derived;
  const pct = Math.round((byStatus.listo / total) * 100);
  const timePct = Math.round((elapsed / data.sprint.totalDays) * 100);
  const health =
    projectedLeft === 0
      ? { label: 'Al día', cls: 'pill--cumple' }
      : projectedLeft <= total * 0.2
        ? { label: 'Ajustado', cls: 'pill--cambios' }
        : { label: 'En riesgo', cls: 'pill--no_cumple' };

  const person = (id: string) => data.people.find((p) => p.id === id)!;
  const matches = (t: TicketView) => {
    if (filter === 'all') return true;
    if (filter === 'listo') return t.status === 'listo';
    if (filter === 'en_review') return t.status === 'en_review';
    if (filter === 'bloqueado') return t.availability === 'bloqueado';
    return clashIds.has(t.id);
  };

  const stats: { key: Filter; num: number; label: string; cls?: string; tip: string }[] = [
    { key: 'all', num: data.tickets.length, label: 'tickets', tip: 'Todos los tickets del sprint' },
    { key: 'listo', num: data.tickets.filter((t) => t.status === 'listo').length, label: 'listos', tip: 'Mergeados a main' },
    { key: 'en_review', num: data.tickets.filter((t) => t.status === 'en_review').length, label: 'en review', tip: 'Con PR abierta' },
    {
      key: 'bloqueado',
      num: data.tickets.filter((t) => t.availability === 'bloqueado').length,
      label: 'bloqueados',
      cls: 'stat--yellow',
      tip: 'Esperan a otro ticket',
    },
    { key: 'choque', num: clashIds.size, label: 'en choque', cls: 'stat--red', tip: 'Tocan los mismos archivos que otra rama abierta' },
  ];

  // Auto-alert: a blocked ticket whose blocker PR has been waiting a long time.
  const blocked = data.tickets.find((t) => t.availability === 'bloqueado' && t.blockedBy?.pr && t.blockedBy.pr.status === 'esperando_review');
  const pendingReviews = (id: PersonId) => data.prs.filter((p) => p.reviewerIds.includes(id) && p.status === 'esperando_review').length;
  const blockerPr = blocked?.blockedBy?.pr;
  const suggested = blockerPr
    ? data.people
        .filter((p) => p.id !== blockerPr.author.id && !blockerPr.reviewerIds.includes(p.id) && p.id !== blocked!.assigneeId)
        .sort((a, b) => pendingReviews(a.id) - pendingReviews(b.id))[0]
    : undefined;

  const toggleExpand = (id: PersonId) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="page">
      <header className="page-head">
        <div className="page-head__title">
          <h1>{data.sprint.name}</h1>
          <span className="page-head__sub">
            {data.sprint.range} · quedan {data.sprint.daysLeft} días hábiles
          </span>
        </div>
      </header>

      <section className="card card--pad health" aria-label="Cómo va el sprint">
        <div className="stack" style={{ gap: 12 }}>
          <div className="row">
            <span className="eyebrow">¿Cómo va el sprint?</span>
            <span className={`pill ${health.cls}`}>{health.label}</span>
          </div>
          <div className="row" style={{ alignItems: 'baseline', gap: 12 }}>
            <span className="health__big">{pct}%</span>
            <span className="muted">
              {byStatus.listo} de {total} pts listos · pasó el {timePct}% del tiempo
            </span>
          </div>
          <div className="bar" role="img" aria-label="Puntos por estado">
            {(['listo', 'en_review', 'en_curso', 'por_hacer'] as TicketStatus[]).map((s) => (
              <span key={s} style={{ width: `${(byStatus[s] / total) * 100}%`, background: SEG_COLOR[s] }} />
            ))}
          </div>
          <div className="legend">
            {(['listo', 'en_review', 'en_curso', 'por_hacer'] as TicketStatus[]).map((s) => (
              <span key={s} className="legend__item">
                <span className="dot" style={{ background: SEG_COLOR[s] }} />
                {s === 'por_hacer' ? 'Por hacer' : STATE_LABEL[s]} · {byStatus[s]} pts
              </span>
            ))}
          </div>
          <p className="muted" style={{ maxWidth: 560 }}>
            A este ritmo ({derived.rate.toFixed(1)} pts por día) el sprint cierra con <b style={{ color: 'var(--text)' }}>~{projectedLeft} pts sin
            terminar</b>. Hay <b style={{ color: 'var(--text)' }}>{byStatus.en_review} pts esperando review</b>: destrabar esas PRs es lo que más
            mueve la aguja.
          </p>
          <div>
            <Link to="/pull-requests" className="btn btn--secondary btn--sm">
              Ver PRs para revisar
            </Link>
          </div>
        </div>
        <Burndown sprint={data.sprint} projectedLeft={projectedLeft} lastIdx={derived.lastIdx} />
      </section>

      <div className="stats" role="group" aria-label="Filtrar el tablero">
        {stats.map((s) => (
          <button
            key={s.key}
            className={`stat ${s.cls ?? ''}`}
            aria-pressed={filter === s.key}
            onClick={() => setFilter(filter === s.key && s.key !== 'all' ? 'all' : s.key)}
            data-tip={`${s.tip}. Tocá para resaltarlos en el tablero.`}
          >
            <span className="stat__num">{s.num}</span>
            <span className="stat__label">
              {s.label}
              <span className="small" style={{ opacity: 0.7 }}>
                {filter === s.key && s.key !== 'all' ? 'quitar filtro' : 'filtrar'}
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className="grid-main">
        <div className="stack" style={{ gap: 8 }}>
          <p className="small muted">Tocá un nombre para desplegar sus tickets con detalle · tocá un ticket para abrirlo.</p>
          <section className="card" style={{ overflow: 'hidden' }}>
            <table className="board">
              <thead>
                <tr>
                  <th>Persona</th>
                  {COLUMNS.map((c) => (
                    <th key={c.key}>{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.people.map((p) => {
                  const mine = data.tickets.filter((t) => t.assigneeId === p.id);
                  const done = mine.filter((t) => t.status === 'listo').length;
                  const open = expanded.has(p.id);
                  return (
                    <tr key={p.id}>
                      <td>
                        <button className="person-btn" aria-expanded={open} onClick={() => toggleExpand(p.id)}>
                          <Avatar person={p} />
                          <span className="stack" style={{ gap: 3, flex: 1 }}>
                            <span className="strong">{p.name}</span>
                            <span className="small faint">
                              {done}/{mine.length} listos
                            </span>
                            <span className="bar bar--thin">
                              <span style={{ width: `${(done / mine.length) * 100}%`, background: 'var(--green)' }} />
                            </span>
                          </span>
                          <ChevronDown size={15} className="person-btn__chev" />
                        </button>
                      </td>
                      {COLUMNS.map((c) => {
                        const cell = mine.filter((t) => t.status === c.key);
                        const shown = open ? cell : cell.slice(0, CELL_LIMIT);
                        return (
                          <td key={c.key}>
                            <div className={`cell-chips${open ? ' cell-chips--expanded' : ''}`}>
                              {shown.map((t) => (
                                <TicketChip
                                  key={t.id}
                                  t={t}
                                  wide={open}
                                  dim={!matches(t)}
                                  onClick={() => navigate(`/tickets/${t.id}`)}
                                />
                              ))}
                              {!open && cell.length > CELL_LIMIT && (
                                <button className="more-btn" onClick={() => toggleExpand(p.id)}>
                                  +{cell.length - CELL_LIMIT}
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
          <div className="legend">
            <span className="legend__item">
              <span className="tchip" style={{ pointerEvents: 'none' }}>TP6-00</span> normal
            </span>
            <span className="legend__item">
              <span className="tchip tchip--bloqueado" style={{ pointerEvents: 'none' }}>TP6-00</span> bloqueado
            </span>
            <span className="legend__item">
              <span className="tchip tchip--choca" style={{ pointerEvents: 'none' }}>TP6-00</span> choca con otra rama
            </span>
          </div>
        </div>

        <aside className="stack">
          {blocked && blockerPr && (
            <section className="card light-2 card--pad stack" style={{ gap: 10 }} aria-label="Aviso automático">
              <div className="row small alert-head">
                <AlertTriangle size={15} /> AVISO AUTOMÁTICO
              </div>
              <div className="strong">
                {blocked.id} · {blocked.title} no puede avanzar
              </div>
              <div className="chain" style={{ fontSize: 13 }}>
                <div className="chain__node">
                  <TicketTag id={blocked.id} /> {person(blocked.assigneeId).name}
                  <span className="spacer" />
                  <span className="pill pill--bloqueado">Bloqueado</span>
                </div>
                <div className="chain__link">
                  <ArrowDown size={12} /> espera a
                </div>
                <div className="chain__node">
                  <TicketTag id={blocked.blockedBy!.ticket.id} /> {person(blocked.blockedBy!.ticket.assigneeId).name}
                  <span className="spacer" />
                  <span className="small muted">en review</span>
                </div>
                <div className="chain__link">
                  <ArrowDown size={12} /> espera a
                </div>
                <div className="chain__node">
                  <span className="tag">PR #{blockerPr.id}</span> sin review
                  <span className="spacer" />
                  <span className="strong">{waitingFor(blockerPr.waitingSince)}</span>
                </div>
              </div>
              {suggested && (
                <>
                  <p className="small">
                    Sugerencia: pasarle el review de #{blockerPr.id} a <b>{suggested.name}</b>, que tiene {pendingReviews(suggested.id)} reviews
                    pendientes ({person(blockerPr.reviewerIds[0]).name} tiene {pendingReviews(blockerPr.reviewerIds[0])}).
                  </p>
                  <div className="row row--wrap">
                    <button
                      className="btn btn--primary btn--sm"
                      onClick={async () => {
                        await post(`/prs/${blockerPr.id}/reassign`, { reviewerId: suggested.id });
                        toast(`El review de #${blockerPr.id} ahora lo tiene ${suggested.name}.`);
                        reload();
                      }}
                    >
                      <UserRoundCog size={14} /> Reasignar a {suggested.name}
                    </button>
                    <button
                      className="btn btn--outline-ink btn--sm"
                      onClick={async () => {
                        await post('/notify', { to: blockerPr.reviewerIds });
                        toast(`Le avisamos a ${person(blockerPr.reviewerIds[0]).name}.`);
                      }}
                    >
                      <Bell size={13} /> Avisar a {person(blockerPr.reviewerIds[0]).name}
                    </button>
                  </div>
                </>
              )}
            </section>
          )}

          <section className="card light-2 card--pad" aria-label="Hoy en el equipo">
            <h2 className="card__title">Hoy en el equipo</h2>
            <p className="small muted" style={{ marginBottom: 6 }}>
              resumen automático
            </p>
            <div className="feed">
              {data.activity.slice(0, 7).map((a, i) => (
                <div key={i} className="feed__item">
                  <span className="feed__time">{clock(a.at)}</span>
                  <span className={a.kind === 'clash' ? 'feed__item--clash' : undefined}>{a.text}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function TicketChip({ t, wide, dim, onClick }: { t: TicketView; wide: boolean; dim: boolean; onClick: () => void }) {
  const st = ticketState(t);
  const clashing = st === 'choca' || (t.status === 'en_review' && (t.pr?.clashesWith.length ?? 0) > 0);
  const cls = st === 'bloqueado' ? ' tchip--bloqueado' : clashing ? ' tchip--choca' : '';
  return (
    <button
      className={`tchip${cls}${dim ? ' tchip--dim' : ''}${wide ? ' tchip--wide' : ''}`}
      onClick={onClick}
      title={`${t.id} · ${t.title} · ${STATE_LABEL[st]}${clashing && st !== 'choca' ? ' · choca con otra PR' : ''}`}
    >
      {wide ? (
        <>
          <span className="tchip__head">
            {clashing && '✕ '}
            {t.id}
            <span className="tchip__pts">{t.estimate} pts</span>
          </span>
          <span className="tchip__title">{t.title}</span>
        </>
      ) : (
        <>
          {clashing && '✕ '}
          {t.id}
        </>
      )}
    </button>
  );
}

function Burndown({ sprint, projectedLeft, lastIdx }: { sprint: SprintInfo; projectedLeft: number; lastIdx: number }) {
  const W = 460;
  const H = 210;
  const pad = { l: 34, r: 14, t: 16, b: 28 };
  const max = sprint.burndown[0].ideal;
  const n = sprint.burndown.length - 1;
  const x = (i: number) => pad.l + (i / n) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const ideal = sprint.burndown.map((d, i) => `${x(i)},${y(d.ideal)}`).join(' ');
  const realPts = sprint.burndown.filter((d) => d.real !== null);
  const real = realPts.map((d, i) => `${x(i)},${y(d.real!)}`).join(' ');
  const last = realPts[lastIdx];

  return (
    <figure className="burndown" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Burndown del sprint: puntos que quedan por día">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} className="bd-grid" />
            <text x={pad.l - 8} y={y(max * f) + 4} textAnchor="end" fontSize="10" className="bd-axis">
              {Math.round(max * f)}
            </text>
          </g>
        ))}
        {sprint.burndown.map((d, i) =>
          i % 2 === 0 || i === n ? (
            <text key={d.day} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" className="bd-axis">
              {d.day}
            </text>
          ) : null,
        )}
        <line x1={x(lastIdx)} x2={x(lastIdx)} y1={pad.t - 6} y2={H - pad.b} className="bd-today" strokeDasharray="2 3" />
        <text x={x(lastIdx)} y={pad.t - 8} textAnchor="middle" fontSize="10" className="bd-today-label">
          hoy
        </text>
        <polyline points={ideal} fill="none" className="bd-ideal" strokeWidth="2" strokeDasharray="5 5" />
        <polyline
          points={`${x(lastIdx)},${y(last.real!)} ${x(n)},${y(projectedLeft)}`}
          fill="none"
          className="bd-real"
          strokeWidth="2"
          strokeDasharray="3 4"
          opacity="0.7"
        />
        <polyline points={real} fill="none" className="bd-real" strokeWidth="2.5" strokeLinejoin="round" />
        {realPts.map((d, i) => (
          <circle key={i} cx={x(i)} cy={y(d.real!)} r="3.5" className="bd-dot" />
        ))}
        <circle cx={x(n)} cy={y(projectedLeft)} r="4" className="bd-proj-dot" strokeWidth="2" />
        <text x={x(n) - 6} y={y(projectedLeft) - 9} textAnchor="end" fontSize="11" className="bd-proj-label" fontWeight="600">
          ~{projectedLeft} pts sin cerrar
        </text>
      </svg>
      <figcaption className="legend" style={{ justifyContent: 'center', marginTop: 4 }}>
        <span className="legend__item">
          <span className="legend-line" style={{ borderTop: '2.5px solid var(--primary)' }} /> real
        </span>
        <span className="legend__item">
          <span className="legend-line" style={{ borderTop: '2px dashed var(--line-dim)' }} /> ideal
        </span>
        <span className="legend__item">
          <span className="legend-line" style={{ borderTop: '2px dotted var(--primary)' }} /> proyección
        </span>
      </figcaption>
    </figure>
  );
}
