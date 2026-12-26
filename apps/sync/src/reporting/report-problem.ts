import type { Problem } from '../interfaces/problem.ts';

/**
 * Tells us about something that a person has to look at. Today it prints one line:
 *
 *   ! products 20417: no pack size (Inhalt -, Unit GR)
 *
 * Every service uses this function instead of console.log. Later, problems are also saved in a
 * database and sent by e-mail (steps 9 and 12 of the plan). Then we change only this file.
 *
 * It's already async, although printing doesn't need that. Saving will need it, and then
 * the services don't have to change.
 */
export async function reportProblem(problem: Problem): Promise<void> {
  console.log(`  ! ${problem.service} ${problem.reference}: ${problem.message}`);
}
