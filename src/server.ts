import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { runMigrations } from './db.js';
import { runSeed } from './seed.js';
import { attachUser, requireOrganizer } from './auth.js';
import { authRouter } from './routes/auth.js';

export function createApp() {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(process.cwd(), 'src', 'views'));

  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());
  app.use(cookieParser());
  app.use(attachUser);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(authRouter);

  app.get('/organizer', requireOrganizer, (_req, res) => {
    res.send('Área do Organizador');
  });

  app.get('/', (_req, res) => {
    res.send('Catraca Vitrine');
  });

  return app;
}

const isMain = process.argv[1]?.endsWith('server.js') || process.argv[1]?.endsWith('server.ts');
if (isMain) {
  const port = Number(process.env.PORT ?? 3000);
  runMigrations()
    .then(() => runSeed())
    .then(() => {
      const app = createApp();
      app.listen(port, () => {
        console.log(`Catraca listening on port ${port}`);
      });
    })
    .catch((err) => {
      console.error('Startup failed:', err);
      process.exit(1);
    });
}
