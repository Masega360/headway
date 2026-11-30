// Minimal mock backend: an Express app over the in-memory data in ./data.ts.
import express, { type Request, type Response } from 'express';
import {
  ME,
  activity,
  branches,
  connectors,
  people,
  presence,
  pullRequests,
  sprint,
  tickets,
  treeDays,
} from './data';
import type {
  PersonId,
  PrDetail,
  PrSummary,
  PullRequest,
  Review,
  ReviewDecision,
  Ticket,
  TicketView,
  Verdict,
} from '../src/types';

const state = { loggedIn: false, onboarded: false };

const person = (id: PersonId) => people.find((p) => p.id === id)!;
const findTicket = (id: string) => tickets.find((t) => t.id === id);
const findPr = (id: number) => pullRequests.find((p) => p.id === id);

function prSummary(pr: PullRequest): PrSummary {
  const ticket = findTicket(pr.ticketId)!;
  const last = pr.reviews.at(-1);
  const counts: Record<Verdict, number> = { cumple: 0, cambios: 0, no_cumple: 0 };
  if (last) for (const v of Object.values(last.requirementVerdicts)) counts[v]++;
  return {
    id: pr.id,
    title: pr.title,
    author: person(pr.authorId),
    ticketId: pr.ticketId,
    branch: pr.branch,
    status: pr.status,
    waitingSince: pr.waitingSince,
    openedAt: pr.openedAt,
    reviewerIds: pr.reviewerIds,
    reviewers: pr.reviewerIds.map(person),
    clashesWith: pr.clashesWith,
    clashFiles: pr.clashFiles,
    blocksTickets: pr.blocksTickets,
    additions: pr.additions,
    deletions: pr.deletions,
    requirementsTotal: ticket.requirements.length,
    lastReview: last && {
      reviewer: person(last.reviewerId),
      decision: last.decision,
      submittedAt: last.submittedAt,
      counts,
      verdicts: last.requirementVerdicts,
    },
  };
}

function ticketView(t: Ticket): TicketView {
  const view: TicketView = { ...t, assignee: person(t.assigneeId) };
  const pr = t.prId ? findPr(t.prId) : undefined;
  if (pr) view.pr = prSummary(pr);

  if (t.status === 'por_hacer' && t.dependsOn.length) {
    const dep = findTicket(t.dependsOn[0])!;
    const depPr = dep.prId ? findPr(dep.prId) : undefined;
    const reason = depPr
      ? `PR #${depPr.id} de ${person(depPr.authorId).name} esperando review`
      : `${person(dep.assigneeId).name} todavía no lo terminó`;
    view.blockedBy = { ticket: dep, pr: depPr && prSummary(depPr), reason };
  }

  if (t.status === 'por_hacer') {
    const touching = presence.filter(
      (p) => p.personId !== t.assigneeId && p.files.some((f) => t.probableFiles.some((pf) => pf.endsWith(f))),
    );
    if (touching.length) {
      const files = [...new Set(touching.flatMap((p) => p.files.filter((f) => t.probableFiles.some((pf) => pf.endsWith(f)))))];
      const firstPr = pullRequests.find((pr) => pr.branch === touching[0].branch);
      view.clash = {
        people: touching,
        files,
        suggestion: firstPr
          ? `Esperá a que se mergee #${firstPr.id} o coordiná con ${person(touching[0].personId).name} antes de arrancar.`
          : `Coordiná con ${touching.map((p) => person(p.personId).name).join(' y ')} antes de arrancar.`,
      };
    }
  }
  return view;
}

function prDetail(pr: PullRequest): PrDetail {
  return {
    ...prSummary(pr),
    base: pr.base,
    description: pr.description,
    checks: pr.checks,
    files: pr.files,
    reviews: pr.reviews,
    ticket: findTicket(pr.ticketId)!,
  };
}

function notFound(res: Response, what: string) {
  res.status(404).json({ error: `${what} no existe` });
}

export function createApi() {
  const app = express();
  app.use(express.json());

  // Small delay so loading states are visible, like a real API.
  app.use((_req, _res, next) => setTimeout(next, 120));

  app.get('/session', (_req, res) => {
    res.json({ loggedIn: state.loggedIn, onboarded: state.onboarded, user: person(ME), connectors });
  });

  app.post('/login', (_req, res) => {
    state.loggedIn = true;
    res.json({ loggedIn: true, onboarded: state.onboarded, user: person(ME), connectors });
  });

  app.post('/logout', (_req, res) => {
    state.loggedIn = false;
    res.json({ ok: true });
  });

  app.post('/onboarding/done', (_req, res) => {
    state.onboarded = true;
    res.json({ ok: true });
  });

  app.get('/connectors', (_req, res) => res.json(connectors));

  app.post('/connectors/:id/toggle', (req, res) => {
    const c = connectors.find((x) => x.id === req.params.id);
    if (!c) return notFound(res, 'El conector');
    c.connected = !c.connected;
    c.lastSync = new Date().toISOString();
    res.json(connectors);
  });

  app.get('/people', (_req, res) => res.json(people));

  app.get('/my-work', (_req, res) => {
    const mine = tickets.filter((t) => t.assigneeId === ME).map(ticketView);
    const myPrs = pullRequests.filter((p) => p.authorId === ME).map(prSummary);
    const toReview = pullRequests
      .filter((p) => p.reviewerIds.includes(ME) && p.status === 'esperando_review')
      .map(prSummary);
    res.json({ sprint, tickets: mine, myPrs, toReview, presence, people });
  });

  app.get('/tickets/:id', (req, res) => {
    const t = findTicket(req.params.id);
    if (!t) return notFound(res, 'El ticket');
    const nextFree = tickets.find(
      (x) => x.assigneeId === t.assigneeId && x.id !== t.id && x.status === 'por_hacer' && x.availability === 'libre',
    );
    res.json({ ticket: ticketView(t), nextFree: nextFree && ticketView(nextFree), people });
  });

  app.post('/tickets/:id/start', (req, res) => {
    const t = findTicket(req.params.id);
    if (!t) return notFound(res, 'El ticket');
    const slug = t.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    t.status = 'en_curso';
    t.availability = undefined;
    t.branch = `${t.id.toLowerCase()}-${slug}`;
    t.updatedAt = new Date().toISOString();
    if (!branches.some((b) => b.name === t.branch)) {
      branches.push({
        name: t.branch,
        personId: t.assigneeId,
        ticketId: t.id,
        note: 'recién creada',
        clash: false,
        startDay: 4.9,
        commits: [],
        files: [],
      });
    }
    activity.unshift({ at: new Date().toISOString(), kind: 'branch', text: `${person(t.assigneeId).name} creó la rama ${t.branch}` });
    res.json({ ticket: ticketView(t) });
  });

  app.post('/notify', (req: Request, res) => {
    const to: PersonId[] = req.body?.to ?? [];
    res.json({ ok: true, sentTo: to.map((id) => person(id).name) });
  });

  app.get('/sprint', (_req, res) => {
    res.json({ sprint, people, tickets: tickets.map(ticketView), activity, prs: pullRequests.map(prSummary) });
  });

  app.get('/prs', (_req, res) => {
    res.json({ me: ME, prs: pullRequests.map(prSummary) });
  });

  app.get('/prs/:id', (req, res) => {
    const pr = findPr(Number(req.params.id));
    if (!pr) return notFound(res, 'La PR');
    res.json({ me: ME, pr: prDetail(pr), people });
  });

  app.post('/prs/:id/reviews', (req, res) => {
    const pr = findPr(Number(req.params.id));
    if (!pr) return notFound(res, 'La PR');
    const body = req.body as Pick<Review, 'decision' | 'comment' | 'requirementVerdicts' | 'marks'>;
    const decisions: ReviewDecision[] = ['aprobar', 'cambios', 'rechazar'];
    if (!decisions.includes(body.decision)) {
      return res.status(400).json({ error: 'Elegí aprobar, pedir cambios o rechazar' });
    }
    const review: Review = {
      id: `rv-${pr.id}-${pr.reviews.length + 1}`,
      reviewerId: ME,
      decision: body.decision,
      comment: body.comment ?? '',
      requirementVerdicts: body.requirementVerdicts ?? {},
      marks: body.marks ?? [],
      submittedAt: new Date().toISOString(),
    };
    pr.reviews.push(review);
    pr.status = body.decision === 'aprobar' ? 'aprobada' : body.decision === 'cambios' ? 'cambios_pedidos' : 'rechazada';
    const verb = body.decision === 'aprobar' ? 'aprobó' : body.decision === 'cambios' ? 'pidió cambios en' : 'rechazó';
    activity.unshift({ at: review.submittedAt, kind: 'review', text: `${person(ME).name} ${verb} la PR #${pr.id} de ${person(pr.authorId).name}` });
    res.json({ me: ME, pr: prDetail(pr), people });
  });

  app.post('/prs/:id/re-review', (req, res) => {
    const pr = findPr(Number(req.params.id));
    if (!pr) return notFound(res, 'La PR');
    pr.status = 'esperando_review';
    pr.waitingSince = new Date().toISOString();
    activity.unshift({ at: pr.waitingSince, kind: 'review', text: `${person(pr.authorId).name} pidió re-review de #${pr.id}` });
    res.json({ me: ME, pr: prDetail(pr), people });
  });

  app.post('/prs/:id/reassign', (req, res) => {
    const pr = findPr(Number(req.params.id));
    if (!pr) return notFound(res, 'La PR');
    const to = req.body?.reviewerId as PersonId;
    pr.reviewerIds = [to];
    activity.unshift({ at: new Date().toISOString(), kind: 'review', text: `El review de #${pr.id} pasó a ${person(to).name}` });
    res.json({ pr: prSummary(pr) });
  });

  app.get('/tree', (_req, res) => {
    const counts = new Map<string, number>();
    for (const b of branches) for (const f of b.files) counts.set(f, (counts.get(f) ?? 0) + 1);
    const hotFiles = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([file, n]) => ({ file, branches: n }));
    res.json({ days: treeDays, branches, hotFiles, people, tickets: tickets.map(ticketView) });
  });

  return app;
}
