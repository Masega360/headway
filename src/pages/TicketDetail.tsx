import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, Bell, CheckCircle2, ChevronDown, Copy, GitBranch, Lightbulb } from 'lucide-react';
import { post, timeAgo, useApi, waitingFor } from '../api';
import type { Person, TicketView } from '../types';
import {
  Avatar,
  DECISION_LABEL,
  ErrorBox,
  Menu,
  PageSkeleton,
  PrStatusPill,
  StatePill,
  TicketTag,
  VerdictPill,
  ticketState,
  useToast,
} from '../components/ui';
import { LinearIcon } from '../components/Layout';

interface TicketData {
  ticket: TicketView;
  nextFree?: TicketView;
  people: Person[];
}

const PRIORITY: Record<TicketView['priority'], string> = { urgente: 'Urgente', alta: 'Alta', media: 'Media', baja: 'Baja' };

export function TicketDetail() {
  const { id = '' } = useParams();
  const { data, error, reload } = useApi<TicketData>(`/tickets/${id}`);
  const navigate = useNavigate();
  const toast = useToast();

  if (error) return <ErrorBox message={error} />;
  if (!data) return <PageSkeleton />;

  const { ticket: t, nextFree } = data;
  const person = (pid: string) => data.people.find((p) => p.id === pid)!;
  const st = ticketState(t);

  async function start(force = false) {
    await post(`/tickets/${t.id}/start`);
    toast(force ? `Rama creada. Ojo: vas a tener que coordinar ${t.clash?.files.join(', ')}.` : `Rama creada para ${t.id}.`);
    reload();
  }

  return (
    <div className="page">
      <header>
        <nav className="crumbs" aria-label="Migas">
          <Link to="/mi-trabajo">Mi trabajo</Link> / <span>{t.id}</span>
        </nav>
        <div className="row row--wrap" style={{ gap: 12 }}>
          <h1 style={{ fontSize: 28 }}>
            <span className="mono muted" style={{ fontSize: 22, marginRight: 10 }}>
              {t.id}
            </span>
            {t.title}
          </h1>
          <StatePill ticket={t} withHelp />
        </div>
      </header>

      {st === 'choca' && t.clash && <ClashCard t={t} person={person} />}
      {st === 'bloqueado' && t.blockedBy && <BlockedCard t={t} person={person} />}
      {st === 'libre' && (
        <section className="card light card--pad row" style={{ gap: 14 }}>
          <CheckCircle2 size={22} className="icon-ok" />
          <div>
            <div className="strong">Podés arrancar ya</div>
            <div className="small muted">
              Nadie más está tocando {t.probableFiles.map((f) => f.split('/').pop()).join(', ')} y no depende de otro ticket.
            </div>
          </div>
          <span className="spacer" />
          <button className="btn btn--primary btn--lg" onClick={() => start()}>
            <GitBranch size={16} /> Empezar · crear rama
          </button>
        </section>
      )}
      {st === 'en_curso' && t.branch && <BranchCard branch={t.branch} />}
      {(st === 'en_review' || st === 'listo') && t.pr && (
        <section className="card light card--pad row row--wrap" style={{ gap: 14 }}>
          <div className="stack" style={{ gap: 4 }}>
            <div className="row">
              <span className="strong">
                PR #{t.pr.id} {t.pr.title}
              </span>
              <PrStatusPill status={t.pr.status} />
            </div>
            <div className="small muted">
              {t.pr.lastReview
                ? `${t.pr.lastReview.reviewer.name} ${DECISION_LABEL[t.pr.lastReview.decision].toLowerCase()} ${timeAgo(t.pr.lastReview.submittedAt)} · ${t.pr.lastReview.counts.cumple} de ${t.pr.requirementsTotal} requisitos cumplen`
                : `Esperando review hace ${waitingFor(t.pr.waitingSince)}`}
            </div>
          </div>
          <span className="spacer" />
          <Link to={`/pull-requests/${t.pr.id}`} className="btn btn--primary">
            {t.pr.lastReview ? 'Ver review por requisito' : 'Ver PR'} <ArrowRight size={15} />
          </Link>
        </section>
      )}

      <div className="grid-main">
        <section className="card light card--pad stack" aria-label="Ticket en Linear">
          <div className="row">
            <h2 className="card__title">Descripción</h2>
            <span className="row small muted" style={{ gap: 5 }}>
              <LinearIcon size={13} /> desde Linear · actualizado {timeAgo(t.updatedAt)}
            </span>
          </div>
          <p style={{ fontSize: 15, lineHeight: 1.6 }}>{t.description}</p>
          <div className="divider" />
          <div className="row">
            <h3 style={{ fontSize: 15 }}>Criterios de aceptación</h3>
            {t.pr?.lastReview && <span className="small muted">· según la review de {t.pr.lastReview.reviewer.name}</span>}
          </div>
          <ol className="req-list">
            {t.requirements.map((r, i) => (
              <li key={r.id}>
                <span className="req-num">R{i + 1}</span>
                <span style={{ flex: 1 }}>{r.text}</span>
                {t.pr?.lastReview && <VerdictPill verdict={t.pr.lastReview.verdicts[r.id] ?? 'pendiente'} />}
              </li>
            ))}
          </ol>
        </section>

        <aside className="stack">
          <section className="card light-2 card--pad stack" style={{ gap: 12 }}>
            <h2 className="card__title">Dependencias</h2>
            <dl className="kv">
              <dt>Depende de</dt>
              <dd>{t.dependsOn.length ? t.dependsOn.map((d) => <TicketTag key={d} id={d} />) : '—'}</dd>
              <dt>Bloquea a</dt>
              <dd>{t.blocks.length ? t.blocks.map((d) => <TicketTag key={d} id={d} />) : '—'}</dd>
              <dt>Archivos probables</dt>
              <dd>
                {t.probableFiles.length
                  ? t.probableFiles.map((f) => (
                      <span key={f} className="file-chip">
                        {f.split('/').pop()}
                      </span>
                    ))
                  : '—'}
              </dd>
            </dl>
            <div className="divider" />
            <dl className="kv">
              <dt>Asignado</dt>
              <dd>{t.assignee.name}</dd>
              <dt>Prioridad</dt>
              <dd>{PRIORITY[t.priority]}</dd>
              <dt>Estimación</dt>
              <dd>{t.estimate} pts</dd>
              <dt>Etiquetas</dt>
              <dd>
                {t.labels.map((l) => (
                  <span key={l} className="file-chip">
                    {l}
                  </span>
                ))}
              </dd>
            </dl>
          </section>

          {(st === 'choca' || st === 'bloqueado') && (
            <section className="card light-2 card--pad stack" style={{ gap: 10 }}>
              {st === 'choca' && (
                <button className="btn btn--outline-ink btn--block" onClick={() => start(true)}>
                  Crear rama igual
                </button>
              )}
              {nextFree ? (
                <>
                  <button className="btn btn--primary btn--block" onClick={() => navigate(`/tickets/${nextFree.id}`)}>
                    Tomar otro ticket libre
                  </button>
                  <div className="small muted">
                    Siguiente libre: <TicketTag id={nextFree.id} /> {nextFree.title}
                  </div>
                </>
              ) : (
                <div className="small muted">No tenés otros tickets libres.</div>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function ClashCard({ t, person }: { t: TicketView; person: (id: string) => Person }) {
  const toast = useToast();
  const clash = t.clash!;
  const names = clash.people.map((p) => person(p.personId).name);

  async function notify(ids: string[]) {
    await post('/notify', { to: ids, ticketId: t.id });
    const who = ids.map((i) => person(i).name).join(' y ');
    toast(`Le avisamos a ${who} que vas a tocar ${clash.files.join(', ')}.`);
  }

  return (
    <section className="card light card--pad stack" style={{ gap: 4 }}>
      <div className="row">
        <h2 className="card__title">
          {clash.people.length} {clash.people.length === 1 ? 'persona está tocando' : 'personas están tocando'} archivos de este ticket ahora
          mismo
        </h2>
        <span className="spacer" />
        <Menu
          trigger={(toggle) => (
            <button className="btn btn--primary" onClick={toggle} aria-haspopup="menu">
              <Bell size={15} /> Avisar a todos <ChevronDown size={14} />
            </button>
          )}
        >
          {(close) => (
            <>
              <button
                onClick={() => {
                  close();
                  void notify(clash.people.map((p) => p.personId));
                }}
              >
                Avisar a todos ({names.join(', ')})
              </button>
              {clash.people.map((p) => (
                <button
                  key={p.personId}
                  onClick={() => {
                    close();
                    void notify([p.personId]);
                  }}
                >
                  Avisar solo a {person(p.personId).name}
                </button>
              ))}
            </>
          )}
        </Menu>
      </div>
      <div>
        {clash.people.map((p) => (
          <div key={p.personId} className="person-row">
            <Avatar person={person(p.personId)} size="lg" />
            <div className="stack" style={{ gap: 2 }}>
              <div>
                <span className="strong">{person(p.personId).name}</span> <span className="mono small">· {p.branch}</span>
              </div>
              <div className="row small muted" style={{ gap: 6, flexWrap: 'wrap' }}>
                {p.files.map((f) => (
                  <span key={f} className={`file-chip${clash.files.includes(f) ? ' file-chip--bad' : ''}`}>
                    {f}
                  </span>
                ))}
                · último cambio {timeAgo(p.since)}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="callout callout--yellow" style={{ marginTop: 8 }}>
        <Lightbulb size={18} />
        <div className="stack" style={{ gap: 2 }}>
          <span className="strong">Sugerencia</span>
          <span className="small">{clash.suggestion}</span>
        </div>
        <span className="spacer" />
        <Link to="/arbol" className="btn btn--outline-ink btn--sm">
          Ver en el árbol
        </Link>
      </div>
      <p className="small muted" style={{ marginTop: 6 }}>
        ¿Qué es un choque? Otra rama abierta está modificando los mismos archivos que este ticket va a tocar. Si arrancás ahora, quien mergee segundo
        va a tener conflictos.
      </p>
    </section>
  );
}

function BlockedCard({ t, person }: { t: TicketView; person: (id: string) => Person }) {
  const toast = useToast();
  const b = t.blockedBy!;
  const reviewer = b.pr ? person(b.pr.reviewerIds[0]) : undefined;
  return (
    <section className="card light-2 card--pad stack" style={{ gap: 12 }}>
      <div className="row">
        <h2 className="card__title">Este ticket no puede avanzar todavía</h2>
      </div>
      <div className="chain">
        <div className="chain__node">
          <TicketTag id={t.id} link={false} />
          <div>
            <div className="strong">{t.title}</div>
            <div className="small muted">vos · por hacer</div>
          </div>
          <span className="spacer" />
          <StatePill ticket={t} />
        </div>
        <div className="chain__link">
          <ArrowDown size={13} /> espera a
        </div>
        <div className="chain__node">
          <TicketTag id={b.ticket.id} />
          <div>
            <div className="strong">{b.ticket.title}</div>
            <div className="small muted">{person(b.ticket.assigneeId).name}</div>
          </div>
          <span className="spacer" />
          <StatePill ticket={b.ticket} />
        </div>
        {b.pr && (
          <>
            <div className="chain__link">
              <ArrowDown size={13} /> espera a
            </div>
            <div className="chain__node chain__node--warn">
              <span className="tag">PR #{b.pr.id}</span>
              <div>
                <div className="strong">Sin review</div>
                <div className="small muted">Reviewer: {reviewer?.name}</div>
              </div>
              <span className="spacer" />
              <span className="strong">{waitingFor(b.pr.waitingSince)}</span>
            </div>
          </>
        )}
      </div>
      <div className="row row--wrap">
        {b.pr && (
          <Link to={`/pull-requests/${b.pr.id}`} className="btn btn--primary">
            Ver PR #{b.pr.id}
          </Link>
        )}
        {reviewer && (
          <button
            className="btn btn--outline-ink"
            onClick={async () => {
              await post('/notify', { to: [reviewer.id], ticketId: t.id });
              toast(`Le avisamos a ${reviewer.name} que #${b.pr!.id} te está bloqueando.`);
            }}
          >
            <Bell size={14} /> Avisar a {reviewer.name}
          </button>
        )}
      </div>
    </section>
  );
}

function BranchCard({ branch }: { branch: string }) {
  const [copied, setCopied] = useState(false);
  const cmd = `git fetch && git checkout ${branch}`;
  return (
    <section className="card light card--pad stack" style={{ gap: 10 }}>
      <div className="row">
        <GitBranch size={18} />
        <h2 className="card__title">Estás trabajando en esta rama</h2>
      </div>
      <div className="cmd">
        <code>{cmd}</code>
        <button
          className="btn btn--sm"
          style={{ background: 'rgba(255,255,255,.1)', color: '#fff' }}
          onClick={() => {
            void navigator.clipboard?.writeText(cmd);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          <Copy size={13} /> {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <p className="small muted">Headway avisa a tu equipo si alguien empieza a tocar los mismos archivos.</p>
    </section>
  );
}
