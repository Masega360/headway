// Shared between the mock backend (server/) and the frontend (src/).

export type PersonId = 'martin' | 'ana' | 'juan' | 'sofi';

export interface Person {
  id: PersonId;
  name: string;
  role: string;
}

/** Linear workflow state. */
export type TicketStatus = 'por_hacer' | 'en_curso' | 'en_review' | 'listo';

/**
 * What Headway adds on top of Linear for a ticket that is still "por hacer":
 * can I start it right now, is it waiting on someone, or will it clash with an open branch?
 */
export type Availability = 'libre' | 'bloqueado' | 'choca';

export interface Requirement {
  id: string;
  text: string;
}

export interface Ticket {
  id: string; // TP6-40
  title: string;
  description: string;
  assigneeId: PersonId;
  status: TicketStatus;
  availability?: Availability; // only for por_hacer
  priority: 'urgente' | 'alta' | 'media' | 'baja';
  estimate: number; // story points
  labels: string[];
  requirements: Requirement[];
  dependsOn: string[];
  blocks: string[];
  probableFiles: string[];
  branch?: string;
  prId?: number;
  updatedAt: string;
}

export type CheckStatus = 'ok' | 'fail' | 'running';

export type PrStatus = 'esperando_review' | 'cambios_pedidos' | 'aprobada' | 'rechazada' | 'mergeada';

export type DiffLineType = 'hunk' | 'ctx' | 'add' | 'del';

export interface DiffLine {
  type: DiffLineType;
  oldNo?: number;
  newNo?: number;
  content: string;
}

export interface DiffFile {
  path: string;
  change: 'modified' | 'added';
  lines: DiffLine[];
}

/** A reviewer's verdict for one requirement, or for one code fragment against a requirement. */
export type Verdict = 'cumple' | 'cambios' | 'no_cumple';

/** "These lines of this file meet / need changes for / fail this requirement". */
export interface CodeMark {
  id: string;
  path: string;
  from: number; // index into DiffFile.lines (inclusive)
  to: number; // inclusive
  requirementId: string;
  verdict: Verdict;
  comment: string;
}

export type ReviewDecision = 'aprobar' | 'cambios' | 'rechazar';

export interface Review {
  id: string;
  reviewerId: PersonId;
  decision: ReviewDecision;
  comment: string;
  requirementVerdicts: Record<string, Verdict>;
  marks: CodeMark[];
  submittedAt: string;
}

export interface PullRequest {
  id: number;
  title: string;
  authorId: PersonId;
  ticketId: string;
  branch: string;
  base: string;
  openedAt: string;
  waitingSince: string; // when it started waiting on a review
  reviewerIds: PersonId[];
  status: PrStatus;
  clashesWith: number[];
  clashFiles: string[];
  blocksTickets: string[];
  checks: { name: string; status: CheckStatus }[];
  additions: number;
  deletions: number;
  description: string;
  files: DiffFile[];
  reviews: Review[];
}

export interface Presence {
  personId: PersonId;
  state: string; // "en review", "editando"
  branch: string;
  files: string[];
  since: string;
}

export interface ActivityItem {
  at: string;
  text: string;
  kind: 'branch' | 'pr' | 'clash' | 'review' | 'merge';
}

export interface Branch {
  name: string;
  personId?: PersonId;
  ticketId?: string;
  prId?: number;
  note: string;
  clash: boolean;
  /** day index (0 = lun 14 ... 5 = ahora) where the branch leaves main */
  startDay: number;
  commits: number[]; // day positions (fractional allowed)
  files: string[];
}

export interface SprintInfo {
  name: string;
  range: string;
  daysLeft: number;
  totalDays: number;
  /** remaining story points per working day, ideal vs real */
  burndown: { day: string; ideal: number; real: number | null }[];
}

export interface Connector {
  id: 'linear' | 'github';
  name: string;
  workspace: string;
  connected: boolean;
  detail: string;
  lastSync: string;
}

/** Tickets as the frontend gets them: with the PR status folded in. */
export interface TicketView extends Ticket {
  assignee: Person;
  pr?: PrSummary;
  blockedBy?: { ticket: Ticket; pr?: PrSummary; reason: string };
  clash?: { people: Presence[]; files: string[]; suggestion: string };
}

export interface PrSummary {
  id: number;
  title: string;
  author: Person;
  ticketId: string;
  branch: string;
  status: PrStatus;
  waitingSince: string;
  openedAt: string;
  reviewerIds: PersonId[];
  reviewers: Person[];
  clashesWith: number[];
  clashFiles: string[];
  blocksTickets: string[];
  additions: number;
  deletions: number;
  requirementsTotal: number;
  lastReview?: {
    reviewer: Person;
    decision: ReviewDecision;
    submittedAt: string;
    counts: Record<Verdict, number>;
    verdicts: Record<string, Verdict>;
  };
}

export interface PrDetail extends PrSummary {
  base: string;
  description: string;
  checks: { name: string; status: CheckStatus }[];
  files: DiffFile[];
  reviews: Review[];
  ticket: Ticket;
}
