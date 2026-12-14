// Spanish translations, keyed by the exact English text shown in the app.
//
// Three groups: (1) screen text written in the components, (2) the synthetic service guide
// (limits, safety rules, fault trees, parts), and (3) the fixed sentences the diagnostic engine
// returns (repair checks, traps, triage checklists). The engine itself is unchanged: its English
// output is translated only when it is displayed.
//
// Keep event codes, part numbers, asset IDs, firmware versions and numeric limits exactly as in English.

const subsystemEs = (s: string) => ES[s] ?? s;

export const ES: Record<string, string> = {
  // ------------------------------------------------------------------ App shell and tabs
  Bench: 'Banco',
  Fleet: 'Flota',
  History: 'Historial',
  Guide: 'Guía',
  'Service Guide': 'Guía de servicio',
  Language: 'Idioma',
  'Pump Module 8100': 'Módulo de bomba 8100',
  'Concept prototype · synthetic data · not for clinical use': 'Prototipo conceptual · datos sintéticos · no apto para uso clínico',
  'Fault Finder · Pump Module 8100 · synthetic data': 'Fault Finder · Pump Module 8100 · datos sintéticos',
  'Job saved': 'Trabajo guardado',
  'It is in your History. Tap Resume job to keep going.': 'Está en su Historial. Toque Reanudar trabajo para continuar.',
  'Saved on this device. Tap Resume job to pick up at {step}.': 'Guardado en este dispositivo. Toque Reanudar trabajo para seguir en {step}.',
  'Discard the job in progress and start a new one?': '¿Descartar el trabajo en curso y empezar uno nuevo?',
  Close: 'Cerrar',
  'Tablet connected to an infusion pump module by a USB-C cable': 'Tableta conectada a un módulo de bomba de infusión con un cable USB-C',
  '{term}: what does this mean?': '{term}: ¿qué significa?',
  'What is {term}?': '¿Qué es {term}?',

  // ------------------------------------------------------------------ Bench
  'Job in progress': 'Trabajo en curso',
  'Unidentified pump': 'Bomba sin identificar',
  'New bench job': 'Nuevo trabajo de banco',
  'Next: {step}': 'Siguiente: {step}',
  'Saved on this device': 'Guardado en este dispositivo',
  'Resume job': 'Reanudar trabajo',
  'Start over': 'Empezar de nuevo',
  'Start a bench job': 'Iniciar un trabajo de banco',
  'Plug the pump module into this device with a USB-C cable. Fault Finder reads its ID and fault log, then walks you from diagnosis to PVT.':
    'Conecte el módulo de bomba a este dispositivo con un cable USB-C. Fault Finder lee su ID y su registro de fallas, y lo guía desde el diagnóstico hasta la PVT.',
  'Connect a pump': 'Conectar una bomba',
  'Waiting on the bench': 'En espera en el banco',
  'last visit {date}': 'última visita {date}',
  ', no code': ', sin código',
  'Rule 3.1': 'Regla 3.1',
  'Repeat repair': 'Reparación repetida',
  'No cable? Start a job and enter the asset ID by hand.': '¿Sin cable? Inicie un trabajo y escriba el ID de activo a mano.',

  // ------------------------------------------------------------------ Fleet
  'Need attention': 'Requieren atención',
  'of {total} pumps': 'de {total} bombas',
  Escalations: 'Revisión del supervisor',
  '3+ repairs in 12 months': '3+ reparaciones en 12 meses',
  'Repairs that didn’t hold': 'Reparaciones que no duraron',
  'repeat repair needed': 'se necesita repetir la reparación',
  'Annual PM due': 'MP anual pendiente (PM)',
  'no PM in 11+ months': 'sin MP en 11+ meses',
  'Pumps needing attention': 'Bombas que requieren atención',
  All: 'Todas',
  'Repeat repairs': 'Reparaciones repetidas',
  '{n} in 12 mo': '{n} en 12 meses',
  'Didn’t hold': 'No duró',
  'Tap a pump to start a bench job for it.': 'Toque una bomba para iniciar un trabajo de banco.',

  // ------------------------------------------------------------------ History
  'Loading…': 'Cargando…',
  'Your bench jobs': 'Sus trabajos de banco',
  'Sign in to save jobs and see them on any iPhone or iPad.': 'Inicie sesión para guardar trabajos y verlos en cualquier iPhone o iPad.',
  'Sign in with Google': 'Iniciar sesión con Google',
  'Delete the saved job for {pump}? This cannot be undone.': '¿Eliminar el trabajo guardado de {pump}? Esta acción no se puede deshacer.',
  'this pump': 'esta bomba',
  Technician: 'Técnico',
  'Sign out': 'Cerrar sesión',
  'Saved jobs ({n})': 'Trabajos guardados ({n})',
  'No saved jobs yet. Finish a bench job and tap “Save to History”.': 'Todavía no hay trabajos guardados. Termine un trabajo de banco y toque “Guardar en el Historial”.',
  Pump: 'Bomba',
  'Reported:': 'Reportado:',
  Delete: 'Eliminar',
  'Returned to service': 'Devuelta al servicio',
  Escalated: 'Enviada al supervisor',
  'Tagged out': 'Fuera de servicio',
  Saved: 'Guardado',
  'Saving to History needs Google sign-in, which is not set up in the iPhone app yet. Use the web version to save jobs.':
    'Guardar en el Historial requiere iniciar sesión con Google, que todavía no está configurado en la app de iPhone. Use la versión web para guardar trabajos.',

  // ------------------------------------------------------------------ Guide
  'Synthetic stand-in for the manufacturer’s service manual. Every value is a placeholder.':
    'Sustituto sintético del manual de servicio del fabricante. Todos los valores son de ejemplo.',
  'PVT limits': 'Límites de PVT',
  'Fault trees': 'Árboles de fallas',
  'Safety rules': 'Seguridad',
  Parts: 'Piezas',
  'Section {id}': 'Sección {id}',
  'After repair:': 'Después de reparar:',
  'Calibration rule': 'Regla de calibración',
  'Search parts': 'Buscar piezas',
  '{n}-day lead time': 'entrega en {n} días',
  '{n} in stock': '{n} en existencia',

  // ------------------------------------------------------------------ Job screen
  Jobs: 'Trabajos',
  'Connected over USB-C': 'Conectada por USB-C',
  Consult: 'Consultar',
  'Job steps': 'Pasos del trabajo',
  'Skipped (escalated)': 'Omitido (enviada al supervisor)',
  'Connect pump': 'Conectar bomba',
  'Plug in or enter the ID': 'Conecte o escriba el ID',
  'Describe problem': 'Describir problema',
  'Event code and report': 'Código de evento y reporte',
  Diagnose: 'Diagnosticar',
  'See likely causes': 'Ver causas probables',
  Repair: 'Reparar',
  'Work through the checks': 'Siga las revisiones',
  'Verify (PVT)': 'Verificar (PVT)',
  'Safety tests before release': 'Pruebas de seguridad antes de liberar',
  'Close out': 'Cerrar trabajo',
  'Record outcome and save': 'Registrar resultado y guardar',
  'Step {n} of {total}': 'Paso {n} de {total}',
  'Last step': 'Último paso',
  'Describe problem (re-run)': 'Describir problema (repetir)',

  // 1. Connect
  'Pump connected': 'Bomba conectada',
  'Pump identified': 'Bomba identificada',
  'Identity and event log were read from the module over USB-C.': 'La identidad y el registro de eventos se leyeron del módulo por USB-C.',
  'Entered by hand. The device event log is only available over USB-C.': 'Ingresado a mano. El registro de eventos del dispositivo solo está disponible por USB-C.',
  'Next: Describe the problem': 'Siguiente: Describir el problema',
  'USB-C link active (simulated)': 'Enlace USB-C activo (simulado)',
  'Manual entry': 'Ingreso manual',
  Disconnect: 'Desconectar',
  Change: 'Cambiar',
  'Serial number': 'Número de serie',
  Facility: 'Centro',
  'No events logged': 'No hay eventos registrados',
  'The module has no stored fault events.': 'El módulo no tiene eventos de falla guardados.',
  Latest: 'Más reciente',
  'Connect the pump': 'Conecte la bomba',
  'Plug {pump} into this iPhone or iPad with a USB-C cable.': 'Conecte {pump} a este iPhone o iPad con un cable USB-C.',
  'Plug the pump module into this iPhone or iPad with a USB-C cable.': 'Conecte el módulo de bomba a este iPhone o iPad con un cable USB-C.',
  'Reading pump over USB-C…': 'Leyendo la bomba por USB-C…',
  'Fault Finder reads the asset ID, firmware and recent fault events from the module, so nothing has to be typed.':
    'Fault Finder lee del módulo el ID de activo, el firmware y los eventos de falla recientes, así que no hay que escribir nada.',
  'Prototype: the USB-C link is simulated with synthetic pumps': 'Prototipo: el enlace USB-C se simula con bombas sintéticas',
  'No cable?': '¿Sin cable?',
  'e.g. PM-1037': 'p. ej. PM-1037',
  'No pump with that ID in the registry': 'No hay ninguna bomba con ese ID en el registro',
  'The pump has no readable ID — continue without one': 'La bomba no tiene un ID legible: continuar sin él',
  'Simulated USB-C link': 'Enlace USB-C simulado',
  'In the real app the pump identifies itself. For this prototype, choose which synthetic pump is on the bench.':
    'En la app real la bomba se identifica sola. En este prototipo, elija qué bomba sintética está en el banco.',
  'Search asset ID': 'Buscar ID de activo',

  // 2. Intake
  'Describe the problem': 'Describa el problema',
  'Record what the clinical floor reported before you open the pump.': 'Anote lo que reportó la unidad clínica antes de abrir la bomba.',
  'Next: Diagnose this pump': 'Siguiente: Diagnosticar esta bomba',
  'No asset ID': 'Sin ID de activo',
  'Latest on device:': 'Más reciente en el dispositivo:',
  'No code shown': 'No se muestra código',
  'Problem reported by the clinical floor': 'Problema reportado por la unidad clínica',
  'What the nurse wrote on the tag': 'Lo que escribió la enfermera en la etiqueta',
  'Your bench observations': 'Sus observaciones en el banco',
  Optional: 'Opcional',
  'e.g. bezel cracked near latch': 'p. ej. bisel agrietado cerca del pestillo',
  'Check IV set alarm, no restriction': 'Alarma de revisar equipo IV (Check IV set), sin restricción',
  'Pump not working, pulled from room': 'La bomba no funciona, retirada de la habitación',
  'Door will not latch': 'La puerta no cierra',
  'Air-in-line alarm with a primed set': 'Alarma de aire en línea con un equipo de administración purgado',

  // 3. Diagnose
  'Need more information': 'Se necesita más información',
  'The report is too vague to rank causes safely.': 'El reporte es demasiado vago para clasificar las causas con seguridad.',
  'Do the checks below, then add what you found to the problem description.': 'Haga las revisiones de abajo y luego agregue lo que encontró a la descripción del problema.',
  'Back: Update the problem and re-run': 'Atrás: Actualizar el problema y repetir',
  'Quick checks first': 'Primero, revisiones rápidas',
  'Ask the clinical unit': 'Pregunte a la unidad clínica',
  'Most common causes with no code': 'Causas más comunes sin código',
  'Stop: escalate this pump': 'Alto: envíe a revisión del supervisor',
  'Routine repair is suspended for this module. Repair and Verify are skipped.': 'La reparación de rutina está suspendida para este módulo. Se omiten Reparar y Verificar.',
  'Tag out and escalate': 'Poner fuera de servicio y enviar al supervisor',
  '{n} {subsystem} repairs in 12 months': '{n} reparaciones de {subsystem} en 12 meses',
  'Repeated repairs on the same subsystem point to a shared root cause. Do not recalibrate or replace parts. A supervisor must sign off.':
    'Las reparaciones repetidas en el mismo subsistema apuntan a una causa raíz común. No recalibre ni reemplace piezas. Un supervisor debe aprobarlo.',
  'Repairs counted': 'Reparaciones contadas',
  'work orders': 'órdenes de trabajo',
  'What to do': 'Qué hacer',
  'Likely causes': 'Causas probables',
  'Ranked from this pump’s history and the fleet’s repair records.': 'Clasificadas según el historial de esta bomba y los registros de reparación de la flota.',
  'Next: Start repair checks': 'Siguiente: Empezar las revisiones',
  'The code and the report don’t match': 'El código y el reporte no coinciden',
  'Guide section {id}': 'Sección {id} de la guía',
  '{n} work orders': '{n} órdenes de trabajo',
  'Try this before ordering parts': 'Pruebe esto antes de pedir piezas',

  // 4. Repair
  'Repair checks': 'Revisiones de reparación',
  'Work top to bottom. Checks start with the cheapest and least invasive.': 'Trabaje de arriba hacia abajo. Las revisiones empiezan por las más baratas y menos invasivas.',
  'To continue, tap “Fixed it” on the check that cleared the fault. If none do, mark each one “Still failing”.':
    'Para continuar, toque “Se arregló” en la revisión que eliminó la falla. Si ninguna lo logra, marque cada una como “Aún falla”.',
  'Keep tagged out and close job': 'Mantener fuera de servicio y cerrar trabajo',
  'Next: Verify the repair (PVT)': 'Siguiente: Verificar la reparación (PVT)',
  'No check fixed the fault': 'Ninguna revisión arregló la falla',
  'Keep the pump tagged out and refer it for supervisor review or depot repair.': 'Mantenga la bomba fuera de servicio y envíela a revisión del supervisor o a reparación en depósito.',
  'No cost': 'Sin costo',
  'Low cost': 'Bajo costo',
  Calibration: 'Calibración',
  'Part needed': 'Requiere pieza',
  'Fixed it': 'Se arregló',
  'Still failing': 'Aún falla',
  'Not needed': 'No necesario',
  'Spec:': 'Especificación:',
  'Stock unknown': 'Existencia desconocida',
  'Change answer': 'Cambiar respuesta',

  // 5. Verify
  'Verify the repair (PVT)': 'Verifique la reparación (PVT)',
  'Record a result for all {n} checks to continue.': 'Registre un resultado para las {n} pruebas para continuar.',
  'Back to repair': 'Volver a reparar',
  'Keep tagged out': 'Mantener fuera de servicio',
  'Return to service': 'Devolver al servicio',
  '{done} of {total} checks recorded': '{done} de {total} pruebas registradas',
  Pass: 'Aprobada',
  Fail: 'Fallida',
  Reading: 'Lectura',
  '{check} reading in {unit}': 'Lectura de {check} en {unit}',
  'In limits': 'Dentro de límites',
  'Out of limits': 'Fuera de límites',
  'PVT failed': 'La PVT falló',
  'Do not return this pump to service. Go back to repair, or keep it tagged out and close the job.':
    'No devuelva esta bomba al servicio. Vuelva a reparar, o manténgala fuera de servicio y cierre el trabajo.',
  'All checks passed': 'Todas las pruebas aprobadas',
  'The pump can return to service.': 'La bomba puede volver al servicio.',
  'Rate accuracy (gravimetric)': 'Precisión de flujo (rate accuracy, gravimétrica)',
  'Patient-side occlusion pressure': 'Presión de oclusión del lado del paciente (patient-side)',
  'Fluid-side occlusion': 'Oclusión del lado de la fuente (fluid-side)',
  'Air-in-line sensor': 'Sensor de aire en línea (Air-in-Line, AIL)',
  'Door ajar / Flo-Stop sensors': 'Sensores de puerta abierta / Flo-Stop',
  'Display, alarm, keypad, IUI connectors': 'Pantalla, alarma, teclado, conectores IUI',
  'Electrical safety': 'Seguridad eléctrica',

  // 6. Close
  'Kept tagged out': 'Se mantiene fuera de servicio',
  'Escalated under Rule 3.1': 'Enviada al supervisor según la Regla 3.1',
  'Repair verified. Remove the tag-out and return the pump to rotation.': 'Reparación verificada. Retire la etiqueta de fuera de servicio y devuelva la bomba a la rotación.',
  'The fault is not resolved. The pump must not return to patient use.': 'La falla no está resuelta. La bomba no debe volver a usarse con pacientes.',
  'Tag the pump out and hand it to the Clinical Engineering Supervisor for sign-off.': 'Ponga la bomba fuera de servicio y entréguela al Supervisor de Ingeniería Clínica para su aprobación.',
  'Sign-in was cancelled.': 'Se canceló el inicio de sesión.',
  'Could not save. Check your connection and try again.': 'No se pudo guardar. Revise su conexión e inténtelo de nuevo.',
  'Unidentified module': 'Módulo sin identificar',
  'Start next job': 'Iniciar el siguiente trabajo',
  'Finish without saving': 'Terminar sin guardar',
  'Event code': 'Código de evento',
  Reported: 'Reportado',
  'Not provided': 'No indicado',
  'Most likely cause': 'Causa más probable',
  'Checks done': 'Revisiones hechas',
  'All passed': 'Todas aprobadas',
  Failed: 'Falló',
  '{done} of {total}': '{done} de {total}',
  'Saved to your History': 'Guardado en su Historial',
  'Save this job to your History so it follows you across devices.': 'Guarde este trabajo en su Historial para verlo en todos sus dispositivos.',
  'Sign in to save this job to your History.': 'Inicie sesión para guardar este trabajo en su Historial.',
  'Save to History': 'Guardar en el Historial',

  // ------------------------------------------------------------------ Consult
  'Ask Consult': 'Preguntar a Consult',
  'AI explanation only. It cannot change the ranked causes or the safety rules.': 'Solo es una explicación de IA. No puede cambiar las causas clasificadas ni las reglas de seguridad.',
  'Context:': 'Contexto:',
  'Ask about limits, procedures or this pump’s history. Try:': 'Pregunte sobre límites, procedimientos o el historial de esta bomba. Pruebe:',
  'What is the patient-side occlusion limit?': '¿Cuál es el límite de oclusión del lado del paciente?',
  'When does Rule 3.1 escalation apply?': '¿Cuándo exige la Regla 3.1 la revisión del supervisor?',
  'Summarize this pump’s repair history': 'Resuma el historial de reparaciones de esta bomba',
  'Consult is reviewing the service guide and this pump’s history…': 'Consult está revisando la guía de servicio y el historial de esta bomba…',
  'Ask a question': 'Haga una pregunta',
  Send: 'Enviar',
  'Consult is unavailable': 'Consult no está disponible',
  'Consult could not reach the server.': 'Consult no pudo conectarse con el servidor.',
  'Check that the Fault Finder server is running on your Mac and that this iPhone is on the same Wi-Fi.': 'Revise que el servidor de Fault Finder esté funcionando en su Mac y que este iPhone esté en la misma red Wi-Fi.',
  'No AI answer was generated. The diagnosis and checks in this job are unaffected; use the Guide tab for limits and procedures.':
    'No se generó una respuesta de IA. El diagnóstico y las revisiones de este trabajo no se ven afectados; use la pestaña Guía para límites y procedimientos.',
  'Too many Consult requests. Wait a minute and try again.': 'Demasiadas solicitudes a Consult. Espere un minuto e inténtelo de nuevo.',
  'the Gemini API key is not configured on the server': 'la clave de la API de Gemini no está configurada en el servidor',
  'the AI service did not return an answer': 'el servicio de IA no devolvió una respuesta',

  // ------------------------------------------------------------------ Event codes, subsystems, repair actions
  'Check IV set': 'Revisar equipo IV (Check IV set)',
  'Patient-side occlusion': 'Oclusión del lado del paciente (patient-side)',
  'Air in line': 'Aire en línea (Air-in-Line)',
  'Door open': 'Puerta abierta',
  'Channel communication': 'Comunicación del canal',
  'Pressure sensor out of range': 'Sensor de presión fuera de rango',
  'No error code': 'Sin código de error',
  'Unknown event': 'Evento desconocido',
  'Pressure / Occlusion': 'Presión / Oclusión',
  'Flow / Delivery': 'Flujo / Administración',
  Calibrated: 'Calibrado',
  'Replaced assembly': 'Ensamble reemplazado',
  'Adjusted / reseated': 'Ajustado / reasentado',
  Cleaned: 'Limpiado',
  'No action required': 'No requiere acción',

  // ------------------------------------------------------------------ Root causes and components
  'Patient-side pressure sensor drift': 'Deriva del sensor de presión del lado del paciente (patient-side)',
  'Patient-side pressure sensor failure': 'Falla del sensor de presión del lado del paciente (patient-side)',
  'Fluid-side pressure sensor drift': 'Deriva del sensor de presión del lado de la fuente (fluid-side)',
  'Module latch binding': 'Pestillo del módulo trabado',
  'Display failure': 'Falla de pantalla',
  'Keypad wear': 'Desgaste del teclado',
  'IUI connector corrosion': 'Corrosión del conector IUI',
  'Physical damage - bezel / door': 'Daño físico - bisel / puerta',
  'Air-in-line sensor contamination': 'Contaminación del sensor de aire en línea (AIL)',
  'Door sensor wear': 'Desgaste del sensor de puerta',
  'Pumping mechanism wear': 'Desgaste del mecanismo de bombeo',
  'No fault found - set / use related': 'No se encontró falla - relacionado con el equipo de administración o el uso',
  'Chassis frame deflection / recurring platen compression fatigue': 'Deformación del chasis / fatiga recurrente por compresión de la platina',
  'Component failure (demoted)': 'Falla de componente (degradada)',
  'Pressure sensor (patient-side)': 'Sensor de presión (lado del paciente, patient-side)',
  'Pressure sensor (fluid-side)': 'Sensor de presión (lado de la fuente, fluid-side)',
  Keypad: 'Teclado',
  'IUI connector': 'Conector IUI',
  Display: 'Pantalla',
  'Module latch': 'Pestillo del módulo',
  'Bezel / door assembly': 'Ensamble de bisel / puerta',
  'Pumping mechanism': 'Mecanismo de bombeo',
  'Door ajar / Flo-Stop sensor': 'Sensor de puerta abierta / Flo-Stop',
  None: 'Ninguno',
  Component: 'Componente',
  'Chassis / Bezel Assembly (Escalation)': 'Chasis / ensamble del bisel (revisión del supervisor)',

  // ------------------------------------------------------------------ Parts
  'ASSY BEZEL (synthetic)': 'ENSAMBLE DE BISEL (sintético)',
  'DOOR ASSY (synthetic)': 'ENSAMBLE DE PUERTA (sintético)',
  'DOOR SENSOR ASSY (synthetic)': 'ENSAMBLE DE SENSOR DE PUERTA (sintético)',
  'AIL SENSOR ASSY (synthetic)': 'ENSAMBLE DE SENSOR AIL (sintético)',
  'PRESSURE SENSOR, PATIENT-SIDE (synthetic)': 'SENSOR DE PRESIÓN, LADO DEL PACIENTE (sintético)',
  'PRESSURE SENSOR, FLUID-SIDE (synthetic)': 'SENSOR DE PRESIÓN, LADO DE LA FUENTE (sintético)',
  'PUMPING MECHANISM ASSY (synthetic)': 'ENSAMBLE DEL MECANISMO DE BOMBEO (sintético)',
  'IUI CONNECTOR KIT (synthetic)': 'KIT DE CONECTOR IUI (sintético)',
  'KEYPAD OVERLAY (synthetic)': 'CUBIERTA DEL TECLADO (sintético)',
  'MODULE LATCH ASSY (synthetic)': 'ENSAMBLE DEL PESTILLO DEL MÓDULO (sintético)',
  'DISPLAY ASSY (synthetic)': 'ENSAMBLE DE PANTALLA (sintético)',
  Housing: 'Carcasa',
  Door: 'Puerta',
  Flow: 'Flujo',
  Pressure: 'Presión',
  Connectivity: 'Conectividad',

  // ------------------------------------------------------------------ Service guide: PVT limits
  'Rate accuracy (gravimetric), Initial / Final Weight (grams)': 'Precisión de flujo (gravimétrica), peso inicial / final (gramos)',
  '10.0 g ± 5%': '10.0 g ± 5%',
  'Patient-side occlusion pressure, Initial / Final Pressure Reading (PSI)': 'Presión de oclusión del lado del paciente (patient-side), lectura de presión inicial / final (PSI)',
  'Alarm when the fluid-side line is clamped': 'Alarma cuando se pinza la línea del lado de la fuente',
  'Alarm when air passes the sensor; no alarm on a primed set': 'Alarma cuando el aire pasa por el sensor; sin alarma con un equipo de administración purgado',
  'Door-open alarm when the door opens; set cannot free-flow': 'Alarma de puerta abierta al abrir la puerta; el equipo de administración no permite flujo libre',
  'Display, alarm, keypad, channel ID / IUI connectors': 'Pantalla, alarma, teclado, ID de canal / conectores IUI',
  'Functional pass': 'Aprobación funcional',
  'Per facility policy': 'Según la política del centro',

  // ------------------------------------------------------------------ Service guide: rules
  'A calibration step is run only after an initial verification fails. If the final verification still fails after calibration, the component is replaced, not recalibrated again.':
    'Un paso de calibración se hace solo después de que falla una verificación inicial. Si la verificación final sigue fallando después de calibrar, el componente se reemplaza, no se vuelve a calibrar.',
  'Tag out any module with a suspected delivery, occlusion, or detection fault until repair and full PVT pass.':
    'Ponga fuera de servicio cualquier módulo con sospecha de falla de administración, oclusión o detección hasta que se repare y apruebe la PVT completa.',
  'Never bypass or disable an alarm to complete a test.': 'Nunca omita ni desactive una alarma para completar una prueba.',
  'Cheapest, fastest checks first: inspect, clean, reproduce with a new dedicated set, then calibrate, then replace.':
    'Primero las revisiones más baratas y rápidas: inspeccionar, limpiar, reproducir con un equipo de administración dedicado nuevo, luego calibrar y luego reemplazar.',
  'After any repair, run the post-repair tests listed for that fault, then the full PVT and electrical safety.':
    'Después de cualquier reparación, haga las pruebas posteriores indicadas para esa falla, y luego la PVT completa y la seguridad eléctrica.',
  'Rule 3.1 (Recurring Subsystem): Check module history. 3 or more repairs on the same subsystem in 12 months → escalate for root-cause review or replacement. Door, bezel, and latch repairs count toward the Pressure / Occlusion subsystem.':
    'Regla 3.1 (Subsistema recurrente): Revise el historial del módulo. 3 o más reparaciones en el mismo subsistema en 12 meses → envíe a revisión del supervisor para análisis de causa raíz o reemplazo. Las reparaciones de puerta, bisel y pestillo cuentan para el subsistema de Presión / Oclusión.',
  'Escalate for repeated failure after part replacement, suspected internal fluid ingress, or any malfunction that may have contributed to patient harm (follow facility adverse-event policy; preserve the module and set).':
    'Envíe a revisión del supervisor si hay falla repetida después de reemplazar una pieza, sospecha de entrada de líquido al interior, o cualquier mal funcionamiento que pudo contribuir a un daño al paciente (siga la política de eventos adversos del centro; conserve el módulo y el equipo de administración).',

  // ------------------------------------------------------------------ Service guide: fault trees
  'Check IV set / patient-side occlusion alarm (EV-101, EV-112) or failed patient-side occlusion verification':
    'Alarma de revisar equipo IV / oclusión del lado del paciente (Check IV set / patient-side occlusion; EV-101, EV-112) o verificación de oclusión del lado del paciente fallida',
  'Reproduce with a new dedicated administration set with all clamps open. Observe if alarm occurs under free delivery.':
    'Reproduzca con un equipo de administración dedicado nuevo con todas las pinzas abiertas. Observe si la alarma ocurre con administración libre.',
  'No alarm occurs → likely administration set or clinical use related; document "no fault found - set / use related".':
    'No ocurre alarma → probablemente relacionado con el equipo de administración o el uso clínico; documente "no se encontró falla - relacionado con el equipo de administración o el uso".',
  'Inspect the door, bezel, and module latch. Verify physical integrity, hinge alignment, and latch engagement.':
    'Inspeccione la puerta, el bisel y el pestillo del módulo. Verifique la integridad física, la alineación de la bisagra y el enganche del pestillo.',
  'Damage or cracking keeps set from properly seating against pressure sensors → See 4.4 to replace bezel (SYN-P-1001) or door (SYN-P-1002).':
    'Un daño o grieta impide que el equipo de administración asiente bien contra los sensores de presión → Vea 4.4 para reemplazar el bisel (SYN-P-1001) o la puerta (SYN-P-1002).',
  'Run patient-side occlusion pressure accuracy verification using calibrated digital pressure gauge.':
    'Haga la verificación de precisión de presión de oclusión del lado del paciente con un manómetro digital calibrado.',
  'Within 9.0 ± 1.5 psi limit → no hardware fault. Out of limits → perform pressure calibration, then verify again.':
    'Dentro del límite de 9.0 ± 1.5 psi → no hay falla de hardware. Fuera de límites → haga la calibración de presión y vuelva a verificar.',
  'If still out of limits after calibration, or if asset history documents a prior calibration within recent months, replace patient-side pressure sensor.':
    'Si sigue fuera de límites después de calibrar, o si el historial del activo documenta una calibración previa en los últimos meses, reemplace el sensor de presión del lado del paciente.',
  'Recalibrating a drifting sensor that fails again weeks later is a known misdiagnosis trap. Check history before recalibrating.':
    'Recalibrar un sensor con deriva que vuelve a fallar semanas después es una trampa de diagnóstico conocida. Revise el historial antes de recalibrar.',
  'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)': 'Verificación de presión de oclusión del lado del paciente (patient-side, 9.0 ± 1.5 psi)',
  'Fluid-side occlusion test': 'Prueba de oclusión del lado de la fuente (fluid-side)',
  'Rate accuracy verification (gravimetric 10.0 g ± 5%)': 'Verificación de precisión de flujo (gravimétrica 10.0 g ± 5%)',
  'Electrical safety test': 'Prueba de seguridad eléctrica',
  'Fluid-side occlusion alarm with clamps open (EV-118)': 'Alarma de oclusión del lado de la fuente (fluid-side occlusion) con las pinzas abiertas (EV-118)',
  'Check administration set for closed roller clamp, empty IV fluid container, or kinked line above the module (use error).':
    'Revise el equipo de administración: pinza de rodillo cerrada, envase de líquido IV vacío o línea doblada encima del módulo (error de uso).',
  'Kink or closed clamp found → resolve restriction and educate staff.': 'Se encontró un doblez o una pinza cerrada → elimine la restricción y capacite al personal.',
  'Run fluid-side occlusion test per procedure. Verify sensor response when fluid-side line is clamped.':
    'Haga la prueba de oclusión del lado de la fuente según el procedimiento. Verifique la respuesta del sensor al pinzar la línea del lado de la fuente.',
  'Fails test → perform pressure calibration; if it fails again → replace fluid-side pressure sensor SYN-P-1031.':
    'Falla la prueba → haga la calibración de presión; si vuelve a fallar → reemplace el sensor de presión del lado de la fuente SYN-P-1031.',
  'Rate accuracy verification (gravimetric)': 'Verificación de precisión de flujo (gravimétrica)',
  'Suspected over/under infusion; failed rate accuracy': 'Sospecha de sobreinfusión o infrainfusión; precisión de flujo fallida',
  'Confirm a dedicated, undamaged administration set was properly loaded and primed.': 'Confirme que se cargó y purgó correctamente un equipo de administración dedicado y sin daños.',
  'Set damaged or incorrect type → reload new dedicated set and re-verify.': 'Equipo de administración dañado o de tipo incorrecto → cargue un equipo de administración dedicado nuevo y vuelva a verificar.',
  'Run gravimetric rate verification (target: 10.0 g ± 5%).': 'Haga la verificación gravimétrica de flujo (objetivo: 10.0 g ± 5%).',
  'Out of limits → perform rate calibration, then verify again.': 'Fuera de límites → haga la calibración de flujo y vuelva a verificar.',
  'If still out of limits after calibration, or if visible mechanism wear / finger deformation is observed, replace pumping mechanism.':
    'Si sigue fuera de límites después de calibrar, o si se observa desgaste visible del mecanismo o deformación de los dedos, reemplace el mecanismo de bombeo.',
  'Persistent flow rate error after rate calibration indicates physical mechanism fatigue.': 'Un error de flujo persistente después de la calibración de flujo indica fatiga física del mecanismo.',
  'Patient-side occlusion pressure verification': 'Verificación de presión de oclusión del lado del paciente',
  'Door open alarm with door closed (EV-131); cracked bezel or door': 'Alarma de puerta abierta con la puerta cerrada (EV-131); bisel o puerta agrietados',
  'Inspect the bezel, door assembly, and hinge for cracks, warping, or latch receiver wear.': 'Inspeccione el bisel, el ensamble de la puerta y la bisagra en busca de grietas, deformación o desgaste del receptor del pestillo.',
  'Cracked or broken bezel or door → replace ASSY BEZEL (SYN-P-1001) or DOOR ASSY (SYN-P-1002).': 'Bisel o puerta agrietados o rotos → reemplace ASSY BEZEL (SYN-P-1001) o DOOR ASSY (SYN-P-1002).',
  'If door and bezel are physically intact but EV-131 alarm persists, test and replace door ajar / Flo-Stop sensor assembly.':
    'Si la puerta y el bisel están intactos pero la alarma EV-131 persiste, pruebe y reemplace el ensamble del sensor de puerta abierta / Flo-Stop.',
  'Switch contacts or hall sensor defective → replace DOOR SENSOR ASSY (SYN-P-1010).': 'Contactos del interruptor o sensor Hall defectuosos → reemplace DOOR SENSOR ASSY (SYN-P-1010).',
  'Note: A damaged door often presents first as intermittent occlusion alarms due to incomplete platen compression.':
    'Nota: Una puerta dañada a menudo se manifiesta primero como alarmas de oclusión intermitentes por compresión incompleta de la platina.',
  'Check set seating and platen alignment under closed door.': 'Revise el asentamiento del equipo de administración y la alineación de la platina con la puerta cerrada.',
  'Door ajar / Flo-Stop sensor test': 'Prueba del sensor de puerta abierta / Flo-Stop',
  'Air-in-line alarms with no air visible (EV-124)': 'Alarmas de aire en línea (Air-in-Line) sin aire visible (EV-124)',
  'Clean the air-in-line ultrasonic sensor channel thoroughly with approved hospital cleaner and lint-free swab (dried medication/fluid residue is the most common cause).':
    'Limpie a fondo el canal del sensor ultrasónico de aire en línea con un limpiador hospitalario aprobado y un hisopo sin pelusa (los residuos secos de medicamento o líquido son la causa más común).',
  'Retest with primed set. If clear → return to service with no part required.': 'Vuelva a probar con un equipo de administración purgado. Si no hay alarma → devuelva al servicio sin necesidad de piezas.',
  'If still alarming with clean primed tubing, replace air-in-line sensor assembly.': 'Si sigue con alarma con el tubo limpio y purgado, reemplace el ensamble del sensor de aire en línea.',
  'Transducer failure or internal crystal cracking → replace AIL SENSOR ASSY (SYN-P-1020).': 'Falla del transductor o cristal interno agrietado → reemplace AIL SENSOR ASSY (SYN-P-1020).',
  'Air-in-line sensor test (alarm on air, silent on primed set)': 'Prueba del sensor de aire en línea (Air-in-Line): alarma con aire, sin alarma con equipo de administración purgado',
  'Module not recognized by PC Unit / channel error (EV-140)': 'La PC Unit no reconoce el módulo / error de canal (EV-140)',
  'Inspect both left and right IUI connectors for corrosion, bent pins, or fluid residue. Clean contacts if light residue.':
    'Inspeccione los conectores IUI izquierdo y derecho en busca de corrosión, pines doblados o residuos de líquido. Limpie los contactos si hay poco residuo.',
  'Corrosion, green oxidation, or bent pins present → replace IUI connector kit (SYN-P-1050).': 'Hay corrosión, oxidación verde o pines doblados → reemplace el kit de conector IUI (SYN-P-1050).',
  'Check module firmware version. Firmware 9.12.1-sim exhibits an elevated frequency of channel communication errors.':
    'Revise la versión de firmware del módulo. El firmware 9.12.1-sim presenta una frecuencia elevada de errores de comunicación del canal.',
  'If module is on 9.12.1-sim, review firmware anomaly distribution and upgrade per engineering directive.':
    'Si el módulo tiene 9.12.1-sim, revise la distribución de anomalías del firmware y actualice según la directiva de ingeniería.',
  'Channel ID / IUI connector communication test with PC Unit (8015)': 'Prueba de comunicación de ID de canal / conector IUI con la PC Unit (8015)',
  'Functional checks': 'Pruebas funcionales',
  'Keypad, display, module latch': 'Teclado, pantalla, pestillo del módulo',
  'For unresponsive keys or membrane delamination: replace KEYPAD OVERLAY (SYN-P-1060).': 'Si las teclas no responden o la membrana se despega: reemplace KEYPAD OVERLAY (SYN-P-1060).',
  'Key press test fails or membrane torn → replace SYN-P-1060.': 'Falla la prueba de teclas o la membrana está rota → reemplace SYN-P-1060.',
  'For missing display segments, cracked LCD, or dead pixels: replace DISPLAY ASSY (SYN-P-1080).': 'Si faltan segmentos en la pantalla, el LCD está agrietado o hay píxeles muertos: reemplace DISPLAY ASSY (SYN-P-1080).',
  'Segment display check fails → replace SYN-P-1080.': 'Falla la revisión de segmentos de la pantalla → reemplace SYN-P-1080.',
  'For module failing to latch to PC Unit: inspect release mechanism and replace MODULE LATCH ASSY (SYN-P-1070) if binding or cracked.':
    'Si el módulo no engancha en la PC Unit: inspeccione el mecanismo de liberación y reemplace MODULE LATCH ASSY (SYN-P-1070) si está trabado o agrietado.',
  'Latch fails engagement or release tension → replace SYN-P-1070.': 'El pestillo no engancha o falla la tensión de liberación → reemplace SYN-P-1070.',
  'Functional checks (display, alarm, keypad, door, air-in-line, channel ID)': 'Pruebas funcionales (pantalla, alarma, teclado, puerta, aire en línea, ID de canal)',
  'Mechanical latch engagement test': 'Prueba de enganche mecánico del pestillo',

  // ------------------------------------------------------------------ Diagnostic engine: repair checks
  'Reproduce with New Dedicated Set': 'Reproducir con un equipo de administración dedicado nuevo',
  'Inspect Door, Bezel & Latch Assembly': 'Inspeccionar el ensamble de puerta, bisel y pestillo',
  'Patient-Side Occlusion Pressure Verification': 'Verificación de presión de oclusión del lado del paciente (patient-side)',
  'Evaluate Sensor Drift vs Replacement (Misdiagnosis Trap)': 'Evaluar deriva del sensor frente a reemplazo (trampa de diagnóstico)',
  'Check Fluid Path & Container Clamps': 'Revisar la vía del líquido y las pinzas del envase',
  'Fluid-Side Occlusion Test Protocol': 'Protocolo de prueba de oclusión del lado de la fuente (fluid-side)',
  'Replace Fluid-Side Pressure Sensor': 'Reemplazar el sensor de presión del lado de la fuente (fluid-side)',
  'Clean Air-In-Line Sensor Channel First': 'Limpiar primero el canal del sensor de aire en línea (AIL)',
  'Replace Air-In-Line Sensor Assembly': 'Reemplazar el ensamble del sensor de aire en línea (AIL)',
  'Inspect Bezel, Door & Hinge Alignment': 'Inspeccionar la alineación de bisel, puerta y bisagra',
  'Replace Door Ajar / Flo-Stop Sensor': 'Reemplazar el sensor de puerta abierta / Flo-Stop',
  'Inspect Left & Right IUI Connectors': 'Inspeccionar los conectores IUI izquierdo y derecho',
  'Replace IUI Connector Kit': 'Reemplazar el kit de conector IUI',
  'Check Module Firmware Version': 'Revisar la versión de firmware del módulo',
  'Visual & Mechanical Inspection': 'Inspección visual y mecánica',
  'Functional Checks & Diagnostic Interrogation': 'Pruebas funcionales e interrogación de diagnóstico',
  'Rate Accuracy Verification (Gravimetric)': 'Verificación de precisión de flujo (gravimétrica)',
  'Load a new dedicated administration set with all clamps open and run at nominal rate. If no alarm occurs, problem is likely use-related (closed stopcock, kinked tubing, non-dedicated set). Document "no fault found - set / use related".':
    'Cargue un equipo de administración dedicado nuevo con todas las pinzas abiertas y funcione a la velocidad nominal. Si no ocurre alarma, el problema probablemente está relacionado con el uso (llave de paso cerrada, tubo doblado, equipo de administración no dedicado). Documente "no se encontró falla - relacionado con el equipo de administración o el uso".',
  'Inspect the front bezel, door assembly, and module latch. Verify physical integrity, hinge alignment, and positive latch engagement. Damage or hairline cracking prevents the administration set from properly seating against the pressure transducers (SYN-P-1001, SYN-P-1002).':
    'Inspeccione el bisel frontal, el ensamble de la puerta y el pestillo del módulo. Verifique la integridad física, la alineación de la bisagra y el enganche firme del pestillo. Un daño o una grieta fina impide que el equipo de administración asiente bien contra los transductores de presión (SYN-P-1001, SYN-P-1002).',
  'Run patient-side occlusion pressure verification with calibrated digital gauge (nominal limit: 9.0 ± 1.5 psi). If within limits, no hardware fault exists. If out of limits, perform pressure calibration and re-verify.':
    'Haga la verificación de presión de oclusión del lado del paciente con un manómetro digital calibrado (límite nominal: 9.0 ± 1.5 psi). Si está dentro de límites, no hay falla de hardware. Si está fuera de límites, haga la calibración de presión y vuelva a verificar.',
  'If still out of limits after calibration, or if asset repair history documents a prior calibration within recent months, REPLACE the patient-side pressure sensor (SYN-P-1030) rather than recalibrating again.':
    'Si sigue fuera de límites después de calibrar, o si el historial de reparaciones del activo documenta una calibración previa en los últimos meses, REEMPLACE el sensor de presión del lado del paciente (SYN-P-1030) en lugar de volver a calibrar.',
  'Check for closed roller clamp, empty IV fluid container, or kinked line above the module (use error).':
    'Revise si hay una pinza de rodillo cerrada, un envase de líquido IV vacío o una línea doblada encima del módulo (error de uso).',
  'Run the fluid-side occlusion test per procedure. Clamp fluid-side line and verify alarm triggers. Fails → perform pressure calibration.':
    'Haga la prueba de oclusión del lado de la fuente según el procedimiento. Pince la línea del lado de la fuente y verifique que se active la alarma. Si falla → haga la calibración de presión.',
  'If fluid-side occlusion test still fails after pressure calibration, replace fluid-side pressure sensor (SYN-P-1031).':
    'Si la prueba de oclusión del lado de la fuente sigue fallando después de la calibración de presión, reemplace el sensor de presión del lado de la fuente (SYN-P-1031).',
  'Clean the air-in-line sensor channel thoroughly with approved hospital cleaner and lint-free swab. Dried medication residue is the primary cause of false AIL alarms. Retest with primed set.':
    'Limpie a fondo el canal del sensor de aire en línea con un limpiador hospitalario aprobado y un hisopo sin pelusa. Los residuos secos de medicamento son la causa principal de las falsas alarmas AIL. Vuelva a probar con un equipo de administración purgado.',
  'If false air-in-line alarms persist with clean primed administration tubing, replace air-in-line sensor assembly (SYN-P-1020).':
    'Si las falsas alarmas de aire en línea persisten con el tubo de administración limpio y purgado, reemplace el ensamble del sensor de aire en línea (SYN-P-1020).',
  'Inspect the front bezel, door, and hinge pin. If cracked or broken, replace ASSY BEZEL (SYN-P-1001) or DOOR ASSY (SYN-P-1002).':
    'Inspeccione el bisel frontal, la puerta y el pasador de la bisagra. Si están agrietados o rotos, reemplace ASSY BEZEL (SYN-P-1001) o DOOR ASSY (SYN-P-1002).',
  'If door and bezel are physically intact but EV-131 alarm persists, replace door ajar / Flo-Stop sensor assembly (SYN-P-1010).':
    'Si la puerta y el bisel están intactos pero la alarma EV-131 persiste, reemplace el ensamble del sensor de puerta abierta / Flo-Stop (SYN-P-1010).',
  'Inspect both IUI connectors for corrosion, bent/recessed pins, or fluid residue. Clean contacts if lightly soiled.':
    'Inspeccione ambos conectores IUI en busca de corrosión, pines doblados o hundidos, o residuos de líquido. Limpie los contactos si están algo sucios.',
  'If corrosion or bent pins are present on either IUI connector, replace the IUI connector kit (SYN-P-1050).':
    'Si hay corrosión o pines doblados en cualquiera de los conectores IUI, reemplace el kit de conector IUI (SYN-P-1050).',
  'Check module firmware release. Firmware 9.12.1-sim accounts for 16 of 30 fleet-wide EV-140 channel errors. Evaluate firmware upgrade per engineering bulletin.':
    'Revise la versión de firmware del módulo. El firmware 9.12.1-sim causa 16 de los 30 errores de canal EV-140 de toda la flota. Evalúe la actualización de firmware según el boletín de ingeniería.',
  'Perform complete external inspection of bezel, door latch, keypad, and IUI connectors. Confirm dedicated set was loaded correctly.':
    'Haga una inspección externa completa del bisel, el pestillo de la puerta, el teclado y los conectores IUI. Confirme que el equipo de administración dedicado se cargó correctamente.',
  'Attach module to PC Unit and interrogate maintenance log for stored fault codes.': 'Conecte el módulo a la PC Unit y consulte el registro de mantenimiento en busca de códigos de falla guardados.',
  'Run gravimetric flow rate verification (10.0 g ± 5%). If out of limits, execute rate calibration. If still failing, replace pumping mechanism (SYN-P-1040).':
    'Haga la verificación gravimétrica de flujo (10.0 g ± 5%). Si está fuera de límites, haga la calibración de flujo. Si sigue fallando, reemplace el mecanismo de bombeo (SYN-P-1040).',
  'Patient-side occlusion limit: 9.0 ± 1.5 psi': 'Límite de oclusión del lado del paciente: 9.0 ± 1.5 psi',
  'Recalibrating a drifting sensor that fails again weeks later is a known trap': 'Recalibrar un sensor con deriva que vuelve a fallar semanas después es una trampa conocida',
  'Sensor channel clean of fluid residue': 'Canal del sensor sin residuos de líquido',
  'Zero corrosion or pin damage': 'Sin corrosión ni daño en los pines',
  'Rate accuracy: 10.0 g ± 5%': 'Precisión de flujo: 10.0 g ± 5%',

  // Escalation "What to do" steps
  'Tag pump module out of clinical service immediately. Affix red physical lockout tag to handle.':
    'Ponga el módulo de bomba fuera del servicio clínico de inmediato. Coloque una etiqueta roja de bloqueo en el asa.',
  'Evaluate chassis frame for platen deflection or retire module per Clinical Engineering asset life-cycle policy.':
    'Evalúe el chasis en busca de deformación de la platina o retire el módulo según la política de ciclo de vida de activos de Ingeniería Clínica.',

  // Potential savings, traps, intake conflict, ranking notes
  "Check intake: description and error code don't match": 'Revise la recepción: la descripción y el código de error no coinciden',
  'Calibration Did Not Hold: Recalibrating Drifting Pressure Sensor Instead of Replacing': 'La calibración no duró: recalibrar un sensor de presión con deriva en lugar de reemplazarlo',
  'Bezel Fracture or Latch Wear Masking Intermittent Occlusion Alarms': 'Fractura del bisel o desgaste del pestillo que ocultan alarmas de oclusión intermitentes',
  'Replacing Air-In-Line Sensor When Channel Is Contaminated': 'Reemplazar el sensor de aire en línea cuando el canal está contaminado',
  'IUI Connector Corrosion & Firmware 9.12.1-sim Channel Disconnects': 'Corrosión del conector IUI y desconexiones del canal con firmware 9.12.1-sim',
  'Check module history for prior calibrations. If calibrated within recent months or failing to hold 9.0 ± 1.5 psi, REPLACE sensor (SYN-P-1030) rather than recalibrating.':
    'Revise el historial del módulo en busca de calibraciones previas. Si se calibró en los últimos meses o no mantiene 9.0 ± 1.5 psi, REEMPLACE el sensor (SYN-P-1030) en lugar de recalibrar.',
  'Always inspect bezel (SYN-P-1001) and door (SYN-P-1002) integrity before recalibrating pressure transducers.':
    'Siempre inspeccione la integridad del bisel (SYN-P-1001) y de la puerta (SYN-P-1002) antes de recalibrar los transductores de presión.',
  'Thoroughly clean sensor channel with approved alcohol wipe first. All 9 historical EV-124 work orders were resolved by cleaning without part replacement.':
    'Primero limpie a fondo el canal del sensor con una toallita de alcohol aprobada. Las 9 órdenes de trabajo históricas de EV-124 se resolvieron con limpieza, sin reemplazar piezas.',
  'Inspect pins under magnification. If green copper corrosion or pitted gold plating is observed, replace IUI connector kit SYN-P-1050 and check firmware bulletin.':
    'Inspeccione los pines con aumento. Si se observa corrosión verde del cobre o el baño de oro picado, reemplace el kit de conector IUI SYN-P-1050 y revise el boletín de firmware.',
  'Adjusted module latch binding to top ranking because intake notes report PC Unit latching failure.':
    'Se subió el pestillo del módulo trabado al primer lugar porque las notas de recepción reportan una falla de enganche en la PC Unit.',
  'Adjusted display failure to top ranking because intake reports missing LCD segments.': 'Se subió la falla de pantalla al primer lugar porque la recepción reporta segmentos LCD faltantes.',
  'Adjusted keypad wear to top ranking because intake reports unresponsive key membranes.': 'Se subió el desgaste del teclado al primer lugar porque la recepción reporta membranas de teclas que no responden.',
  'Adjusted IUI connector corrosion to top ranking due to channel communication drop off.': 'Se subió la corrosión del conector IUI al primer lugar por la pérdida de comunicación del canal.',
  'Adjusted bezel/door damage to top ranking due to explicit physical fracture reported.': 'Se subió el daño de bisel/puerta al primer lugar porque se reportó explícitamente una fractura física.',
  'Demoted: recalibrating the sensor on this asset has repeatedly failed to hold specification.': 'Degradada: recalibrar el sensor de este activo no ha logrado mantener la especificación en repetidas ocasiones.',
  'Prior bezel replacement documented in asset repair history.': 'Reemplazo previo del bisel documentado en el historial de reparaciones del activo.',
  'Demoted: individual component replacement has failed to provide a lasting fix.': 'Degradada: reemplazar componentes individuales no ha dado una solución duradera.',

  // ------------------------------------------------------------------ Diagnostic engine: triage
  'Visual Inspection (Bezel, Door, Latch, IUI Connectors, Fluid Residue)': 'Inspección visual (bisel, puerta, pestillo, conectores IUI, residuos de líquido)',
  'Attach to PC Unit & Channel Status Verification': 'Conectar a la PC Unit y verificar el estado del canal',
  'Event Log Review': 'Revisión del registro de eventos',
  'Reproduce with a New Dedicated Set': 'Reproducir con un equipo de administración dedicado nuevo',
  'Quick Functional Checks': 'Pruebas funcionales rápidas',
  '2 min': '2 min',
  'Inspect the front bezel, door assembly, and module latch for cracks, fractures, or latch receiver wear. Inspect both left and right IUI connectors for bent or corroded pins. Check casing and pumping channel for dried fluid residue.':
    'Inspeccione el bisel frontal, el ensamble de la puerta y el pestillo del módulo en busca de grietas, fracturas o desgaste del receptor del pestillo. Inspeccione los conectores IUI izquierdo y derecho en busca de pines doblados o corroídos. Revise la carcasa y el canal de bombeo en busca de residuos secos de líquido.',
  'Attach the module to a compatible PC Unit (model 8015) and power on. Observe the channel indicator LED and note any prompt messages, communication errors, or channel enumeration failure.':
    'Conecte el módulo a una PC Unit compatible (modelo 8015) y enciéndala. Observe el LED indicador del canal y anote cualquier mensaje, error de comunicación o falla de enumeración del canal.',
  'Access the module diagnostic maintenance menu on the PC Unit. Review stored event log history to identify any timestamped alarms or fault codes leading to the pump being pulled from the floor.':
    'Entre al menú de mantenimiento y diagnóstico del módulo en la PC Unit. Revise el historial del registro de eventos para identificar alarmas o códigos de falla con fecha y hora que llevaron a retirar la bomba de la unidad clínica.',
  'Load a new dedicated administration set into the module. Close and latch the door securely; verify the Flo-Stop mechanism prevents free flow and the tubing seats properly against sensors.':
    'Cargue un equipo de administración dedicado nuevo en el módulo. Cierre y asegure bien la puerta; verifique que el mecanismo Flo-Stop impida el flujo libre y que el tubo asiente bien contra los sensores.',
  'Verify tactile response of all keypad buttons, confirm channel enumeration (A/B/C/D), and initiate a brief test infusion at 125 mL/hr to verify smooth delivery without nuisance alarms.':
    'Verifique la respuesta táctil de todos los botones del teclado, confirme la enumeración del canal (A/B/C/D) e inicie una breve infusión de prueba a 125 mL/h para verificar una administración estable sin alarmas falsas.',
  'Inspect front bezel corners, door hinges, and latch receiver for cracks, chipping, or play.': 'Inspeccione las esquinas del bisel frontal, las bisagras de la puerta y el receptor del pestillo en busca de grietas, astillas u holgura.',
  'Run gravimetric delivery rate test with calibrated balance; verify mechanism fingers cycle smoothly without stalling.':
    'Haga la prueba gravimétrica de flujo con una balanza calibrada; verifique que los dedos del mecanismo se muevan suavemente sin detenerse.',
  'Press all keypad buttons during power-on self-test to verify tactile response, button registration, and audible beep.':
    'Presione todos los botones del teclado durante la autoprueba de encendido para verificar la respuesta táctil, el registro de cada botón y el pitido audible.',
  'Inspect administration set installation; verify proper set loading and Flo-Stop engagement with a new dedicated set.':
    'Inspeccione la instalación del equipo de administración; verifique la carga correcta y el enganche del Flo-Stop con un equipo de administración dedicado nuevo.',
  'Actuate module release latch; confirm smooth spring return and positive mechanical lock onto PC Unit rail.':
    'Accione el pestillo de liberación del módulo; confirme que el resorte regrese suavemente y que trabe firme en el riel de la PC Unit.',
  'Attach to PC Unit and power on; inspect LED display for missing segments, dimming, or unreadable digits.':
    'Conecte a la PC Unit y encienda; inspeccione la pantalla LED en busca de segmentos faltantes, poco brillo o dígitos ilegibles.',
  'Bench functional verification with a new dedicated set on a PC Unit.': 'Verificación funcional en banco con un equipo de administración dedicado nuevo en una PC Unit.',
  'Which channel (A, B, C, or D) was the module assigned to when the issue occurred?': '¿A qué canal (A, B, C o D) estaba asignado el módulo cuando ocurrió el problema?',
  'Did the issue occur immediately upon attaching/powering on, or during an active drug infusion?': '¿El problema ocurrió en cuanto se conectó o encendió, o durante una infusión activa de medicamento?',
  'Was any fluid spill, medication residue, or physical drop observed prior to removing the pump?': '¿Se observó algún derrame de líquido, residuo de medicamento o caída antes de retirar la bomba?',
  'Re-run Fault Finder with the event code (EV-101…EV-140) or specific symptom once the 10-minute intake checklist is complete.':
    'Vuelva a ejecutar Fault Finder con el código de evento (EV-101…EV-140) o el síntoma específico cuando termine la lista de recepción de 10 minutos.',
};

/**
 * Engine sentences that carry numbers or work-order IDs. Each pattern is tried only when there is
 * no exact match above. The captured numbers and IDs are kept exactly as the engine produced them.
 */
export const ES_PATTERNS: Array<[RegExp, (...m: string[]) => string]> = [
  [
    /^Pressure calibration first — avoids \$([\d.,]+) part and (\d+)-day lead time$/,
    (_, cost, days) => `Primero la calibración de presión: evita una pieza de $${cost} y ${days} días de entrega`,
  ],
  [
    /^Channel cleaning first — avoids \$([\d.,]+) part and (\d+)-day lead time$/,
    (_, cost, days) => `Primero la limpieza del canal: evita una pieza de $${cost} y ${days} días de entrega`,
  ],
  [
    /^Latch adjustment & lubrication first — avoids \$([\d.,]+) part and (\d+)-day lead time$/,
    (_, cost, days) => `Primero el ajuste y la lubricación del pestillo: evita una pieza de $${cost} y ${days} días de entrega`,
  ],
  [
    /^DO NOT PROCEED WITH ROUTINE RECALIBRATION OR COMPONENT REPLACEMENT: Escalation triggered \((\d+) in last 12 months \((\d+) lifetime\) on (.+)\)\.$/,
    (_, n, life, sub) =>
      `NO CONTINÚE CON LA RECALIBRACIÓN DE RUTINA NI CON EL REEMPLAZO DE COMPONENTES: se requiere revisión del supervisor (${n} en los últimos 12 meses (${life} en total) en ${subsystemEs(sub)}).`,
  ],
  [
    /^Package module with complete work order repair history \((.+)\) for root-cause review by Biomedical Engineering leadership\.$/,
    (_, wos) => `Empaque el módulo con el historial completo de órdenes de trabajo (${wos}) para que la dirección de Ingeniería Biomédica revise la causa raíz.`,
  ],
  [
    /^Elevated from (\d+) repeat Pressure\/Occlusion repairs in 12 months \((\d+) lifetime: (.+)\)\. Multiple pressure sensor calibrations and bezel repairs on the same module indicate structural frame fatigue rather than an isolated component drift\.$/,
    (_, n, life, wos) =>
      `Subida por ${n} reparaciones repetidas de Presión/Oclusión en 12 meses (${life} en total: ${wos}). Varias calibraciones del sensor de presión y reparaciones del bisel en el mismo módulo indican fatiga estructural del chasis y no una deriva aislada de un componente.`,
  ],
  [/^Repeated (.+) subsystem failure \(escalation\)$/, (_, sub) => `Falla repetida del subsistema ${subsystemEs(sub)} (revisión del supervisor)`],
  [/^Escalation triggered by (\d+) repairs in 12 months on (.+)\.$/, (_, n, sub) => `Se requiere revisión del supervisor: ${n} reparaciones en 12 meses en ${subsystemEs(sub)}.`],
];
