import { currentProject, withProject } from '@dripmetric/db';
import { extractKey, originAllowed, resolveKey } from './auth.js';
import { IngestError, unauthorised } from './errors.js';
import type { IngestRequest, IngestResponse } from './types.js';

/**
 * GET /v1/settings — the few project settings the browser SDK needs (brief section 6).
 *
 * The SDK asks for this once, after consent allows sending, to learn which paths are
 * key pages (where forms, rage clicks and speed are captured) and which paths map to a
 * meaning (where a page title may be sent). Without it, interaction capture never
 * starts and the forms-and-friction signal is silently missing for every install on a
 * different origin from the API — which is every real install.
 *
 * The reply carries no personal data and nothing the key's holder does not already
 * know: it is a list of their own URL patterns. It is still keyed, so the patterns are
 * not readable by anyone who happens to know the host.
 */
export interface ClientSettings {
  keyPages: string[];
  rulePaths: string[];
}

export async function handleSettings(
  request: Omit<IngestRequest, 'body'> & { key?: string | undefined },
): Promise<IngestResponse> {
  try {
    return await run(request);
  } catch (error) {
    if (error instanceof IngestError) {
      return {
        status: error.status,
        body: { error: { code: error.code, message: error.message } },
        ...(Object.keys(error.headers).length > 0 ? { headers: error.headers } : {}),
      };
    }
    throw error;
  }
}

async function run(
  request: Omit<IngestRequest, 'body'> & { key?: string | undefined },
): Promise<IngestResponse> {
  const token = extractKey({ ...request, body: '' }, request.key);
  if (!token) {
    throw unauthorised('No API key. Send it as a bearer token or as `key` in the query string.');
  }
  const key = await resolveKey(token);

  const settings = await withProject(key.projectId, async (db) => {
    const project = await currentProject(db);
    if (!originAllowed(key.kind, request.headers['origin'], project.settings.allowedOrigins)) {
      throw unauthorised('That origin is not on this project’s allow-list.');
    }
    const rules = await db.query<{ pattern: string; is_key_page: boolean }>(
      `SELECT pattern, is_key_page FROM url_rules WHERE project_id = $1 ORDER BY position, id`,
      [db.projectId],
    );
    return {
      keyPages: rules.filter((r) => r.is_key_page).map((r) => r.pattern),
      rulePaths: rules.map((r) => r.pattern),
    } satisfies ClientSettings;
  });

  return {
    status: 200,
    body: settings,
    // Short, so a founder who adds a rule sees it take effect within the hour, and
    // long enough that a busy site does not ask on every page view.
    headers: { 'cache-control': 'private, max-age=300' },
  };
}
