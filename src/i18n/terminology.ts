// Approved bilingual terminology for Fault Finder.
//
// One list, used in two places so the screens and the AI agree:
//   - es.ts follows it for the Spanish screen text (the i18n test checks the banned wording below)
//   - server.ts passes it to Consult (Gemini) whenever the app is in Spanish
//
// Strategy (from the Spanish-language review): natural U.S. Spanish for instructions and warnings,
// with the English OEM term kept in parentheses on headings and test names, because U.S. biomeds
// often learned these terms in English and still document them in English (CMMS, OEM manuals).

export interface Term {
  /** The term as it appears in the English app and in Alaris service documentation. */
  en: string;
  /** The approved Spanish term. Headings show it as "es (en)". */
  es: string;
  /** Usage note for Consult. */
  note?: string;
}

export const TERMINOLOGY: Term[] = [
  { en: 'patient-side occlusion', es: 'oclusión del lado del paciente', note: 'Alaris alarm wording; also called downstream occlusion' },
  { en: 'fluid-side occlusion', es: 'oclusión del lado de la fuente', note: 'Alaris alarm wording; also called upstream occlusion. Never "lado del líquido"' },
  { en: 'Air-in-Line (AIL) sensor', es: 'sensor de aire en línea' },
  { en: 'administration set', es: 'equipo de administración', note: 'use "equipo" only for the administration set, never for the pump or test equipment' },
  { en: 'Check IV set', es: 'revisar equipo IV', note: 'alarm name' },
  { en: 'performance verification test (PVT)', es: 'prueba de verificación de rendimiento (PVT)', note: 'keep the acronym PVT' },
  { en: 'rate accuracy (gravimetric)', es: 'precisión de flujo (gravimétrica)' },
  { en: 'pump module', es: 'módulo de bomba' },
  { en: 'device', es: 'dispositivo', note: 'not "equipo"' },
  { en: 'PC Unit', es: 'PC Unit', note: 'product name, do not translate' },
  { en: 'Flo-Stop', es: 'Flo-Stop', note: 'product name, do not translate' },
  { en: 'IUI connector', es: 'conector IUI' },
  { en: 'tagged out / tag out', es: 'fuera de servicio / poner fuera de servicio' },
  { en: 'return to service', es: 'devolver al servicio' },
  { en: 'escalate / escalation', es: 'enviar a revisión del supervisor / revisión del supervisor', note: 'state the action; avoid "escalar" and "escalación"' },
  { en: 'clinical floor / clinical unit', es: 'unidad clínica', note: 'not "área clínica" or "piso"' },
  { en: 'work order', es: 'orden de trabajo' },
  { en: 'asset ID', es: 'ID de activo' },
  { en: 'event code', es: 'código de evento' },
  { en: 'preventive maintenance (PM)', es: 'mantenimiento preventivo (MP)' },
  { en: 'root cause', es: 'causa raíz' },
  { en: 'bezel', es: 'bisel' },
  { en: 'module latch', es: 'pestillo del módulo' },
  { en: 'platen', es: 'platina' },
  { en: 'prime / primed set', es: 'purgar / equipo de administración purgado' },
  { en: 'calibration', es: 'calibración' },
  { en: 'firmware', es: 'firmware' },
];

/** Wording the Spanish text must not use. Checked by tests/i18n.test.ts. */
export const BANNED_ES: Array<{ pattern: RegExp; use: string }> = [
  { pattern: /lado del líquido/i, use: '"lado de la fuente"' },
  { pattern: /área clínica|piso clínico/i, use: '"unidad clínica"' },
  { pattern: /\bescal(ar|e|ación|aciones|ada|ado)\b/i, use: 'action wording such as "enviar a revisión del supervisor"' },
  // "equipo" alone is ambiguous (set vs. device). Allowed only as "equipo de administración" or the "equipo IV" alarm name.
  { pattern: /\b[Ee]quipo(?! de administración| IV)\b/, use: '"equipo de administración", or "dispositivo" for the device' },
];

/** The glossary as plain text for the Consult prompt. */
export function terminologyForPrompt(): string {
  return TERMINOLOGY.map((t) => `- ${t.en} = ${t.es}${t.note ? ` (${t.note})` : ''}`).join('\n');
}
