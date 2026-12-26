import { readPassword } from '../keychain.ts';
import { sendRequest } from '../send-request.ts';

// Our ERP is Reybex. In names of files, functions and types we say "erp", in comments "Reybex".

/** The address of the Reybex API. app3.reybex.com is only the website for people. */
const ADDRESS = 'https://core-backend.reybex.com/api';
/** Our own user for programs. Never use a person's login here. */
const USER = 'kolay-sync-dev';

/**
 * THE REQUEST LIMIT. Reybex allows 30 requests in 10 seconds. If we send more, it may answer
 * "429 too many requests", and our run stops. So we count our requests and wait in time.
 *
 * We count over 10.5 seconds instead of 10. Some requests travel faster than others, so 30 requests
 * could leave our side correctly and still arrive too close together. Half a second covers that.
 *
 * ⚠️ Each program only counts its own requests. Two programs at the same time can exceed the
 * limit together, so never start two (WARNINGS #21). Later, the runner takes care of that.
 */
const MAX_REQUESTS = 30;
const PERIOD_MS = 10_500;

/**
 * Prepares the connection to Reybex: reads the password and creates the client.
 *
 *   connectErp({ canWrite: false })   may only read. post() does nothing. This is a "dry run"
 *   connectErp({ canWrite: true })    may also create and change articles
 *
 * Whoever opens the connection has to decide. So nobody writes to Reybex by accident.
 */
export function connectErp({ canWrite }: { canWrite: boolean }): ErpClient {
  return new ErpClient(readPassword('kolay-reybex-dev'), canWrite);
}

/**
 * The connection to Reybex, our ERP. Every request to Reybex goes through this class.
 * It keeps to the request limit, and in a dry run it makes sure that nothing is written.
 */
export class ErpClient {
  /** false = dry run. Others may ask this, for example to print "nothing was sent". */
  readonly canWrite: boolean;
  /** The # makes it private: code outside this class can't read the password. */
  readonly #password: string;
  /** The times of our latest requests. With them, we know if we may send another one. */
  #requestTimes: number[] = [];

  /** Use connectErp() instead of calling this directly. Only the tests do that. */
  constructor(password: string, canWrite: boolean) {
    this.canWrite = canWrite;
    this.#password = password;
  }

  /**
   * Reads something from Reybex. Also works in a dry run, because reading changes nothing.
   *
   *   const brands = await erp.get<ErpReference[]>('/domains/brand');
   *
   * The type in <…> says what we expect. TypeScript believes us, nobody checks the real answer.
   */
  async get<Answer>(path: string): Promise<Answer> {
    return (await this.#send('GET', path)) as Answer;
  }

  /**
   * Creates or changes something in Reybex. If `body` contains an id, Reybex changes that entry.
   * Without an id, it creates a new one.
   *
   * @returns the id of the entry, or null in a dry run, because then nothing was sent
   */
  async post(path: string, body: unknown): Promise<{ id?: number } | null> {
    if (!this.canWrite) return null;
    return (await this.#send('POST', path, body)) as { id?: number };
  }

  /** Sends one request as soon as the limit allows it. get() and post() both use it. */
  async #send(method: 'GET' | 'POST', path: string, body?: unknown): Promise<unknown> {
    await this.#waitForFreePlace();
    return sendRequest({ method, url: ADDRESS + path, user: USER, password: this.#password, body });
  }

  /**
   * Waits until one more request is allowed, and then counts it.
   *
   * If 30 requests were sent in the last 10.5 seconds, the oldest one has to become older than that first.
   */
  async #waitForFreePlace(): Promise<void> {
    while (true) {
      const now = Date.now();
      this.#requestTimes = this.#requestTimes.filter(time => now - time < PERIOD_MS);
      if (this.#requestTimes.length < MAX_REQUESTS) break;

      // Many requests can wait here together and wake up at the same moment. That's why this is a
      // loop: after waiting, each one checks again if there is still a free place.
      const waitingTime = this.#requestTimes[0]! + PERIOD_MS - now;
      await new Promise(resolve => setTimeout(resolve, waitingTime));
    }
    this.#requestTimes.push(Date.now());
  }
}
