export function isExpectedOAuthRedirect(returnedUrl: string, redirectTo: string): boolean {
  try {
    const returned = new URL(returnedUrl);
    const expected = new URL(redirectTo);
    return returned.protocol === expected.protocol && returned.hostname === expected.hostname && returned.pathname === expected.pathname;
  } catch {
    return false;
  }
}
