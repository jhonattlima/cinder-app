export function isExpectedOAuthRedirect(returnedUrl: string, redirectTo: string): boolean {
  try {
    const returned = new URL(returnedUrl);
    const expected = new URL(redirectTo);
    const normalizePath = (pathname: string) => pathname.replace(/\/+$/, '') || '/';
    return returned.protocol === expected.protocol && returned.hostname === expected.hostname && normalizePath(returned.pathname) === normalizePath(expected.pathname);
  } catch {
    return false;
  }
}
