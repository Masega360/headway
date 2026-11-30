import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  GitBranch,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { post, timeAgo, useApi } from '../api';
import type { CodeMark, DiffFile, Person, PrDetail, Requirement, Review, ReviewDecision, Verdict } from '../types';
import {
  Avatar,
  DECISION_LABEL,
  ErrorBox,
  PageSkeleton,
  PrStatusPill,
  TicketTag,
  VERDICT_ICON,
  VERDICT_LABEL,
  VerdictPill,
  useToast,
} from '../components/ui';
import { LinearIcon } from '../components/Layout';

interface PrData {
  me: string;
  pr: PrDetail;
  people: Person[];
}

export function PullRequestReview() {
  const { id = '' } = useParams();
  const { data, error, setData } = useApi<PrData>(`/prs/${id}`);
  if (error) return <ErrorBox message={error} />;
  if (!data) return <PageSkeleton />;
  return <ReviewView key={data.pr.id} data={data} onUpdate={setData} />;
}

// ---------------------------------------------------------------------------

const VERDICTS: Verdict[] = ['cumple', 'cambios', 'no_cumple'];
const SEVERITY: Record<Verdict, number> = { cumple: 0, cambios: 1, no_cumple: 2 };
const worst = (vs: Verdict[]): Verdict | undefined =>
  vs.length ? vs.reduce((a, b) => (SEVERITY[b] > SEVERITY[a] ? b : a)) : undefined;

interface Draft {
  marks: CodeMark[];
  explicit: Record<string, Verdict>;
  decision: ReviewDecision | null;
  comment: string;
}
const emptyDraft: Draft = { marks: [], explicit: {}, decision: null, comment: '' };

function loadDraft(prId: number): Draft {
  try {
    const raw = localStorage.getItem(`headway.draft.${prId}`);
    return raw ? { ...emptyDraft, ...JSON.parse(raw) } : emptyDraft;
  } catch {
    return emptyDraft;
  }
}
function saveDraft(prId: number, d: Draft | null) {
  try {
    if (d) localStorage.setItem(`headway.draft.${prId}`, JSON.stringify(d));
    else localStorage.removeItem(`headway.draft.${prId}`);
  } catch {
    /* storage can be unavailable; the draft just won't survive a reload */
  }
}

interface Sel {
  path: string;
  from: number;
  to: number;
  anchor: number;
}

function ReviewView({ data, onUpdate }: { data: PrData; onUpdate: (d: PrData) => void }) {
  const { pr, me, people } = data;
  const toast = useToast();
  const mine = pr.author.id === me;
  const reviewMode = !mine && pr.status === 'esperando_review';
  const lastReview: Review | undefined = pr.reviews.at(-1);
  const reqs = pr.ticket.requirements;
  const reqIndex = (rid: string) => reqs.findIndex((r) => r.id === rid);
  const person = (pid: string) => people.find((p) => p.id === pid)!;

  const [draft, setDraft] = useState<Draft>(() => (reviewMode ? loadDraft(pr.id) : emptyDraft));
  useEffect(() => {
    if (reviewMode) saveDraft(pr.id, draft);
  }, [draft, pr.id, reviewMode]);

  const [sel, setSel] = useState<Sel | null>(null);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [cReq, setCReq] = useState<string | null>(null);
  const [cVerdict, setCVerdict] = useState<Verdict | null>(null);
  const [cComment, setCComment] = useState('');
  const [activeReq, setActiveReq] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const composerRef = useRef<HTMLDivElement>(null);

  const marks = reviewMode ? draft.marks : (lastReview?.marks ?? []);

  const verdictOf = (rid: string): Verdict | 'pendiente' => {
    if (!reviewMode) return lastReview?.requirementVerdicts[rid] ?? 'pendiente';
    return draft.explicit[rid] ?? worst(draft.marks.filter((m) => m.requirementId === rid).map((m) => m.verdict)) ?? 'pendiente';
  };
  const verdicts = reqs.map((r) => verdictOf(r.id));
  const counts = { cumple: 0, cambios: 0, no_cumple: 0, pendiente: 0 };
  verdicts.forEach((v) => counts[v]++);
  const suggested: ReviewDecision | null = counts.pendiente
    ? null
    : counts.cumple === reqs.length
      ? 'aprobar'
      : 'cambios';

  useEffect(() => {
    const up = () => setDragging(false);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeComposer();
    };
    window.addEventListener('mouseup', up);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('mouseup', up);
      window.removeEventListener('keydown', key);
    };
  }, []);

  useEffect(() => {
    if (sel && !dragging) composerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [sel, dragging]);

  function closeComposer() {
    setSel(null);
    setEditing(null);
    setCVerdict(null);
    setCComment('');
  }

  function startSelection(file: DiffFile, i: number, shift: boolean) {
    if (shift && sel && sel.path === file.path) {
      setSel({ ...sel, from: Math.min(sel.anchor, i), to: Math.max(sel.anchor, i) });
    } else {
      setSel({ path: file.path, from: i, to: i, anchor: i });
      setEditing(null);
      setCReq(activeReq);
      setCVerdict(null);
      setCComment('');
    }
    setDragging(true);
  }

  function extendSelection(file: DiffFile, i: number) {
    if (!dragging || !sel || sel.path !== file.path) return;
    setSel({ ...sel, from: Math.min(sel.anchor, i), to: Math.max(sel.anchor, i) });
  }

  function saveMark() {
    if (!sel || !cReq || !cVerdict) return;
    const m: CodeMark = {
      id: editing ?? `d${Date.now()}`,
      path: sel.path,
      from: sel.from,
      to: sel.to,
      requirementId: cReq,
      verdict: cVerdict,
      comment: cComment.trim(),
    };
    setDraft((d) => ({ ...d, marks: editing ? d.marks.map((x) => (x.id === editing ? m : x)) : [...d.marks, m] }));
    toast(`Marcado: ${VERDICT_LABEL[cVerdict].toLowerCase()} R${reqIndex(cReq) + 1}`);
    closeComposer();
  }

  function editMark(m: CodeMark) {
    setSel({ path: m.path, from: m.from, to: m.to, anchor: m.from });
    setEditing(m.id);
    setCReq(m.requirementId);
    setCVerdict(m.verdict);
    setCComment(m.comment);
  }

  function goToMark(m: CodeMark) {
    const fi = pr.files.findIndex((f) => f.path === m.path);
    const key = `${fi}-${m.from}`;
    document.getElementById(`L-${key}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setFlash(null);
    requestAnimationFrame(() => setFlash(key));
    setActiveReq(m.requirementId);
  }

  function setExplicit(rid: string, v: Verdict) {
    setDraft((d) => {
      const explicit = { ...d.explicit };
      if (explicit[rid] === v) delete explicit[rid];
      else explicit[rid] = v;
      return { ...d, explicit };
    });
  }

  async function submit() {
    if (!draft.decision) return;
    setSending(true);
    const requirementVerdicts: Record<string, Verdict> = {};
    reqs.forEach((r, i) => {
      const v = verdicts[i];
      if (v !== 'pendiente') requirementVerdicts[r.id] = v;
    });
    const res = await post<PrData>(`/prs/${pr.id}/reviews`, {
      decision: draft.decision,
      comment: draft.comment,
      requirementVerdicts,
      marks: draft.marks,
    });
    saveDraft(pr.id, null);
    setSending(false);
    toast(`Review enviada a ${pr.author.name}.`);
    onUpdate(res);
    window.dispatchEvent(new Event('headway:prs-changed'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function askReReview() {
    const res = await post<PrData>(`/prs/${pr.id}/re-review`);
    toast(`Le pedimos a ${lastReview ? person(lastReview.reviewerId).name : 'tu reviewer'} que vuelva a revisar.`);
    onUpdate(res);
  }

  const lineLabel = (file: DiffFile, from: number, to: number) => {
    const no = (i: number) => file.lines[i].newNo ?? file.lines[i].oldNo ?? i;
    return from === to ? `L${no(from)}` : `L${no(from)}–${no(to)}`;
  };
  const fileOf = (path: string) => pr.files.find((f) => f.path === path)!;
  const shortPath = (p: string) => p.split('/').pop()!;

  return (
    <div className="page" style={{ maxWidth: 1440 }}>
      <header className="stack" style={{ gap: 10 }}>
        <nav className="crumbs" aria-label="Migas">
          <Link to="/pull-requests">Pull Requests</Link> / <span>#{pr.id}</span>
        </nav>
        <div className="row row--wrap" style={{ gap: 12 }}>
          <h1 style={{ fontSize: 28 }}>
            {pr.title} <span style={{ color: 'var(--faint)', fontWeight: 500 }}>#{pr.id}</span>
          </h1>
          <PrStatusPill status={pr.status} />
          <span className="spacer" />
          <button className="btn btn--secondary" onClick={() => toast('En la versión real esto abre la PR en GitHub.')}>
            Ver en GitHub <ExternalLink size={14} />
          </button>
        </div>
        <div className="row row--wrap small muted" style={{ gap: 10 }}>
          <Avatar person={pr.author} size="sm" />
          <span>
            <b style={{ color: 'var(--text)' }}>{mine ? 'Vos' : pr.author.name}</b> quiere mergear
          </span>
          <span className="mono branch-ref">
            <GitBranch size={12} style={{ verticalAlign: -2 }} /> {pr.branch} → {pr.base}
          </span>
          <span>· abierta {timeAgo(pr.openedAt)}</span>
          <span>
            · <span className="add-count">+{pr.additions}</span> <span className="del-count">−{pr.deletions}</span>
          </span>
          <span>
            · ticket <span style={{ color: 'var(--text)' }}><TicketTag id={pr.ticketId} /></span>
          </span>
          <span>· reviewer: {pr.reviewers.map((r) => (r.id === me ? 'vos' : r.name)).join(', ')}</span>
        </div>
        <div className="checks">
          {pr.checks.map((c) => (
            <span key={c.name}>
              {c.status === 'ok' ? (
                <CheckCircle2 size={14} className="add-count" />
              ) : c.status === 'fail' ? (
                <XCircle size={14} className="del-count" />
              ) : (
                <Loader2 size={14} className="spin" />
              )}
              {c.name}
            </span>
          ))}
        </div>
      </header>

      {pr.clashesWith.length > 0 && (
        <div className="callout callout--red">
          <AlertTriangle size={18} className="icon-bad" />
          <div className="stack" style={{ gap: 2 }}>
            <span className="strong">Choca con #{pr.clashesWith.join(', #')}</span>
            <span className="small muted">
              Las dos PRs modifican {pr.clashFiles.join(', ')}. La que se mergee segunda va a tener que resolver el conflicto: conviene acordar el orden
              antes de aprobar.
            </span>
          </div>
          <span className="spacer" />
          {pr.clashesWith.map((c) => (
            <Link key={c} to={`/pull-requests/${c}`} className="btn btn--secondary btn--sm">
              Ver #{c}
            </Link>
          ))}
        </div>
      )}
      {pr.blocksTickets.length > 0 && pr.status !== 'mergeada' && (
        <div className="callout callout--yellow">
          <AlertTriangle size={18} className="icon-warn" />
          <span className="small">
            Esta PR bloquea a{' '}
            {pr.blocksTickets.map((t) => (
              <TicketTag key={t} id={t} />
            ))}
            . Revisarla destraba ese ticket.
          </span>
        </div>
      )}

      <div className="review-layout">
        {/* ---------------- diff ---------------- */}
        <div className="stack" style={{ gap: 14, minWidth: 0 }}>
          <section className="card card--pad stack" style={{ gap: 6 }}>
            <div className="row small faint" style={{ gap: 6 }}>
              <MessageSquareText size={14} /> Descripción de la PR
            </div>
            <p>{pr.description}</p>
          </section>

          {reviewMode && (
            <div className="callout callout--blue">
              <div className="stack" style={{ gap: 6 }}>
                <span className="strong">Revisá por requisito</span>
                <div className="hint-steps">
                  <span>
                    <b>1</b>Seleccioná líneas del diff (click, arrastrar o Shift+click)
                  </span>
                  <span>
                    <b>2</b>Elegí qué requisito del ticket toca ese código
                  </span>
                  <span>
                    <b>3</b>Marcá si cumple, necesita cambios o no cumple
                  </span>
                </div>
              </div>
            </div>
          )}

          <nav className="file-nav" aria-label="Archivos">
            {pr.files.map((f, fi) => {
              const n = marks.filter((m) => m.path === f.path).length;
              return (
                <a key={f.path} href={`#file-${fi}`}>
                  <FileCode2 size={13} />
                  {shortPath(f.path)}
                  <span className="add-count">+{f.lines.filter((l) => l.type === 'add').length}</span>
                  {n > 0 && <span className="chip__count">{n}</span>}
                </a>
              );
            })}
          </nav>

          {pr.files.map((file, fi) => (
            <section key={file.path} id={`file-${fi}`} className="diff" aria-label={file.path}>
              <div className="diff__head">
                <FileCode2 size={15} />
                <span>{file.path}</span>
                <span className="pill pill--listo" style={{ height: 20, fontSize: 11 }}>
                  {file.change === 'added' ? 'nuevo' : 'modificado'}
                </span>
                {pr.clashFiles.includes(file.path) && (
                  <span className="clash-badge" data-tip={`#${pr.clashesWith.join(', #')} también modifica este archivo`}>
                    ✕ también lo toca #{pr.clashesWith.join(', #')}
                  </span>
                )}
              </div>
              <div className="diff__body">
                {file.lines.map((line, i) => {
                  const key = `${fi}-${i}`;
                  const here = marks.filter((m) => m.path === file.path && i >= m.from && i <= m.to);
                  const ending = marks.filter((m) => m.path === file.path && m.to === i && m.id !== editing);
                  const selected = sel && sel.path === file.path && i >= sel.from && i <= sel.to;
                  const focus = activeReq && here.some((m) => m.requirementId === activeReq);
                  const cls = [
                    'dl',
                    `dl--${line.type}`,
                    selected ? 'dl--selected' : '',
                    !selected && here.length ? `dl--m-${worst(here.map((m) => m.verdict))}` : '',
                    flash === key ? 'dl--flash' : '',
                    focus ? 'dl--focus' : '',
                  ].join(' ');
                  const selectable = reviewMode && line.type !== 'hunk';
                  return (
                    <Fragment key={key}>
                      <div
                        id={`L-${key}`}
                        className={cls}
                        title={selectable ? 'Click para seleccionar · arrastrá o Shift+click para elegir varias líneas' : undefined}
                        onMouseDown={
                          selectable
                            ? (e) => {
                                e.preventDefault();
                                startSelection(file, i, e.shiftKey);
                              }
                            : undefined
                        }
                        onMouseEnter={selectable ? () => extendSelection(file, i) : undefined}
                      >
                        <span className="dl__mark" />
                        <span className="dl__no">{line.oldNo ?? ''}</span>
                        <span className="dl__no">{line.newNo ?? ''}</span>
                        <span className="dl__sign">{line.type === 'add' ? '+' : line.type === 'del' ? '−' : ''}</span>
                        <span className="dl__code">{line.type === 'hunk' ? line.content : highlight(line.content)}</span>
                      </div>
                      {ending.map((m) => (
                        <MarkCard
                          key={m.id}
                          m={m}
                          req={reqs[reqIndex(m.requirementId)]}
                          n={reqIndex(m.requirementId) + 1}
                          author={reviewMode ? 'Vos · borrador' : lastReview ? person(lastReview.reviewerId).name : ''}
                          lines={lineLabel(file, m.from, m.to)}
                          onEdit={reviewMode ? () => editMark(m) : undefined}
                          onDelete={
                            reviewMode ? () => setDraft((d) => ({ ...d, marks: d.marks.filter((x) => x.id !== m.id) })) : undefined
                          }
                        />
                      ))}
                      {reviewMode && sel && !dragging && sel.path === file.path && sel.to === i && (
                        <div ref={composerRef} className="composer stack" style={{ gap: 12 }} onMouseDown={(e) => e.stopPropagation()}>
                          <div className="row">
                            <span className="strong">
                              {editing ? 'Editar marca' : 'Nueva marca'} · {shortPath(file.path)} {lineLabel(file, sel.from, sel.to)}
                            </span>
                            <span className="spacer" />
                            <span className="small muted">
                              Esc para cancelar
                            </span>
                          </div>
                          <div className="stack" style={{ gap: 6 }}>
                            <span className="small strong">¿Qué requisito toca este código?</span>
                            <div className="req-pick" role="group">
                              {reqs.map((r, ri) => (
                                <button key={r.id} className="req-option" aria-pressed={cReq === r.id} onClick={() => setCReq(r.id)}>
                                  <span className="req-badge">R{ri + 1}</span>
                                  <span>{r.text}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="stack" style={{ gap: 6 }}>
                            <span className="small strong">¿Cómo está respecto a ese requisito?</span>
                            <div className="verdict-pick" role="group">
                              {VERDICTS.map((v) => (
                                <button key={v} className={`verdict-btn v-${v}`} aria-pressed={cVerdict === v} onClick={() => setCVerdict(v)}>
                                  {VERDICT_ICON[v]} {VERDICT_LABEL[v]}
                                </button>
                              ))}
                            </div>
                          </div>
                          <textarea
                            className="textarea"
                            placeholder={
                              cVerdict === 'cumple'
                                ? 'Comentario opcional'
                                : 'Contale qué falta o qué cambiarías (se lo mostramos al autor junto al código)'
                            }
                            value={cComment}
                            onChange={(e) => setCComment(e.target.value)}
                          />
                          <div className="row">
                            <span className="spacer" />
                            <button className="btn btn--ghost" onClick={closeComposer}>
                              Cancelar
                            </button>
                            <button className="btn btn--primary" disabled={!cReq || !cVerdict} onClick={saveMark}>
                              {editing ? 'Guardar cambios' : 'Guardar marca'}
                            </button>
                          </div>
                        </div>
                      )}
                    </Fragment>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* ---------------- requirements ---------------- */}
        <aside className="review-side" aria-label="Requisitos del ticket">
          {!reviewMode && lastReview && (
            <section className="card light card--pad stack" style={{ gap: 10 }}>
              <div className="row">
                <Avatar person={person(lastReview.reviewerId)} />
                <div>
                  <div className="strong">
                    {lastReview.reviewerId === me ? 'Vos' : person(lastReview.reviewerId).name} · {DECISION_LABEL[lastReview.decision].toLowerCase()}
                  </div>
                  <div className="small muted">{timeAgo(lastReview.submittedAt)}</div>
                </div>
              </div>
              {lastReview.comment && <p style={{ fontStyle: 'italic' }}>“{lastReview.comment}”</p>}
              {pr.status === 'esperando_review' && (
                <div className="callout callout--blue small">Pediste re-review: está de nuevo en la cola de {pr.reviewers.map((r) => r.name).join(', ')}.</div>
              )}
              {mine && pr.status === 'cambios_pedidos' && (
                <button className="btn btn--primary btn--block" onClick={askReReview}>
                  <RotateCcw size={15} /> Ya lo corregí · pedir re-review
                </button>
              )}
            </section>
          )}
          {!reviewMode && !lastReview && (
            <section className="card light card--pad small">
              {mine ? 'Todavía nadie revisó esta PR.' : 'Esta PR no se puede revisar ahora.'}
            </section>
          )}

          <section className="card light-2 card--pad stack" style={{ gap: 10 }}>
            <div className="row" style={{ gap: 6 }}>
              <LinearIcon size={14} />
              <span className="small strong">Requisitos del ticket · desde Linear</span>
            </div>
            <div>
              <TicketTag id={pr.ticket.id} /> <span className="strong">{pr.ticket.title}</span>
            </div>
            <div className="row small muted">
              {reqs.length - counts.pendiente} de {reqs.length} revisados
              <span className="spacer" />
              {counts.cumple > 0 && <span><span className="dot dot--cumple" /> {counts.cumple}</span>}
              {counts.cambios > 0 && <span><span className="dot dot--cambios" /> {counts.cambios}</span>}
              {counts.no_cumple > 0 && <span><span className="dot dot--no_cumple" /> {counts.no_cumple}</span>}
            </div>

            {reqs.map((r, ri) => (
              <RequirementCard
                key={r.id}
                r={r}
                n={ri + 1}
                verdict={verdicts[ri]}
                explicit={reviewMode ? draft.explicit[r.id] : undefined}
                active={activeReq === r.id}
                marks={marks.filter((m) => m.requirementId === r.id)}
                fileLabel={(m) => `${shortPath(m.path)} ${lineLabel(fileOf(m.path), m.from, m.to)}`}
                onFocus={() => setActiveReq(activeReq === r.id ? null : r.id)}
                onGo={goToMark}
                onSet={reviewMode ? (v) => setExplicit(r.id, v) : undefined}
              />
            ))}
          </section>

          {reviewMode && (
            <section className="card light card--pad stack" style={{ gap: 12 }} aria-label="Terminar review">
              <h2 className="card__title">Terminar review</h2>
              {counts.pendiente > 0 ? (
                <div className="callout callout--yellow small">
                  Te {counts.pendiente === 1 ? 'falta 1 requisito' : `faltan ${counts.pendiente} requisitos`} por revisar.
                </div>
              ) : (
                <div className="small muted">
                  Sugerido según los requisitos: <b>{suggested === 'aprobar' ? 'Aprobar' : 'Pedir cambios'}</b>
                </div>
              )}
              <div className="decision" role="group" aria-label="Decisión">
                <button
                  className="verdict-btn v-aprobar"
                  aria-pressed={draft.decision === 'aprobar'}
                  disabled={counts.cumple !== reqs.length}
                  title={counts.cumple !== reqs.length ? 'Para aprobar, todos los requisitos tienen que cumplir' : undefined}
                  onClick={() => setDraft((d) => ({ ...d, decision: 'aprobar' }))}
                >
                  <CheckCircle2 size={15} /> Aprobar
                </button>
                <button
                  className="verdict-btn v-cambios"
                  aria-pressed={draft.decision === 'cambios'}
                  onClick={() => setDraft((d) => ({ ...d, decision: 'cambios' }))}
                >
                  <RotateCcw size={15} /> Pedir cambios
                </button>
                <button
                  className="verdict-btn v-rechazar"
                  aria-pressed={draft.decision === 'rechazar'}
                  onClick={() => setDraft((d) => ({ ...d, decision: 'rechazar' }))}
                >
                  <XCircle size={15} /> Rechazar
                </button>
              </div>
              <textarea
                className="textarea"
                placeholder={`Comentario general para ${pr.author.name} (opcional)`}
                value={draft.comment}
                onChange={(e) => setDraft((d) => ({ ...d, comment: e.target.value }))}
              />
              <button className="btn btn--primary btn--lg btn--block" disabled={!draft.decision || sending} onClick={submit}>
                <Send size={15} /> {sending ? 'Enviando…' : `Enviar review a ${pr.author.name}`}
              </button>
              {(draft.marks.length > 0 || Object.keys(draft.explicit).length > 0) && (
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    setDraft(emptyDraft);
                    closeComposer();
                  }}
                >
                  <Trash2 size={13} /> Descartar borrador
                </button>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function RequirementCard({
  r,
  n,
  verdict,
  explicit,
  active,
  marks,
  fileLabel,
  onFocus,
  onGo,
  onSet,
}: {
  r: Requirement;
  n: number;
  verdict: Verdict | 'pendiente';
  explicit?: Verdict;
  active: boolean;
  marks: CodeMark[];
  fileLabel: (m: CodeMark) => string;
  onFocus: () => void;
  onGo: (m: CodeMark) => void;
  onSet?: (v: Verdict) => void;
}) {
  return (
    <div className={`req-card${active ? ' req-card--active' : ''}`}>
      <div className="req-card__top">
        <button className="req-badge" style={{ border: 0, cursor: 'pointer' }} onClick={onFocus} title="Resaltar su código en el diff">
          R{n}
        </button>
        <span style={{ flex: 1, fontSize: 13 }}>{r.text}</span>
      </div>
      <div className="row">
        <VerdictPill verdict={verdict} />
        {onSet && !explicit && marks.length > 0 && <span className="small muted">según tus marcas</span>}
      </div>
      {marks.length > 0 && (
        <div className="req-links">
          {marks.map((m) => (
            <button key={m.id} className="req-link" onClick={() => onGo(m)}>
              <span className={`dot dot--${m.verdict}`} />
              <span className="mono" style={{ fontSize: 11 }}>
                {fileLabel(m)}
              </span>
              <span className="muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                {m.comment || VERDICT_LABEL[m.verdict]}
              </span>
            </button>
          ))}
        </div>
      )}
      {marks.length === 0 && onSet && (
        <button className="req-link req-link--empty" onClick={onFocus}>
          {active ? 'Ahora seleccioná líneas en el diff →' : 'Sin código vinculado · tocá para vincular'}
        </button>
      )}
      {onSet && (
        <div className="req-verdicts" role="group" aria-label={`Veredicto de R${n}`}>
          {VERDICTS.map((v) => (
            <button
              key={v}
              className={`verdict-btn v-${v}`}
              aria-pressed={explicit === v}
              onClick={() => onSet(v)}
              title={`Marcar R${n} como "${VERDICT_LABEL[v]}" sin vincular código`}
            >
              {VERDICT_ICON[v]} {v === 'cambios' ? 'Cambios' : VERDICT_LABEL[v]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MarkCard({
  m,
  req,
  n,
  author,
  lines,
  onEdit,
  onDelete,
}: {
  m: CodeMark;
  req?: Requirement;
  n: number;
  author: string;
  lines: string;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className={`mark-card mark-card--${m.verdict} stack`} style={{ gap: 6 }} onMouseDown={(e) => e.stopPropagation()}>
      <div className="row row--wrap" style={{ gap: 8 }}>
        <span className="req-badge req-badge--soft">
          R{n}
        </span>
        <VerdictPill verdict={m.verdict} />
        <span className="small faint mono">{lines}</span>
        <span className="spacer" />
        <span className="small faint">{author}</span>
        {onEdit && (
          <button className="btn btn--ghost btn--sm" onClick={onEdit}>
            Editar
          </button>
        )}
        {onDelete && (
          <button className="btn btn--ghost btn--sm" onClick={onDelete} aria-label="Borrar marca">
            <Trash2 size={13} />
          </button>
        )}
      </div>
      {req && <div className="small muted">{req.text}</div>}
      {m.comment && <div>{m.comment}</div>}
    </div>
  );
}

// ---------- tiny syntax highlighter ----------
const TOKEN =
  /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(import|from|export|function|const|let|return|if|else|async|await|interface|type|new|throw|try|catch|default|true|false|null)\b|\b(\d+(?:\.\d+)?(?:px|ms)?)\b|(<\/?[A-Z][A-Za-z.]*|\b[A-Z][A-Za-z]+(?=[<(]))/g;

function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(code.slice(last, at));
    const cls = m[1] ? 'tok-c' : m[2] ? 'tok-s' : m[3] ? 'tok-k' : m[4] ? 'tok-n' : 'tok-t';
    out.push(
      <span key={at} className={cls}>
        {m[0]}
      </span>,
    );
    last = at + m[0].length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
