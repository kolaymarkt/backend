/** One request to another system. */
interface Request {
  method: 'GET' | 'POST';
  url: string;
  user: string;
  /** Can be missing: Medusa wants only a key, and we send it as `user`. */
  password?: string;
  /** What we send. It's turned into JSON. */
  body?: unknown;
}

/**
 * Sends one request and returns the answer. The Reybex client and the Medusa client both use it,
 * so login, time limit and error handling exist only once.
 *
 * @throws if there is no answer within 60 seconds, or if the answer is an error.
 *   The message then says everything we know: "POST https://… -> 403 Forbidden"
 */
export async function sendRequest({ method, url, user, password = '', body }: Request): Promise<unknown> {
  const response = await fetch(url, {
    method,
    headers: {
      // "Basic" login, the standard way to send a user name and a password.
      Authorization: 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    // Without a time limit, a server that never answers would block sync forever.
    signal: AbortSignal.timeout(60_000),
  });

  const answerText = await response.text();
  if (!response.ok) throw new Error(`${method} ${url} -> ${response.status} ${answerText.slice(0, 300)}`);

  // Some successful answers are empty, and JSON.parse('') would be an error.
  return answerText ? JSON.parse(answerText) : {};
}
