/**
 * Validates a password against the policy:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one number
 *
 * Requirement 1.7
 */
export function isValidPassword(password: string): boolean {
  if (password.length < 8) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  return true;
}
