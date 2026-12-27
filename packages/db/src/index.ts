/**
 * The public surface of @dripmetric/db.
 *
 * Note what is NOT here: there is no bare `query`, and the pool is not re-exported.
 * Tenant data is reachable only through `withProject()`, or through the named,
 * logged escape hatch `withoutProject(reason, …)`. CLAUDE.md invariant 1, and
 * `src/__tests__/scoping.test.ts` is the proof.
 */
export { withProject, withoutProject, CROSS_PROJECT_REASONS } from './scope.js';
export type { ScopedDb, UnscopedDb, ScopeOptions, CrossProjectReason } from './scope.js';

export { closePools } from './pool.js';
export { dbEnv, resetDbEnvCache } from './env.js';
export type { DbEnv } from './env.js';

export * from './entitlements.js';
export * from './settings.js';
export * from './keys.js';
export {
  encrypt,
  decrypt,
  decryptText,
  lookupHash,
  sameSecret,
  maskTag,
  newProjectMaskingSecret,
  resetKeyringCache,
} from './crypto.js';
export type { Ciphertext } from './crypto.js';

export * from './uuid.js';
export * from './projects.js';
export * from './dictionary.js';
export * from './facts.js';
export * from './coverage.js';
export * from './changes.js';
export * from './funnel-reads.js';
export * from './serialize.js';
export * from './reveals.js';
export * from './people.js';
export * from './journey-reads.js';
export * from './dashboard-reads.js';
export * from './integrations.js';
export * from './alerts.js';
// Migrations, the schema reset and the `.env` loader live in @dripmetric/db/admin.
// They touch the filesystem and the schema, so the request path must not be able to
// reach them, and keeping them out of here means the web bundle cannot pull them in.
export * from './health-reads.js';
export * from './sources.js';
export * from './stripe.js';
export * from './datafast.js';
export * from './person-link.js';
export * from './members.js';
export * from './signup-guards.js';
export * from './audit-signup.js';
export * from './audit-flow.js';
export * from './report-error.js';
export * from './send-limits.js';
