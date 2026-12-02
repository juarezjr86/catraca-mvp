import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { setSessionCookie, clearSessionCookie } from '../auth.js';

export const authRouter = Router();

authRouter.get('/login', (_req, res) => {
  res.render('login', { error: null });
});

authRouter.post('/login', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');

  const result = await pool.query(
    'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
    [email]
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    res.status(401).render('login', { error: 'E-mail ou senha inválidos.' });
    return;
  }

  setSessionCookie(res, {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });

  if (user.role === 'organizer') {
    res.redirect('/organizer');
  } else {
    res.redirect('/');
  }
});

authRouter.get('/register', (_req, res) => {
  res.render('register', { error: null });
});

authRouter.post('/register', async (req, res) => {
  const name = String(req.body.name ?? '').trim();
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');

  if (!name || !email || !password) {
    res.status(400).render('register', { error: 'Preencha todos os campos.' });
    return;
  }

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    res.status(409).render('register', { error: 'E-mail já cadastrado.' });
    return;
  }

  const id = `usr_${crypto.randomBytes(6).toString('hex')}`;
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, 'participant')`,
    [id, name, email, hash]
  );

  setSessionCookie(res, { id, name, email, role: 'participant' });
  res.redirect('/');
});

authRouter.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.redirect('/');
});
