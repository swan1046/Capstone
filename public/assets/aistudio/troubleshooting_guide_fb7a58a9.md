# Fault Finder Synthetic Service Guide: LVP-X1 and SYR-X1 Infusion Pumps

> **SYNTHETIC DATA. FOR PROTOTYPE USE ONLY.** The device models, specifications, error codes, part numbers, and procedures in this document are fictional. They were created for an academic prototype and do not come from any manufacturer's service documentation. Do not use them to service real medical equipment.

## 1. Devices

| Model | Type | Pumping method | Key detection systems |
|---|---|---|---|
| LVP-X1 | Large-volume infusion pump | Linear peristaltic (fingers + platen) | Upstream and downstream pressure sensors, door sensor, air-in-line |
| SYR-X1 | Syringe infusion pump | Lead screw driving a plunger driver head | Plunger force (occlusion) sensor, plunger detection flange switch, syringe size sensor (barrel clamp potentiometer) |

## 2. Specifications used in testing (synthetic)

| Test | LVP-X1 spec | SYR-X1 spec |
|---|---|---|
| Flow rate accuracy (gravimetric) | ±5% at 25 and 125 mL/hr | ±2% at 5 and 50 mL/hr |
| Downstream occlusion alarm threshold | 10 ± 2 psi | 10 ± 2 psi |
| Upstream occlusion detection | Alarm within 60 s of closed upstream clamp | N/A |
| Pressure sensor zero offset | ±0.5 psi | ±0.5 psi (force sensor equivalent) |
| Battery run time (new battery, 125 mL/hr) | ≥ 240 min | ≥ 300 min at 5 mL/hr |
| Syringe size detection | N/A | Correct size for 3, 5, 10, 20, 30, 60 mL library syringes |
| Electrical safety | Per facility policy | Per facility policy |

## 3. General rules
1. **Remove from service and tag** any pump with a suspected delivery, occlusion, or detection fault until repair and performance verification (PV) are complete.
2. **Never bypass or disable an alarm** to complete a test.
3. **Start with the cheapest, fastest checks** (visual inspection, cleaning, reproducing the alarm, checking the IV set or syringe) before replacing parts.
4. **After any repair**, run the post-repair tests listed for that fault. After any pressure, flow, or detection repair, finish with the full PV and an electrical safety test.
5. **Check asset history.** If the same asset has had 3 or more repairs on the same subsystem in 12 months, escalate for root-cause review or replacement instead of repeating the repair.
6. **Escalate to the manufacturer** for main board faults, repeated failures after part replacement, or any suspected device malfunction involving patient harm. Follow facility policy for adverse event reporting.

## 4. Fault trees

### 4.1 Downstream (patient-side) occlusion alarm (E-102) or failed patient-side occlusion test
1. **Reproduce:** load a new dedicated set, open all clamps, and run at 125 mL/hr. Does the alarm occur with no restriction?
2. **Inspect the door and latch (LVP-X1):** does the door close fully and stay closed under light pressure? A worn latch keeps the set from seating against the sensors. → If not, see 4.4.
3. **Check sensor zero:** with no pressure applied, is the offset beyond ±0.5 psi?
4. **Run the occlusion pressure test:** measure the alarm point with a pressure gauge.
   - Alarm within 10 ± 2 psi → no hardware fault; review use (closed stopcock, kinked line).
   - Out of spec but adjustable → **recalibrate the pressure sensor**, then retest.
   - Out of spec after calibration, no alarm by 18 psi, or fluid residue on the sensor membrane → **replace the downstream pressure sensor** (LVP: SYN-LV-2101; SYR force sensor: SYN-SY-2101), then calibrate.
5. **Post-repair tests:** occlusion test, upstream occlusion test (LVP), flow accuracy, electrical safety.

### 4.2 Upstream occlusion alarm (E-101), LVP-X1
1. Check for a closed roller clamp, empty bag, or kinked line above the pump (use error).
2. With the set open to atmosphere, read the upstream sensor. A negative or out-of-range reading → **replace the upstream sensor SYN-LV-2102** and calibrate.

### 4.3 Flow rate inaccurate or delivery error (E-201 / E-202)
1. Confirm a dedicated or compatible IV set (LVP) or a library syringe (SYR) was used. Non-compatible sets are a common no-fault-found cause.
2. **Run the gravimetric flow test** at both rates.
3. LVP-X1:
   - Out of spec with no visible wear → **flow calibration**, then retest.
   - Visible finger or platen wear, or still out of spec after calibration → **replace the pumping mechanism SYN-LV-3001**.
   - Motor stall, grinding noise, erratic encoder counts, or E-202 → **replace the motor/encoder SYN-LV-3010**.
4. SYR-X1:
   - Backlash, a dry or worn lead screw, or grinding → **replace the lead screw/drive nut SYN-SY-3001**.
   - Motor stall or E-202 → **replace the drive motor SYN-SY-3010**.
5. **Post-repair tests:** flow accuracy, occlusion, PV, electrical safety.

### 4.4 Door open alarm (E-301) or door won't latch, LVP-X1
1. Inspect the latch spring, pawl, and hinge.
2. Broken spring, worn pawl, or cracked latch → **replace the latch assembly SYN-LV-4001**.
3. Sheared hinge pin → **SYN-LV-4002**. Cracked door → **replace the door SYN-LV-4003**.
4. Note: a worn latch often shows up first as **intermittent occlusion alarms**, because the set is not compressed against the pressure sensors.
5. **Post-repair tests:** door sensor/latch test, occlusion test, electrical safety.

### 4.5 Plunger not detected (E-401), SYR-X1
1. **Clean the plunger sensor and driver head first.** Dried medication residue is the most common cause. Retest.
2. Still failing, or the flange switch is intermittent or stuck → **replace the plunger detection sensor SYN-SY-2201**.
3. Cracked driver head, or the flange clamp won't close → **replace the driver head SYN-SY-2202** and calibrate the force sensor.
4. Confirm a library syringe brand was used and the flange is seated (use error).
5. **Post-repair tests:** plunger detection, occlusion, flow, electrical safety.

### 4.6 Syringe size not recognized or wrong size displayed (E-402), SYR-X1
1. Inspect the barrel clamp arm. Cracked or loose → **replace SYN-SY-2302**.
2. Test all library sizes with the gauge set. Consistent offset across sizes → **calibrate the size sensor**.
3. Noisy or erratic readings, or still out of spec after calibration → **replace the size sensor SYN-SY-2301** and calibrate.
4. **Post-repair tests:** size detection (all sizes), flow, electrical safety.

### 4.7 Keypad unresponsive or key stuck (E-501)
1. Individual keys dead or sticky, or signs of fluid ingress → **replace the membrane keypad** (LVP SYN-LV-5001 / SYR SYN-SY-5001) and clean the interior.
2. Entire keypad dead (LVP) → reseat or **replace the ribbon cable SYN-LV-5002**.
3. **Post-repair tests:** keypad function (all keys), electrical safety.

### 4.8 Housing, handle, pole clamp, bezel (physical damage)
1. Cracked case → replace the affected case half or assembly. Inspect for fluid ingress, then run PV.
2. Broken handle or stripped pole clamp → replace the handle or clamp.
3. Cracked display lens or bezel → replace the bezel/lens.
4. **Post-repair tests:** electrical safety (plus PV for case replacement).

### 4.9 EMR connectivity / wireless (E-601, E-602)
1. **Check E-602 or the certificate status first.** An expired or invalid certificate is the most common cause. Renew it or re-provision the device. No parts are needed.
2. **Check the firmware.** LVP-X1 firmware 3.2 has a known intermittent reconnect defect. Update to 4.0.
3. If the module fails diagnostics or doesn't enumerate at boot → **replace the wireless module** (LVP SYN-LV-7001 / SYR SYN-SY-7001) and re-apply the network profile.
4. **Post-repair tests:** wireless connectivity and EMR transmission test.

### 4.10 Battery (E-701)
1. Run the battery run-time test. Below spec → **replace the battery pack** (LVP SYN-LV-8001 / SYR SYN-SY-8001).
