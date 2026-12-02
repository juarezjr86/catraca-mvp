import bcrypt from 'bcryptjs';
import { pool } from './db.js';

export const SEED_USERS = [
  {
    id: 'usr_org_a',
    name: 'Organizador A',
    email: 'org-a@catraca.local',
    password: 'OrgA123!',
    role: 'organizer' as const,
  },
  {
    id: 'usr_org_b',
    name: 'Organizador B',
    email: 'org-b@catraca.local',
    password: 'OrgB123!',
    role: 'organizer' as const,
  },
  {
    id: 'usr_part_1',
    name: 'Participante Seed',
    email: 'participante@catraca.local',
    password: 'Part123!',
    role: 'participant' as const,
  },
];

export async function runSeed(): Promise<void> {
  for (const user of SEED_USERS) {
    const hash = await bcrypt.hash(user.password, 10);
    await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING`,
      [user.id, user.name, user.email.toLowerCase(), hash, user.role]
    );
  }
}
