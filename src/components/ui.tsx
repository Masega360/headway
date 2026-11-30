import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Circle,
  CircleDashed,
  GitMerge,
  Hourglass,
  MoonStar,
  Pencil,
  PlayCircle,
  X,
  XCircle,
} from 'lucide-react';
import type { Availability, Person, PrStatus, ReviewDecision, Ticket, TicketStatus, Verdict } from '../types';

// ---------- avatar ----------
export function Avatar({ person, size }: { person: Pick<Person, 'name'>; size?: 'sm' | 'lg' }) {
  return (
    <span className={`avatar${size ? ` avatar--${size}` : ''}`} title={person.name} aria-hidden>
      {person.name[0]}
    </span>
  );
}

// ---------- ticket status ----------
type StateKey = Availability | Exclude<TicketStatus, 'por_hacer'>;

export const STATE_LABEL: Record<StateKey, string> = {
  libre: 'Libre',
  bloqueado: 'Bloqueado',
  choca: 'Choca',
  en_curso: 'En curso',
  en_review: 'En review',
  listo: 'Listo',
};

export const STATE_HELP: Record<StateKey, string> = {
  libre: 'Nadie más está tocando sus archivos: podés arrancar ya.',
  bloqueado: 'Depende de otro ticket que todavía no terminó.',
  choca: 'Otra rama abierta está editando los mismos archivos. Si arrancás, vas a tener conflictos.',
  en_curso: 'Tiene una rama creada y alguien trabajando.',
  en_review: 'Tiene una PR abierta esperando o con review.',
  listo: 'Mergeado a main.',
};

const STATE_ICON: Record<StateKey, ReactNode> = {
  libre: <Circle size={13} strokeWidth={2.6} />,
  bloqueado: <MoonStar size={13} strokeWidth={2.4} />,
  choca: <X size={13} strokeWidth={3} />,
  en_curso: <PlayCircle size={13} strokeWidth={2.4} />,
  en_review: <Hourglass size={13} strokeWidth={2.4} />,
  listo: <CheckCircle2 size={13} strokeWidth={2.4} />,
};

export function ticketState(t: Pick<Ticket, 'status' | 'availability'>): StateKey {
  return t.status === 'por_hacer' ? (t.availability ?? 'libre') : t.status;
}

export function StatePill({ ticket, withHelp }: { ticket: Pick<Ticket, 'status' | 'availability'>; withHelp?: boolean }) {
  const key = ticketState(ticket);
  return (
    <span className={`pill pill--${key}`} data-tip={withHelp ? STATE_HELP[key] : undefined}>
      {STATE_ICON[key]}
      {STATE_LABEL[key]}
    </span>
  );
}

export function TicketTag({ id, link = true }: { id: string; link?: boolean }) {
  return link ? (
    <Link to={`/tickets/${id}`} className="tag" onClick={(e) => e.stopPropagation()}>
      {id}
    </Link>
  ) : (
    <span className="tag">{id}</span>
  );
}

// ---------- verdicts ----------
export const VERDICT_LABEL: Record<Verdict | 'pendiente', string> = {
  cumple: 'Cumple',
  cambios: 'Necesita cambios',
  no_cumple: 'No cumple',
  pendiente: 'Sin revisar',
};

export const VERDICT_ICON: Record<Verdict | 'pendiente', ReactNode> = {
  cumple: <Check size={13} strokeWidth={3} />,
  cambios: <Pencil size={12} strokeWidth={2.6} />,
  no_cumple: <X size={13} strokeWidth={3} />,
  pendiente: <CircleDashed size={13} strokeWidth={2.4} />,
};

export function VerdictPill({ verdict }: { verdict: Verdict | 'pendiente' }) {
  return (
    <span className={`pill pill--${verdict}`}>
      {VERDICT_ICON[verdict]}
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

export const DECISION_LABEL: Record<ReviewDecision, string> = {
  aprobar: 'Aprobó',
  cambios: 'Pidió cambios',
  rechazar: 'Rechazó',
};

export const PR_STATUS_LABEL: Record<PrStatus, string> = {
  esperando_review: 'Esperando review',
  cambios_pedidos: 'Cambios pedidos',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
  mergeada: 'Mergeada',
};

const PR_STATUS_ICON: Record<PrStatus, ReactNode> = {
  esperando_review: <Hourglass size={13} strokeWidth={2.4} />,
  cambios_pedidos: <Pencil size={12} strokeWidth={2.6} />,
  aprobada: <Check size={13} strokeWidth={3} />,
  rechazada: <XCircle size={13} strokeWidth={2.4} />,
  mergeada: <GitMerge size={13} strokeWidth={2.4} />,
};

export function PrStatusPill({ status }: { status: PrStatus }) {
  return (
    <span className={`pill pill--pr-${status}`}>
      {PR_STATUS_ICON[status]}
      {PR_STATUS_LABEL[status]}
    </span>
  );
}

/** One segment per requirement, colored by the last review's verdict. */
export function VerdictBar({ counts, total }: { counts?: Record<Verdict, number>; total: number }) {
  const segs: string[] = [];
  if (counts) {
    for (const v of ['cumple', 'cambios', 'no_cumple'] as Verdict[]) for (let i = 0; i < counts[v]; i++) segs.push(v);
  }
  while (segs.length < total) segs.push('');
  return (
    <div className="verdict-bar" aria-hidden>
      {segs.map((s, i) => (
        <span key={i} className={s} />
      ))}
    </div>
  );
}

// ---------- menu ----------
export function Menu({ trigger, children }: { trigger: (open: () => void) => ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      {trigger(() => setOpen((o) => !o))}
      {open && <div className="menu" role="menu">{children(() => setOpen(false))}</div>}
    </div>
  );
}

// ---------- toasts ----------
type Toast = { id: number; text: string };
const ToastCtx = createContext<(text: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <CheckCircle2 size={18} color="#2fbf4a" />
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

export function PageSkeleton() {
  return (
    <div className="page">
      <div className="skeleton" style={{ height: 40, width: 280 }} />
      <div className="skeleton" style={{ height: 56 }} />
      <div className="skeleton" style={{ height: 340 }} />
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="page">
      <div className="callout callout--red">
        <XCircle size={18} />
        <div>
          <div className="strong">No pudimos cargar esto</div>
          <div className="small muted">{message}</div>
        </div>
      </div>
    </div>
  );
}
