import { execFileSync } from 'node:child_process';

/**
 * Reads a password from the Keychain, the password store of macOS.
 *
 *   readPassword('kolay-reybex-dev')      our user in Reybex
 *   readPassword('kolay-medusa-local')    the secret key of the Medusa on this Mac
 *   readPassword('kolay-medusa-server')   the secret key of the Medusa on the server
 *
 * It starts the macOS command `security` and returns what the command prints.
 * Passwords never belong in a file, in a command or in a log, where others could read them (WARNINGS #35).
 *
 * A server has no Keychain. When sync moves to AWS (step 12 of the plan), only this file changes.
 */
export function readPassword(name: string): string {
  return execFileSync('security', ['find-generic-password', '-s', name, '-w'], { encoding: 'utf8' }).trim();
}
