// Plain-language explanations for technical terms, shown when a dotted term is tapped.
// Written for a new technician or a non-technical reviewer.

export const GLOSSARY = {
  pvt: {
    term: 'PVT',
    text: 'Performance verification test. A set of safety and accuracy checks the pump must pass before it can be used on a patient again.',
  },
  rule31: {
    term: 'Rule 3.1',
    text: 'If the same part of a pump has been repaired 3 or more times in 12 months, stop routine repair. A supervisor has to review the pump, because the real cause is probably still there.',
  },
  tagOut: {
    term: 'Tagged out',
    text: 'The pump is labeled “do not use” and kept out of patient care until the repair is finished and verified.',
  },
  eventCode: {
    term: 'Event code',
    text: 'The alarm or fault code the pump stores when something goes wrong, such as EV-112 for a blocked line on the patient side.',
  },
  assetId: {
    term: 'Asset ID',
    text: 'The hospital’s inventory number for this pump, printed on its label (for example PM-1037). Used to look up its repair history.',
  },
  firmware: {
    term: 'Firmware',
    text: 'The software version running inside the pump. Some faults only happen on certain versions.',
  },
  channel: {
    term: 'PC Unit channel',
    text: 'The slot (A to D) on the main control unit that this pump module was attached to.',
  },
  workOrder: {
    term: 'Work order',
    text: 'A record of one past repair: what was reported, what was found and what was done.',
  },
  rootCause: {
    term: 'Root cause',
    text: 'The underlying reason for the fault, not just the alarm the pump showed.',
  },
  failedComponent: {
    term: 'Failed component',
    text: 'The physical part that was found broken or worn when this cause was repaired before.',
  },
  trap: {
    term: 'Known trap',
    text: 'A common wrong fix for this fault, such as recalibrating when a part is actually worn. The repair seems to work but the fault comes back.',
  },
  triage: {
    term: 'Triage',
    text: 'The report doesn’t have enough detail to rank causes yet. Do the quick checks and ask the questions, then run the diagnosis again.',
  },
  occlusion: {
    term: 'Occlusion',
    text: 'A blockage in the IV line. The pump must sound an alarm when the line is blocked, at the right pressure.',
  },
  gravimetric: {
    term: 'Rate accuracy (gravimetric)',
    text: 'Weigh the fluid the pump delivers over a set time to confirm it pumps the amount it says. For this test, 10 mL should weigh about 10 g.',
  },
  airInLine: {
    term: 'Air-in-line sensor',
    text: 'The sensor that stops the pump and alarms if an air bubble reaches the line.',
  },
  floStop: {
    term: 'Flo-Stop',
    text: 'A clamp on the IV set that stops free flow when the pump door is opened. The pump checks that it is in place.',
  },
  iui: {
    term: 'IUI connectors',
    text: 'The connectors on the sides of the module that link it to the control unit and to other modules.',
  },
  electrical: {
    term: 'Electrical safety',
    text: 'Checks that no unsafe electrical current can leak from the pump to a patient or user.',
  },
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;

// Spanish versions of the same explanations, shown when the app language is set to Spanish.
export const GLOSSARY_ES: Record<GlossaryKey, { term: string; en?: string; text: string }> = {
  pvt: {
    term: 'PVT',
    text: 'Prueba de verificación de rendimiento (performance verification test). Un conjunto de pruebas de seguridad y precisión que la bomba debe aprobar antes de volver a usarse con un paciente.',
  },
  rule31: {
    term: 'Regla 3.1',
    text: 'Si la misma parte de una bomba se ha reparado 3 o más veces en 12 meses, detenga la reparación de rutina. Un supervisor debe revisar la bomba, porque la causa real probablemente sigue ahí.',
  },
  tagOut: {
    term: 'Fuera de servicio',
    en: 'tagged out',
    text: 'La bomba se etiqueta como “no usar” y se mantiene fuera de la atención al paciente hasta que la reparación esté terminada y verificada.',
  },
  eventCode: {
    term: 'Código de evento',
    en: 'event code',
    text: 'El código de alarma o falla que la bomba guarda cuando algo sale mal, por ejemplo EV-112 para una línea bloqueada del lado del paciente.',
  },
  assetId: {
    term: 'ID de activo',
    en: 'asset ID',
    text: 'El número de inventario del hospital para esta bomba, impreso en su etiqueta (por ejemplo PM-1037). Se usa para consultar su historial de reparaciones.',
  },
  firmware: {
    term: 'Firmware',
    text: 'La versión de software que funciona dentro de la bomba. Algunas fallas solo ocurren en ciertas versiones.',
  },
  channel: {
    term: 'Canal de la PC Unit',
    en: 'PC Unit channel',
    text: 'La ranura (A a D) de la unidad de control principal a la que estaba conectado este módulo de bomba.',
  },
  workOrder: {
    term: 'Orden de trabajo',
    en: 'work order',
    text: 'El registro de una reparación anterior: qué se reportó, qué se encontró y qué se hizo.',
  },
  rootCause: {
    term: 'Causa raíz',
    en: 'root cause',
    text: 'La razón de fondo de la falla, no solo la alarma que mostró la bomba.',
  },
  failedComponent: {
    term: 'Componente averiado',
    en: 'failed component',
    text: 'La pieza física que se encontró rota o desgastada cuando se reparó esta causa anteriormente.',
  },
  trap: {
    term: 'Trampa conocida',
    en: 'known trap',
    text: 'Una reparación equivocada común para esta falla, como recalibrar cuando en realidad una pieza está desgastada. La reparación parece funcionar, pero la falla vuelve.',
  },
  triage: {
    term: 'Triaje',
    en: 'triage',
    text: 'El reporte todavía no tiene suficiente detalle para clasificar las causas. Haga las revisiones rápidas y las preguntas, y luego vuelva a ejecutar el diagnóstico.',
  },
  occlusion: {
    term: 'Oclusión',
    en: 'occlusion',
    text: 'Un bloqueo en la línea IV. La bomba debe sonar una alarma cuando la línea está bloqueada, a la presión correcta. Puede ser del lado del paciente (patient-side) o del lado de la fuente (fluid-side).',
  },
  gravimetric: {
    term: 'Precisión de flujo',
    en: 'rate accuracy (gravimetric)',
    text: 'Pese el líquido que entrega la bomba durante un tiempo fijo para confirmar que bombea la cantidad que indica. En esta prueba, 10 mL deben pesar unos 10 g.',
  },
  airInLine: {
    term: 'Sensor de aire en línea',
    en: 'Air-in-Line (AIL) sensor',
    text: 'El sensor que detiene la bomba y activa una alarma si una burbuja de aire llega a la línea.',
  },
  floStop: {
    term: 'Flo-Stop',
    text: 'Una pinza del equipo de administración que impide el flujo libre cuando se abre la puerta de la bomba. La bomba verifica que esté colocada.',
  },
  iui: {
    term: 'Conectores IUI',
    en: 'IUI connectors',
    text: 'Los conectores a los lados del módulo que lo unen a la unidad de control y a otros módulos.',
  },
  electrical: {
    term: 'Seguridad eléctrica',
    en: 'electrical safety',
    text: 'Pruebas que confirman que ninguna corriente eléctrica peligrosa puede pasar de la bomba a un paciente o usuario.',
  },
};
