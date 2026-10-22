/** Keep only allowed keys from an untrusted object. */
export function pickFields<T extends Record<string, unknown>>(
  input: unknown,
  allowed: readonly string[]
): Partial<T> {
  if (!input || typeof input !== "object") return {};
  return Object.fromEntries(
    Object.entries(input as Record<string, unknown>).filter(([k]) => allowed.includes(k))
  ) as Partial<T>;
}

const PROTECTED = ["id", "created_at", "updated_at", "user_id", "submitted_by", "clerk_id", "created_by"];

/** Strip system-managed columns from a body that is otherwise spread into an update. */
export function stripProtected<T>(input: T): T {
  if (!input || typeof input !== "object") return input;
  return Object.fromEntries(
    Object.entries(input as Record<string, unknown>).filter(([k]) => !PROTECTED.includes(k))
  ) as T;
}
