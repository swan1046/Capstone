# Fault Finder Synthetic Service Guide: large-volume infusion pump module (model 8100)

> **SYNTHETIC — CONCEPT PROTOTYPE.** This guide stands in for the OEM technical service
> manual (TSM). Every limit, code, part number, and procedure below is invented for an academic
> prototype and is NOT taken from any manufacturer's documentation. Do not use it to service real equipment.
> Where a real deployment would read a value from the OEM TSM, this guide marks it
> `[OEM TSM value — synthetic placeholder]`. Not affiliated with or endorsed by any manufacturer.

## 1. Device

| Item | Detail |
|---|---|
| Device | Pump Module, model 8100 (large-volume infusion module) |
| Host | Attaches to a PC Unit (model 8015) through the IUI connectors; the PC Unit provides the display, user interface, and channel assignment. The PC Unit is out of scope except as context. |
| Pumping | Peristaltic mechanism acting on a dedicated administration set |
| Detection | Patient-side (downstream) pressure sensor, fluid-side (upstream) pressure sensor, door ajar / Flo-Stop sensor, air-in-line sensor |

## 2. Performance verification (PVT) limits — synthetic placeholders

| Test (ASM-style record column) | Pass criteria |
|---|---|
| Rate accuracy (gravimetric), Initial / Final Weight (grams) | 10.0 g ± 5% `[OEM TSM value — synthetic placeholder]` |
| Patient-side occlusion pressure, Initial / Final Pressure Reading (PSI) | 9.0 ± 1.5 psi `[OEM TSM value — synthetic placeholder]` |
| Fluid-side occlusion | Alarm when the fluid-side line is clamped `[OEM TSM procedure — synthetic placeholder]` |
| Air-in-line sensor | Alarm when air passes the sensor; no alarm on a primed set |
| Door ajar / Flo-Stop sensors | Door-open alarm when the door opens; set cannot free-flow |
| Display, alarm, keypad, channel ID / IUI connectors | Functional pass |
| Electrical safety | Per facility policy |

**Calibration rule:** a calibration step is run only after an initial verification fails.
If the final verification still fails after calibration, the component is replaced, not recalibrated again.

## 3. General rules

1. **Tag out** any module with a suspected delivery, occlusion, or detection fault until repair and full PVT pass.
2. **Never bypass or disable an alarm** to complete a test.
3. **Cheapest, fastest checks first:** inspect, clean, reproduce with a new dedicated set, then calibrate, then replace.
4. **After any repair,** run the post-repair tests listed for that fault, then the full PVT and electrical safety.
5. **Check module history.** 3 or more repairs on the same subsystem in 12 months → escalate for root-cause review or replacement. Door, bezel, and latch repairs count toward the Pressure / Occlusion subsystem.
6. **Escalate** for repeated failure after part replacement, suspected internal fluid ingress, or any malfunction that may have contributed to patient harm (follow facility adverse-event policy; preserve the module and set).

## 4. Fault trees

### 4.1 Check IV set / patient-side occlusion alarm (EV-101, EV-112) or failed patient-side occlusion verification
1. **Reproduce** with a new dedicated set, all clamps open. No alarm → likely set or use related; document "no fault found."
2. **Inspect the door, bezel, and latch.** Damage keeps the set from seating against the sensors → see 4.4.
3. **Run patient-side occlusion pressure verification.**
   - Within limits → no hardware fault.
   - Out of limits → **pressure calibration**, then verify again.
   - Still out of limits after calibration, or a repeat failure within months of a prior calibration → **replace the patient-side pressure sensor SYN-P-1030**, then calibrate.
4. **Known trap:** recalibrating a drifting sensor that fails again weeks later. Check history for a prior calibration on this module before calibrating again.
5. **Post-repair:** patient-side occlusion pressure verification, fluid-side occlusion test, rate accuracy, electrical safety.

### 4.2 Fluid-side occlusion alarm with clamps open (EV-118)
1. Check for a closed clamp, empty container, or kinked line above the module (use error).
2. Run the fluid-side occlusion test. Fails → **pressure calibration**; fails again → **replace SYN-P-1031**.
3. **Post-repair:** fluid-side occlusion test, patient-side occlusion verification, rate accuracy, electrical safety.

### 4.3 Suspected over/under infusion; failed rate accuracy
1. Confirm a dedicated, undamaged set was used.
2. **Run gravimetric rate verification.** Out of limits → **rate calibration**, then verify.
3. Still out of limits, or visible mechanism wear → **replace the pumping mechanism SYN-P-1040**.
4. **Post-repair:** rate accuracy, patient-side occlusion verification, electrical safety.

### 4.4 Door open alarm with door closed (EV-131); cracked bezel or door
1. Inspect the bezel, door, and hinge. Cracked or broken → **replace SYN-P-1001 (bezel) or SYN-P-1002 (door)**.
2. Door intact but alarm persists → **replace the door sensor SYN-P-1010**.
3. A damaged door often shows up first as intermittent occlusion alarms.
4. **Post-repair:** door / Flo-Stop sensor test, patient-side occlusion verification, electrical safety.

### 4.5 Air-in-line alarms with no air visible (EV-124)
1. **Clean the air-in-line sensor channel** (dried fluid is the most common cause). Retest.
2. Still alarming → **replace SYN-P-1020**.
3. **Post-repair:** air-in-line test, rate accuracy, electrical safety.

### 4.6 Module not recognized by PC Unit / channel error (EV-140)
1. Inspect both IUI connectors for corrosion, bent pins, or fluid residue. Clean if light.
2. Corrosion present → **replace the IUI connector kit SYN-P-1050**.
3. Check module firmware; one firmware version shows more channel errors in the history data.
4. **Post-repair:** channel ID / IUI connector test with a PC Unit, electrical safety.

### 4.7 Keypad, display, module latch
- Unresponsive key → **SYN-P-1060**. Missing display segment → **SYN-P-1080**.
- Module won't latch to the PC Unit → inspect, then **SYN-P-1070**.
- **Post-repair:** functional checks, electrical safety.
