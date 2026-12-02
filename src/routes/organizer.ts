import { Router } from 'express';
import { requireOrganizer } from '../auth.js';
import {
  createEvent,
  listOrganizerEvents,
  getOrganizerEvent,
  updateEvent,
  publishEvent,
  cancelEvent,
} from '../services/events.js';
import { getEventPanel, performCheckin } from '../services/checkin.js';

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
  const event = await getOrganizerEvent(String(req.params.id), req.user!.id);
  if (!event) {
    res.status(403).send('Evento não encontrado ou acesso negado.');
    return;
  }
  const panel = await getEventPanel(event.id, event.capacity, event.status);
  const checkinMessage = typeof req.query.checkin === 'string' ? req.query.checkin : null;
  res.render('organizer-event', { event, panel, checkinMessage, error: null, success: null });
});

organizerRouter.post('/organizer/events/:id/checkin', async (req, res) => {
  const eventId = String(req.params.id);
  try {
    const message = await performCheckin(eventId, req.user!.id, String(req.body.code ?? ''));
    res.redirect(`/organizer/events/${eventId}?checkin=${encodeURIComponent(message)}`);
  } catch (err: unknown) {
    res.status(403).send(err instanceof Error ? err.message : 'Acesso negado.');
  }
});

organizerRouter.post('/organizer/events/:id/cancel', async (req, res) => {
  const eventId = String(req.params.id);
  try {
    await cancelEvent(eventId, req.user!.id);
    res.redirect(`/organizer/events/${eventId}`);
  } catch (err: unknown) {
    const event = await getOrganizerEvent(eventId, req.user!.id);
    if (!event) {
      res.status(403).send('Evento não encontrado ou acesso negado.');
      return;
    }
    const panel = await getEventPanel(event.id, event.capacity, event.status);
    const message = err instanceof Error ? err.message : 'Erro ao cancelar evento.';
    res.status(422).render('organizer-event', { event, panel, checkinMessage: null, error: message, success: null });
  }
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
    const panel = await getEventPanel(event.id, event.capacity, event.status);
    const message = err instanceof Error ? err.message : 'Erro ao editar evento.';
    res.status(422).render('organizer-event', { event, panel, checkinMessage: null, error: message, success: null });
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
    const panel = await getEventPanel(event.id, event.capacity, event.status);
    const message = err instanceof Error ? err.message : 'Erro ao publicar evento.';
    res.status(422).render('organizer-event', { event, panel, checkinMessage: null, error: message, success: null });
  }
});
