import { fmt } from '@/i18n';
import type { HealthText } from '@/i18n/health';

export function describeEvent(h: HealthText, e: { kind: string; value: string }, name: string) {
  const template = (h.history as Record<string, string>)[`${e.kind}_${e.value}`];
  return template ? fmt(template, { name }) : `${name}: ${e.value}`;
}
