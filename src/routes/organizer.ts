import { Router } from 'express';
import { requireOrganizer } from '../auth.js';
import {
  createEvent,
  listOrganizerEvents,
  getOrganizerEvent,
  updateEvent,
  publishEvent,
} from '../services/events.js';

export const organizerRouter = Router();
organizerRouter.use('/organizer', requireOrganizer);

function parsePriceCents(raw: unknown): number {
  const normalized = String(raw ?? '').replace(',', '.').trim();
  const num = Number(normalized);
  if (Number.isNaN(num) || num <= 0) return 0;
  return Math.round(num * 100);
}

organizerRouter.get('/organizer', async (req, res) => {
  const events = await listOrganizerEvents(req.user!.id);
  res.render('organizer-list', { events, error: null });
});

organizerRouter.post('/organizer/events', async (req, res) => {
  const capacity = Number(req.body.capacity);
  const priceCents = parsePriceCents(req.body.price);
  try {
    const event = await createEvent(req.user!.id, {
      name: String(req.body.name ?? ''),
      startsAt: String(req.body.startsAt ?? ''),
      location: String(req.body.location ?? ''),
      capacity,
      priceCents,
    });
    res.redirect(`/organizer/events/${event.id}`);
  } catch (err: unknown) {
    const events = await listOrganizerEvents(req.user!.id);
    const message = err instanceof Error ? err.message : 'Erro ao criar evento.';
    res.status(422).render('organizer-list', { events, error: message });
  }
});

organizerRouter.get('/organizer/events/:id', async (req, res) => {
  const event = await getOrganizerEvent(req.params.id, req.user!.id);
  if (!event) {
    res.status(403).send('Evento não encontrado ou acesso negado.');
    return;
  }
  res.render('organizer-event', { event, error: null, success: null });
});

organizerRouter.post('/organizer/events/:id/edit', async (req, res) => {
  const capacity = Number(req.body.capacity);
  const priceCents = parsePriceCents(req.body.price);
  try {
    await updateEvent(req.params.id, req.user!.id, {
      name: String(req.body.name ?? ''),
      startsAt: String(req.body.startsAt ?? ''),
      location: String(req.body.location ?? ''),
      capacity,
      priceCents,
    });
    res.redirect(`/organizer/events/${req.params.id}`);
  } catch (err: unknown) {
    const event = await getOrganizerEvent(req.params.id, req.user!.id);
    if (!event) {
      res.status(403).send('Evento não encontrado ou acesso negado.');
      return;
    }
    const message = err instanceof Error ? err.message : 'Erro ao editar evento.';
    res.status(422).render('organizer-event', { event, error: message, success: null });
  }
});

organizerRouter.post('/organizer/events/:id/publish', async (req, res) => {
  try {
    await publishEvent(req.params.id, req.user!.id);
    res.redirect(`/organizer/events/${req.params.id}`);
  } catch (err: unknown) {
    const event = await getOrganizerEvent(req.params.id, req.user!.id);
    if (!event) {
      res.status(403).send('Evento não encontrado ou acesso negado.');
      return;
    }
    const message = err instanceof Error ? err.message : 'Erro ao publicar evento.';
    res.status(422).render('organizer-event', { event, error: message, success: null });
  }
});
