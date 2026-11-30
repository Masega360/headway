import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronRight, Info, Search } from 'lucide-react';
import { timeAgo, useApi, waitingFor } from '../api';
import type { PrSummary } from '../types';
import { Avatar, DECISION_LABEL, ErrorBox, PageSkeleton, PrStatusPill, TicketTag, VerdictBar } from '../components/ui';

type Tab = 'revisar' | 'mias' | 'todas';
type Sort = 'urgente' | 'vieja' | 'nueva';

const hours = (iso: string) => (Date.now() - new Date(iso).getTime()) / 3_600_000;
const isOpen = (p: PrSummary) => p.status !== 'mergeada' && p.status !== 'rechazada';
const urgency = (p: PrSummary) =>
  (isOpen(p) ? 1000 : 0) + p.blocksTickets.length * 100 + (p.clashesWith.length ? 50 : 0) + hours(p.waitingSince);

export function PullRequests() {
  const { data, error } = useApi<{ me: string; prs: PrSummary[] }>('/prs');
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'revisar';
  const [onlyClash, setOnlyClash] = useState(false);
  const [onlyBlocking, setOnlyBlocking] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('urgente');
  const navigate = useNavigate();

  const lists = useMemo(() => {
    if (!data) return null;
    const me = data.me;
    return {
      revisar: data.prs.filter((p) => p.reviewerIds.includes(me as never) && p.status === 'esperando_review'),
      mias: data.prs.filter((p) => p.author.id === me),
      todas: data.prs,
    };
  }, [data]);

  if (error) return <ErrorBox message={error} />;
  if (!data || !lists) return <PageSkeleton />;

  const base = lists[tab];
  const q = query.trim().toLowerCase();
  const rows = base
    .filter((p) => !onlyClash || p.clashesWith.length > 0)
    .filter((p) => !onlyBlocking || p.blocksTickets.length > 0)
    .filter((p) => !q || `#${p.id} ${p.title} ${p.ticketId} ${p.author.name}`.toLowerCase().includes(q))
    .sort((a, b) =>
      sort === 'urgente'
        ? urgency(b) - urgency(a)
        : sort === 'vieja'
          ? hours(b.waitingSince) - hours(a.waitingSince)
          : hours(a.waitingSince) - hours(b.waitingSince),
    );

  const setTab = (t: Tab) => setParams(t === 'revisar' ? {} : { tab: t }, { replace: true });
  const tabs: { key: Tab; label: string }[] = [
    { key: 'revisar', label: 'Para revisar' },
    { key: 'mias', label: 'Mis PRs' },
    { key: 'todas', label: 'Todas' },
  ];
  const clashCount = base.filter((p) => p.clashesWith.length).length;
  const blockingCount = base.filter((p) => p.blocksTickets.length).length;

  return (
    <div className="page">
      <header className="page-head">
        <div className="page-head__title">
          <h1>Pull Requests</h1>
          <span className="page-head__sub">
            {lists.revisar.length} {lists.revisar.length === 1 ? 'PR te espera' : 'PRs te esperan'} para review
          </span>
        </div>
      </header>

      <section className="stack" style={{ gap: 12 }} aria-label="Tus PRs">
        <div className="row">
          <h2 className="section-title">Tus PRs</h2>
          <span className="small muted">lo que abriste vos y en qué quedó cada review</span>
        </div>
        <div className="my-prs">
          {lists.mias.map((pr) => (
            <Link key={pr.id} to={`/pull-requests/${pr.id}`} className="pr-card light">
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <div className="stack" style={{ gap: 4 }}>
                  <span className="pr-card__title">
                    #{pr.id} {pr.title}
                  </span>
                  <span className="row small muted" style={{ gap: 6 }}>
                    <TicketTag id={pr.ticketId} link={false} /> abierta {timeAgo(pr.openedAt)}
                  </span>
                </div>
                <span className="spacer" />
                <PrStatusPill status={pr.status} />
              </div>
              {pr.lastReview ? (
                <>
                  <div className="row small" style={{ gap: 8 }}>
                    <Avatar person={pr.lastReview.reviewer} size="sm" />
                    <span>
                      <b>{pr.lastReview.reviewer.name}</b> {DECISION_LABEL[pr.lastReview.decision].toLowerCase()} {timeAgo(pr.lastReview.submittedAt)}
                    </span>
                  </div>
                  <VerdictBar counts={pr.lastReview.counts} total={pr.requirementsTotal} />
                  <div className="row small muted" style={{ gap: 12 }}>
                    <span>
                      <span className="dot dot--cumple" /> {pr.lastReview.counts.cumple} cumplen
                    </span>
                    {pr.lastReview.counts.cambios > 0 && (
                      <span>
                        <span className="dot dot--cambios" /> {pr.lastReview.counts.cambios} con cambios
                      </span>
                    )}
                    {pr.lastReview.counts.no_cumple > 0 && (
                      <span>
                        <span className="dot dot--no_cumple" /> {pr.lastReview.counts.no_cumple} no cumplen
                      </span>
                    )}
                    <span className="spacer" />
                    <span className="strong link">
                      Ver review <ArrowRight size={13} style={{ verticalAlign: -2 }} />
                    </span>
                  </div>
                </>
              ) : (
                <div className="small muted">
                  Esperando review de {pr.reviewers.map((r) => r.name).join(', ')} hace {waitingFor(pr.waitingSince)}
                </div>
              )}
            </Link>
          ))}
        </div>
      </section>

      <section className="stack" style={{ gap: 12 }}>
        <div className="row row--wrap" style={{ gap: 12 }}>
          <div className="tabs" role="tablist" aria-label="Qué PRs ver">
            {tabs.map((t) => (
              <button key={t.key} role="tab" className="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
                {t.label}
                <span className="chip__count">{lists[t.key].length}</span>
              </button>
            ))}
          </div>
          <span className="spacer" />
          <label className="search">
            <Search size={15} />
            <input placeholder="Buscar PR, ticket o persona…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>

        <div className="row row--wrap" style={{ gap: 10 }}>
          <div className="chips" role="group" aria-label="Filtros">
            <button className="chip chip--toggle" aria-pressed={onlyClash} onClick={() => setOnlyClash(!onlyClash)}>
              Con choque <span className="chip__count">{clashCount}</span>
            </button>
            <button className="chip chip--toggle" aria-pressed={onlyBlocking} onClick={() => setOnlyBlocking(!onlyBlocking)}>
              Bloquean a alguien <span className="chip__count">{blockingCount}</span>
            </button>
            <span
              className="row small muted"
              style={{ gap: 4 }}
              data-tip="Choque: dos PRs abiertas modifican el mismo archivo. La que se mergee segunda va a tener conflictos."
            >
              <Info size={14} /> ¿Qué es un choque?
            </span>
          </div>
          <span className="spacer" />
          <label className="row small muted" style={{ gap: 6 }}>
            Ordenar
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="urgente">Más urgente primero</option>
              <option value="vieja">La que más espera primero</option>
              <option value="nueva">Más nuevas primero</option>
            </select>
          </label>
        </div>

        <section className="card" style={{ overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Pull request</th>
                <th>Ticket</th>
                <th>Esperando</th>
                <th>Ramas</th>
                <th>Impacto</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const mine = p.author.id === data.me;
                const canReview = !mine && isOpen(p);
                return (
                  <tr key={p.id} className="clickable" onClick={() => navigate(`/pull-requests/${p.id}`)}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <Avatar person={p.author} />
                        <div className="stack" style={{ gap: 1 }}>
                          <span className="pr-title">
                            #{p.id} {p.title}
                          </span>
                          <span className="small faint">{mine ? 'vos' : p.author.name}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="muted">
                        <TicketTag id={p.ticketId} />
                      </span>
                    </td>
                    <td className="mono small">{isOpen(p) ? waitingFor(p.waitingSince) : '—'}</td>
                    <td>
                      {p.clashesWith.length > 0 ? (
                        <div className="stack" style={{ gap: 3 }}>
                          <span className="clash-badge" data-tip={`#${p.id} y #${p.clashesWith.join(', #')} modifican ${p.clashFiles.join(', ')}`}>
                            ✕ Choca con #{p.clashesWith.join(', #')}
                          </span>
                          <span className="small faint mono">{p.clashFiles.map((f) => f.split('/').pop()).join(', ')}</span>
                        </div>
                      ) : (
                        <span className="small faint">sin choques</span>
                      )}
                    </td>
                    <td className="small">
                      {p.blocksTickets.length ? (
                        <span className="blocks-text">Bloquea a {p.blocksTickets.join(', ')}</span>
                      ) : (
                        <span className="faint">—</span>
                      )}
                    </td>
                    <td>
                      <PrStatusPill status={p.status} />
                    </td>
                    <td style={{ textAlign: 'right', width: 130 }} onClick={(e) => e.stopPropagation()}>
                      <Link to={`/pull-requests/${p.id}`} className={`btn ${canReview ? 'btn--primary' : 'btn--secondary'}`}>
                        {canReview ? 'Revisar' : 'Ver'} <ChevronRight size={14} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty">
                    {tab === 'revisar' && !q && !onlyBlocking && !onlyClash
                      ? '¡Nada para revisar! 🎉'
                      : 'Ninguna PR coincide con estos filtros.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </section>
    </div>
  );
}
