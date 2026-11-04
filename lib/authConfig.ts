/**
 * Sign in with Apple needs an Apple Services ID + key (see docs/APPLE-SIGNIN-SETUP.md).
 * Until David finishes that enrollment, the button stays hidden client-side.
 */
export function isAppleSignInEnabled(): boolean {
  return process.env.NEXT_PUBLIC_APPLE_SIGNIN_ENABLED === "true";
}
