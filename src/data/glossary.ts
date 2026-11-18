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
