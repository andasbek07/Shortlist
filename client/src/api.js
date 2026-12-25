// All API calls share the same origin. The browser manages the HttpOnly cookie.
export async function api(path, method = 'GET', data) {
  let response;
  try {
    response = await fetch('/api' + path, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined
    });
  } catch {
    throw new Error('Cannot reach the server. Check the connection and try again.');
  }
  if (response.status === 204) return null;
  const body = await response.json();
  if (!response.ok) {
    const error = new Error(body.error);
    error.status = response.status;
    throw error;
  }
  return body;
}
