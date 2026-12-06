export const ANON_TOKEN_COOKIE = 'rd_anon_token';
export const ANON_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

export function getAnonCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: ANON_TOKEN_MAX_AGE_SECONDS,
  };
}
