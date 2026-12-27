const storageOrigin = 'https://storage.lootops.me';

export class ServiceError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function requestJson(url, { method = 'GET', headers, body } = {}) {
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...headers },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ServiceError('The service could not be reached. Try again shortly.', 503);
  }

  const text = await response.text().catch(() => null);
  let data;
  try {
    data = text === '' ? {} : JSON.parse(text);
  } catch {
    if (response.ok) throw new ServiceError('The service returned an invalid response.', 502);
  }
  if (!response.ok) throw new ServiceError('The service rejected the request.', response.status);
  if (!text && text !== '') throw new ServiceError('The service response was interrupted.', 502);
  if (data?.success === false) throw new ServiceError('The service rejected the request.', 422);
  return data;
}

function callStorage(path, { method, body, token } = {}) {
  return requestJson(storageOrigin + path, {
    method,
    body,
    headers: token ? { Authorization: 'Bearer ' + token } : undefined,
  });
}

export function isSessionToken(token) {
  return typeof token === 'string' && token.length <= 3600
    && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token);
}

export async function login(email, password) {
  const data = await callStorage('/auth/login', { method: 'POST', body: { email, password } });
  if (data?.success !== true || !isSessionToken(data.token)) {
    throw new ServiceError('Storage did not return a valid session.', 502);
  }
  return data.token;
}

export async function getAdmin(token) {
  if (!isSessionToken(token)) throw new ServiceError('Sign in to continue.', 401);
  let data;
  try {
    data = await callStorage('/auth/me', { token });
  } catch (error) {
    if (error.status !== 403) throw error;
    throw new ServiceError('LootOps Storage denied access to this account’s profile. Ask a Storage administrator to check the account.', 403);
  }
  const profile = data?.profile ?? data;
  if (profile?.role === 'admin') return profile;

  const role = profile?.role;
  if (typeof role === 'string' && /^[a-z][a-z0-9_-]{0,31}$/i.test(role)) {
    throw new ServiceError(`LootOps Storage returned the role “${role}” for this account. Webhook management requires the “admin” role.`, 403);
  }
  throw new ServiceError('LootOps Storage did not return an account role. Ask a Storage administrator to check that your profile includes the “admin” role.', 403);
}

export function updateProfile(token, fields) {
  return callStorage('/auth/me', { method: 'PUT', token, body: fields });
}

export function forgotPassword(email) {
  return callStorage('/auth/forgot-password', { method: 'POST', body: { email } });
}
