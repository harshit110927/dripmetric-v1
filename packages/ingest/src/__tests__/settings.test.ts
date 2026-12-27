import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closePools, withProject } from '@dripmetric/db';
import { handleSettings } from '../settings.js';
import { ensureMigrated, newFixture, resetData, type Fixture } from './helpers.js';

/**
 * GET /v1/settings (M27).
 *
 * The browser SDK cannot start capturing forms, rage clicks or page speed until it
 * knows which paths are key pages, so this endpoint is what turns that signal on for
 * every install that is not on our own origin — which is every real install.
 */
describe('GET /v1/settings', () => {
  let fx: Fixture;

  beforeAll(ensureMigrated);
  beforeEach(async () => {
    await resetData();
    fx = await newFixture();
    await withProject(fx.project.live.id, async (db) => {
      await db.exec(
        `INSERT INTO url_rules (project_id, pattern, canonical, is_key_page, position)
         VALUES ($1, '/pricing', 'Pricing Viewed', true, 0),
                ($1, '/docs/*', 'Docs Viewed', false, 1)`,
        [db.projectId],
      );
    });
  });
  afterAll(closePools);

  const ask = (key: string | undefined, origin?: string) =>
    handleSettings({
      headers: origin ? { origin } : {},
      receivedAt: new Date('2026-12-27T10:00:00Z'),
      key,
    });

  it('answers a publishable key with its key pages and rule paths', async () => {
    const response = await ask(fx.publishableKey);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      keyPages: ['/pricing'],
      rulePaths: ['/pricing', '/docs/*'],
    });
  });

  it('accepts the key as a bearer token too', async () => {
    const response = await handleSettings({
      headers: { authorization: `Bearer ${fx.publishableKey}` },
      receivedAt: new Date('2026-12-27T10:00:00Z'),
    });
    expect(response.status).toBe(200);
  });

  it('refuses a request with no key, and one with a key that is not ours', async () => {
    expect((await ask(undefined)).status).toBe(401);
    expect((await ask('pk_live_notarealkeyatall')).status).toBe(401);
  });

  it('obeys the origin allow-list, like /v1/batch', async () => {
    await withProject(fx.project.live.id, (db) =>
      db.exec(
        `UPDATE projects SET settings = jsonb_set(settings, '{allowedOrigins}', $2::jsonb)
          WHERE id = $1`,
        [db.projectId, JSON.stringify(['https://acme.com'])],
      ),
    );
    expect((await ask(fx.publishableKey, 'https://acme.com')).status).toBe(200);
    expect((await ask(fx.publishableKey, 'https://evil.example')).status).toBe(401);
  });

  it('returns empty lists for a project with no rules rather than failing', async () => {
    await withProject(fx.project.live.id, (db) =>
      db.exec('DELETE FROM url_rules WHERE project_id = $1', [db.projectId]),
    );
    const response = await ask(fx.publishableKey);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ keyPages: [], rulePaths: [] });
  });
});
