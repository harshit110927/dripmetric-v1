import type { NextRequest } from 'next/server';
import { settingsRoute, preflight } from '@/lib/ingest-adapter';

/** GET /v1/settings — the project settings the browser SDK needs (brief section 6). */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return settingsRoute(request);
}

export async function OPTIONS(request: NextRequest) {
  return preflight(request);
}
