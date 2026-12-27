/**
 * Is this string shaped like a uuid?
 *
 * Postgres raises `invalid input syntax for type uuid` when a non-uuid string is
 * compared with a `uuid` column, so a mistyped project id in a URL would be a 500
 * rather than "there is nothing here". Every lookup by a public id checks the shape
 * first and treats anything else as "no such row".
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function looksLikeUuid(value: string): boolean {
  return UUID.test(value);
}
