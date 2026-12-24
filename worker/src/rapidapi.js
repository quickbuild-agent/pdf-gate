/** Constant-time UTF-8 string compare (equal length only). */
export function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(String(a));
  const bb = enc.encode(String(b));
  if (ab.length !== bb.length) return false;
  let acc = 0;
  for (let i = 0; i < ab.length; i++) acc |= ab[i] ^ bb[i];
  return acc === 0;
}

export function rapidApiBypassAllowed(env, headerValue) {
  const configuredSecret = env.RAPIDAPI_PROXY_SECRET;
  if (typeof configuredSecret !== 'string' || configuredSecret.length === 0) return false;
  if (headerValue == null || headerValue === '') return false;
  return constantTimeEqual(headerValue, configuredSecret);
}