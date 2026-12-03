import type { Screen } from './store';

/** send by action name and payload. Unknown actions throw. */
export async function sendByName(screen: Screen<any, any>, type: string, payload: object = {}, parentActions: readonly string[] = []) {
  if (!screen.actions.includes(type)) {
    throw new Error(`${screen.name} has no action ${type}. Actions: ${[...screen.actions, ...parentActions].join(', ')}`);
  }
  for (const [key, kind] of Object.entries(screen.inputs?.[type] ?? {})) {
    if (typeof (payload as Record<string, unknown>)[key] !== kind) {
      throw new Error(`Invalid input for ${type}: ${JSON.stringify(payload)}`);
    }
  }
  await screen.send({ ...payload, type });
}

