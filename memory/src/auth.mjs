const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function acceptedToken(data, env, now = Date.now()/1000) {
  const aud = Array.isArray(data?.aud) ? data.aud : [data?.aud];
  return Boolean(data?.active === true && data.iss === env.ISSUER &&
    aud.includes(env.RESOURCE_URL) && data.client_id === env.OAUTH_CLIENT_ID &&
    typeof data.sub === "string" && uuid.test(data.sub) && data.sub === env.MEMORY_OWNER_ID &&
    typeof data.exp === "number" && data.exp > now &&
    typeof data.scope === "string" && data.scope.split(/\s+/).includes("memory:read"));
}
export async function authenticate(request, env, http = fetch) {
  if (env.MEMORY_ENABLED !== "true" || !env.OAUTH_CLIENT_ID || !env.MEMORY_OWNER_ID ||
      !env.INTROSPECTION_ID || !env.INTROSPECTION_SECRET || !env.ISSUER?.startsWith("https://") ||
      !env.RESOURCE_URL?.startsWith("https://")) return null;
  const token = request.headers.get("Authorization")?.match(/^Bearer ([^\s]{1,4096})$/i)?.[1];
  if (!token) return null;
  try {
    const response = await http(new URL("/oauth/introspect",env.ISSUER), {
      method:"POST", redirect:"error", signal:AbortSignal.timeout(5000),
      headers:{"Authorization":"Basic "+btoa(env.INTROSPECTION_ID+":"+env.INTROSPECTION_SECRET),
        "Content-Type":"application/x-www-form-urlencoded"},
      body:new URLSearchParams({token})
    });
    if (!response.ok) return null;
    const result = await response.json();
    return acceptedToken(result,env) ? result.sub : null;
  } catch { return null; }
}
