import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronRight, GitPullRequest, Search } from 'lucide-react';
import { post, timeAgo, useApi, waitingFor } from '../api';
import type { Person, Presence, PrSummary, SprintInfo, TicketView } from '../types';
import {
  Avatar,
  DECISION_LABEL,
  ErrorBox,
  PageSkeleton,
  PrStatusPill,
  StatePill,
  TicketTag,
  VerdictBar,
  ticketState,
  useToast,
} from '../components/ui';

interface MyWorkData {
  sprint: SprintInfo;
  tickets: TicketView[];
  myPrs: PrSummary[];
  toReview: PrSummary[];
  presence: Presence[];
  people: Person[];
}

const ORDER = ['libre', 'en_curso', 'bloqueado', 'choca'];

export function MyWork() {
  const { data, error } = useApi<MyWorkData>('/my-work');
  const [query, setQuery] = useState('');
  const [showDone, setShowDone] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const groups = useMemo(() => {
    if (!data) return null;
    const q = query.trim().toLowerCase();
    const match = (t: TicketView) => !q || t.id.toLowerCase().includes(q) || t.title.toLowerCase().includes(q);
    const list = data.tickets.filter(match);
    return {
      todo: list
        .filter((t) => t.status === 'por_hacer' || t.status === 'en_curso')
        .sort((a, b) => ORDER.indexOf(ticketState(a)) - ORDER.indexOf(ticketState(b))),
      review: list.filter((t) => t.status === 'en_review'),
      done: list.filter((t) => t.status === 'listo'),
    };
  }, [data, query]);

  if (error) return <ErrorBox message={error} />;
  if (!data || !groups) return <PageSkeleton />;

  const person = (id: string) => data.people.find((p) => p.id === id)!;
  const free = data.tickets.filter((t) => t.status === 'por_hacer' && t.availability === 'libre');

  async function start(t: TicketView) {
    await post(`/tickets/${t.id}/start`);
    toast(`Rama creada para ${t.id}. ¡A programar!`);
    navigate(`/tickets/${t.id}`);
  }

  const rows = (list: TicketView[]) =>
    list.map((t) => (
      <tr key={t.id} className="clickable" onClick={() => navigate(`/tickets/${t.id}`)}>
        <td style={{ width: 130 }}>
          <StatePill ticket={t} withHelp />
        </td>
        <td>
          <div className="ticket-cell">
            <TicketTag id={t.id} />
            <span className="ticket-cell__title">{t.title}</span>
          </div>
        </td>
        <td>
          <Context t={t} person={person} />
        </td>
        <td style={{ width: 150, textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
          <RowAction t={t} onStart={() => start(t)} />
        </td>
        <td style={{ width: 28 }} className="row-chevron">
          <ChevronRight size={16} />
        </td>
      </tr>
    ));

  return (
    <div className="page">
      <header className="page-head">
        <div className="page-head__title">
          <h1>Mi trabajo</h1>
          <span className="page-head__sub">
            {data.sprint.name} · quedan {data.sprint.daysLeft} días
          </span>
        </div>
        <label className="search">
          <Search size={15} />
          <input placeholder="Buscar ticket…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </header>

      {free.length > 0 && (
        <div className="banner">
          <span className="banner__text">
            Tenés {free.length} {free.length === 1 ? 'ticket libre' : 'tickets libres'} para arrancar ahora.
          </span>
          <span className="banner__aside">Nadie más está tocando sus archivos.</span>
          <span className="spacer" />
          <button className="btn btn--primary" onClick={() => start(free[0])}>
            Empezar con {free[0].id}
          </button>
        </div>
      )}

      <div className="grid-main">
        <div className="stack">
          <section className="card light" aria-label="Mis tickets">
            <table className="table">
              <thead>
                <tr>
                  <th>Estado</th>
                  <th>Ticket</th>
                  <th>Depende de / contexto</th>
                  <th />
                  <th />
                </tr>
              </thead>
              <tbody>
                <tr className="table-group">
                  <td colSpan={5}>Para hacer ({groups.todo.length})</td>
                </tr>
                {rows(groups.todo)}
                {groups.review.length > 0 && (
                  <tr className="table-group">
                    <td colSpan={5}>En review ({groups.review.length})</td>
                  </tr>
                )}
                {rows(groups.review)}
                {groups.done.length > 0 && (
                  <tr className="table-group">
                    <td colSpan={5}>
                      <button
                        className="btn btn--ghost btn--sm"
                        style={{ marginLeft: -10 }}
                        aria-expanded={showDone}
                        onClick={() => setShowDone(!showDone)}
                      >
                        {showDone ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        Listos este sprint ({groups.done.length})
                      </button>
                    </td>
                  </tr>
                )}
                {showDone && rows(groups.done)}
                {groups.todo.length + groups.review.length + groups.done.length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty">
                      Ningún ticket coincide con “{query}”.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
          <div className="legend">
            <span className="legend__item">
              <StatePill ticket={{ status: 'por_hacer', availability: 'libre' }} /> nadie toca sus archivos
            </span>
            <span className="legend__item">
              <StatePill ticket={{ status: 'por_hacer', availability: 'bloqueado' }} /> espera a otro ticket
            </span>
            <span className="legend__item">
              <StatePill ticket={{ status: 'por_hacer', availability: 'choca' }} /> otra rama edita los mismos archivos
            </span>
            <span className="legend__item faint">Tocá cualquier fila para ver el ticket completo.</span>
          </div>
        </div>

        <aside className="stack">
          <section className="card light-2 card--pad stack" style={{ gap: 12 }} aria-label="Tus PRs">
            <div className="row">
              <GitPullRequest size={17} />
              <h2 className="card__title">Tus PRs</h2>
              <span className="spacer" />
              <Link to="/pull-requests?tab=mias" className="small strong link">
                Ver todas
              </Link>
            </div>
            {data.myPrs.map((pr) => (
              <MyPrItem key={pr.id} pr={pr} />
            ))}
          </section>

          {data.toReview.length > 0 && (
            <Link to="/pull-requests" className="card light-2 card--pad row" style={{ gap: 12 }}>
              <span className="nav-link__count" style={{ marginLeft: 0, height: 26, minWidth: 26, fontSize: 13 }}>
                {data.toReview.length}
              </span>
              <div>
                <div className="strong">PRs esperan tu review</div>
                <div className="small muted">
                  {data.toReview.map((p) => `#${p.id}`).join(', ')} · la más vieja espera hace {waitingFor(data.toReview[0].waitingSince)}
                </div>
              </div>
              <span className="spacer" />
              <ArrowRight size={16} />
            </Link>
          )}

          <section className="card light-2 card--pad" aria-label="Ahora en el equipo">
            <h2 className="card__title" style={{ marginBottom: 6 }}>
              Ahora en el equipo
            </h2>
            <div className="team-list">
              {data.presence.map((p) => (
                <div key={p.personId} className="team-item">
                  <Avatar person={person(p.personId)} />
                  <div style={{ minWidth: 0 }}>
                    <div>
                      <span className="team-item__name">{person(p.personId).name}</span>{' '}
                      <span className="team-item__meta">· {timeAgo(p.since)}</span>
                    </div>
                    <div className="team-item__branch">{p.branch}</div>
                    <div className="team-item__meta">editando {p.files.join(', ')}</div>
                  </div>
                </div>
              ))}
            </div>
            <Link to="/arbol" className="btn btn--primary btn--block" style={{ marginTop: 10 }}>
              Ver árbol en vivo <ArrowRight size={15} />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Context({ t, person }: { t: TicketView; person: (id: string) => Person }) {
  const st = ticketState(t);
  let body: ReactNode = <span className="dep__note">—</span>;
  if (st === 'bloqueado' && t.blockedBy) {
    body = (
      <div className="stack" style={{ gap: 2 }}>
        <div className="dep">
          <Avatar person={person(t.blockedBy.ticket.assigneeId)} size="sm" />
          <TicketTag id={t.blockedBy.ticket.id} />
          <span>{person(t.blockedBy.ticket.assigneeId).name}</span>
        </div>
        <span className="dep__note">
          {t.blockedBy.reason}
          {t.blockedBy.pr ? ` hace ${waitingFor(t.blockedBy.pr.waitingSince)}` : ''}
        </span>
      </div>
    );
  } else if (st === 'choca' && t.clash) {
    body = (
      <div className="stack" style={{ gap: 2 }}>
        <span className="dep__note">
          {t.clash.people.map((p) => person(p.personId).name).join(' y ')} {t.clash.people.length > 1 ? 'están' : 'está'} editando
        </span>
        <span className="strong">{t.clash.files.join(', ')}</span>
      </div>
    );
  } else if (st === 'en_review' && t.pr) {
    body = (
      <div className="stack" style={{ gap: 4 }}>
        <div className="dep">
          <span className="tag">PR #{t.pr.id}</span>
          <PrStatusPill status={t.pr.status} />
        </div>
        {t.pr.lastReview ? (
          <span className="dep__note">
            {t.pr.lastReview.reviewer.name} {DECISION_LABEL[t.pr.lastReview.decision].toLowerCase()} {timeAgo(t.pr.lastReview.submittedAt)}
          </span>
        ) : (
          <span className="dep__note">esperando review hace {waitingFor(t.pr.waitingSince)}</span>
        )}
      </div>
    );
  } else if (st === 'en_curso' && t.branch) {
    body = <span className="team-item__branch">{t.branch}</span>;
  } else if (st === 'libre') {
    body = <span className="dep__note">Sin dependencias · nadie toca sus archivos</span>;
  } else if (st === 'listo') {
    body = <span className="dep__note">Mergeado a main {t.pr ? `(PR #${t.pr.id})` : ''}</span>;
  }
  return body;
}

function RowAction({ t, onStart }: { t: TicketView; onStart: () => void }) {
  const st = ticketState(t);
  if (st === 'libre')
    return (
      <button className="btn btn--primary" onClick={onStart}>
        Empezar
      </button>
    );
  if (st === 'bloqueado')
    return (
      <Link to={`/tickets/${t.id}`} className="btn btn--muted-ink">
        Ver bloqueo
      </Link>
    );
  if (st === 'choca')
    return (
      <Link to={`/tickets/${t.id}`} className="btn btn--outline-ink">
        Ver choque
      </Link>
    );
  if (st === 'en_review' && t.pr)
    return (
      <Link to={`/pull-requests/${t.pr.id}`} className="btn btn--outline-ink">
        {t.pr.lastReview ? 'Ver review' : 'Ver PR'}
      </Link>
    );
  if (st === 'en_curso')
    return (
      <Link to={`/tickets/${t.id}`} className="btn btn--outline-ink">
        Seguir
      </Link>
    );
  return null;
}

export function MyPrItem({ pr }: { pr: PrSummary }) {
  const r = pr.lastReview;
  return (
    <Link to={`/pull-requests/${pr.id}`} className="my-pr">
      <div className="row" style={{ gap: 8 }}>
        <span className="strong">
          #{pr.id} {pr.title}
        </span>
        <span className="spacer" />
        <PrStatusPill status={pr.status} />
      </div>
      {r ? (
        <>
          <div className="small muted">
            {r.reviewer.name} {DECISION_LABEL[r.decision].toLowerCase()} {timeAgo(r.submittedAt)} · {r.counts.cumple} de {pr.requirementsTotal} requisitos
            cumplen
          </div>
          <VerdictBar counts={r.counts} total={pr.requirementsTotal} />
        </>
      ) : (
        <div className="small muted">Sin review todavía · espera hace {waitingFor(pr.waitingSince)}</div>
      )}
    </Link>
  );
}
