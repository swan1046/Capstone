// Synthetic OEM Technical Service Manual (BD Alaris Compatible Standard)
// Document ID: OEM-SM-ALX-REV-D
// Applicable Platforms: LVP-X1 (Volumetric Infusion Module), SYR-X1 (Syringe Infusion Module), PCU-X100 (Point-of-Care Brain Unit)

export interface OEMManualMetadata {
  document_id: string;
  title: string;
  standard: string;
  revision: string;
  effective_date: string;
  total_pages: number;
  applicable_models: string[];
  manufacturer_ref: string;
}

export const OEM_MANUAL_METADATA: OEMManualMetadata = {
  document_id: 'OEM-SM-ALX-REV-D',
  title: 'CarePlatform Infusion System Technical Service Manual',
  standard: 'Synthetic BD Alaris Compatible Technical Service Standard',
  revision: 'Rev D (Clinical Engineering & BMET Service Edition)',
  effective_date: 'October 2024',
  total_pages: 236,
  applicable_models: [
    'LVP-X1 (Volumetric Infusion Module — BD Alaris 8100 Class)',
    'SYR-X1 (Syringe Infusion Module — BD Alaris 8110 Class)',
    'PCU-X100 (Point-of-Care Unit / Brain — BD Alaris 8015 Class)',
  ],
  manufacturer_ref: 'Biomedical Equipment Technology Standard Service Guide',
};

export interface DiagramCallout {
  callout_id: number;
  part_number: string;
  name: string;
  description: string;
  torque_spec?: string;
  disassembly_ref?: string;
  x_percent: number; // For SVG position
  y_percent: number;
  critical?: boolean;
}

export interface ExplodedDiagram {
  id: string;
  figure: string;
  title: string;
  page: number;
  device_model: 'LVP-X1' | 'SYR-X1' | 'UNIVERSAL';
  description: string;
  callouts: DiagramCallout[];
}

export interface DisassemblyStep {
  step_number: number;
  instruction: string;
  tool?: string;
  torque?: string;
  warning?: string;
  caution?: string;
  diagram_callout?: number;
}

export interface ManualSection {
  id: string;
  section_number: string;
  title: string;
  page_range: string;
  start_page: number;
  end_page: number;
  device_model: 'LVP-X1' | 'SYR-X1' | 'UNIVERSAL';
  category: 'Overview' | 'PMSI' | 'PVT' | 'Troubleshooting' | 'Disassembly' | 'Diagrams' | 'Calibration' | 'Schematics' | 'Fasteners';
  summary: string;
  applicable_codes?: string[];
  applicable_parts?: string[];
  required_tools?: string[];
  torque_specs?: string;
  disassembly_steps?: DisassemblyStep[];
  verification_protocol?: {
    test_name: string;
    page: number;
    spec_tolerance: string;
    test_equipment: string[];
    pass_criteria: string;
  };
  diagram_id?: string;
}

// 4 Interactive Technical Exploded Diagrams with accurate callouts
export const OEM_EXPLODED_DIAGRAMS: ExplodedDiagram[] = [
  {
    id: 'diagram-6-1',
    figure: 'Figure 6-1',
    title: 'LVP-X1 Pumping Chamber & Fluid Barrier Exploded View',
    page: 174,
    device_model: 'LVP-X1',
    description: 'Pumping platen fingers, upper/lower pressure transducers, door latch assembly, and optical fluid barrier.',
    callouts: [
      {
        callout_id: 1,
        part_number: 'SYN-LV-4001',
        name: 'Door Latch Assembly (Latch, Pawl & Return Spring)',
        description: 'Spring-loaded stainless steel cam latch holding IV set tightly against transducers.',
        torque_spec: 'Torx T10: 4.5 in-lbs (0.51 N·m)',
        disassembly_ref: 'Section 5.4',
        x_percent: 78,
        y_percent: 28,
        critical: true,
      },
      {
        callout_id: 2,
        part_number: 'SYN-LV-4002',
        name: 'Door Hinge Pin & Bushing Kit',
        description: 'Hardened hinge pivot pin securing door casting to chassis.',
        torque_spec: 'Press-fit / Retaining clip',
        disassembly_ref: 'Section 5.4',
        x_percent: 86,
        y_percent: 68,
      },
      {
        callout_id: 3,
        part_number: 'SYN-LV-2102',
        name: 'Upstream (Fluid-Side) Pressure Transducer Assembly',
        description: 'Piezoresistive bridge transducer measuring bag line vacuum / restriction.',
        torque_spec: 'Torx T8: 4.2 in-lbs (0.47 N·m)',
        disassembly_ref: 'Section 5.2',
        x_percent: 42,
        y_percent: 22,
      },
      {
        callout_id: 4,
        part_number: 'SYN-LV-2101',
        name: 'Downstream (Patient-Side) Pressure Transducer Assembly',
        description: 'Piezoresistive diaphragm transducer detecting downstream occlusion at 10 ± 2 psi.',
        torque_spec: 'Torx T8: 4.2 in-lbs (0.47 N·m)',
        disassembly_ref: 'Section 5.2',
        x_percent: 42,
        y_percent: 72,
        critical: true,
      },
      {
        callout_id: 5,
        part_number: 'SYN-LV-3001',
        name: 'Peristaltic Pumping Finger Block & Backing Platen',
        description: '12-finger linear peristaltic propulsion assembly with precision ground cam shaft.',
        torque_spec: 'Torx T10: 5.5 in-lbs (0.62 N·m) with Loctite 242',
        disassembly_ref: 'Section 5.3',
        x_percent: 22,
        y_percent: 48,
        critical: true,
      },
      {
        callout_id: 6,
        part_number: 'SYN-LV-3010',
        name: 'Stepper Motor with Optical Quadrature Encoder',
        description: '200-step/rev hybrid stepper motor with 1024-line optical quadrature feedback.',
        torque_spec: 'Torx T10: 6.0 in-lbs (0.68 N·m)',
        disassembly_ref: 'Section 5.3',
        x_percent: 12,
        y_percent: 78,
      },
      {
        callout_id: 7,
        part_number: 'SYN-LV-6001',
        name: 'Front Housing Bezel & Fluid Seal Gasket',
        description: 'Impact-resistant polycarbonate/PBT front enclosure with molded silicone fluid barrier.',
        torque_spec: 'Torx T10: 6.5 in-lbs (0.73 N·m)',
        disassembly_ref: 'Section 5.1',
        x_percent: 62,
        y_percent: 50,
      },
    ],
  },
  {
    id: 'diagram-6-2',
    figure: 'Figure 6-2',
    title: 'SYR-X1 Drive Carriage & Syringe Gripper Exploded View',
    page: 180,
    device_model: 'SYR-X1',
    description: 'Lead screw carriage, plunger force transducer, flange switch, barrel clamp potentiometer, and guide rails.',
    callouts: [
      {
        callout_id: 1,
        part_number: 'SYN-SY-2201',
        name: 'Plunger Detection Sensor / Flange Switch Assembly',
        description: 'Micro-switch detecting physical engagement of syringe plunger flange inside driver head.',
        torque_spec: 'Torx T6: 2.2 in-lbs (0.25 N·m)',
        disassembly_ref: 'Section 5.5',
        x_percent: 74,
        y_percent: 24,
        critical: true,
      },
      {
        callout_id: 2,
        part_number: 'SYN-SY-2202',
        name: 'Driver Head Carriage Assembly with Integrated Force Transducer',
        description: 'Cast carriage head housing load cell force transducer and flange retention pawls.',
        torque_spec: 'Torx T8: 4.0 in-lbs (0.45 N·m)',
        disassembly_ref: 'Section 5.5',
        x_percent: 62,
        y_percent: 42,
        critical: true,
      },
      {
        callout_id: 3,
        part_number: 'SYN-SY-2301',
        name: 'Syringe Size Detection Potentiometer Sensor',
        description: 'Linear conductive plastic potentiometer linked to barrel clamp arm for size detection.',
        torque_spec: 'Torx T8: 3.5 in-lbs (0.40 N·m)',
        disassembly_ref: 'Section 5.6',
        x_percent: 28,
        y_percent: 36,
      },
      {
        callout_id: 4,
        part_number: 'SYN-SY-2302',
        name: 'Barrel Clamp Arm & Spring Tensioner',
        description: 'Cast aluminum syringe barrel clamp with dual torsion return springs.',
        torque_spec: 'Torx T10: 5.0 in-lbs (0.56 N·m)',
        disassembly_ref: 'Section 5.6',
        x_percent: 38,
        y_percent: 62,
      },
      {
        callout_id: 5,
        part_number: 'SYN-SY-3001',
        name: 'Lead Screw & Anti-Backlash Drive Nut Assembly',
        description: 'Precision ground stainless steel lead screw with self-lubricating polymer anti-backlash nut.',
        torque_spec: 'Torx T10: 5.5 in-lbs (0.62 N·m)',
        disassembly_ref: 'Section 5.3',
        x_percent: 48,
        y_percent: 78,
      },
      {
        callout_id: 6,
        part_number: 'SYN-SY-3010',
        name: 'DC Servo Stepper Motor with Gear Reduction',
        description: 'High-torque miniature stepper motor with planetary gearbox and optical feedback.',
        torque_spec: 'Torx T8: 4.5 in-lbs (0.51 N·m)',
        disassembly_ref: 'Section 5.3',
        x_percent: 18,
        y_percent: 82,
      },
    ],
  },
  {
    id: 'diagram-6-3',
    figure: 'Figure 6-3',
    title: 'Inter-Unit Interface (IUI) Bus & Chassis Assembly',
    page: 186,
    device_model: 'UNIVERSAL',
    description: 'Gold-plated spring-loaded IUI bus connectors, alignment guide pins, chassis grounding, and main PCB.',
    callouts: [
      {
        callout_id: 1,
        part_number: 'SYN-LV-5001',
        name: 'Membrane Keypad & Display Ribbon Cable',
        description: 'Tactile dome matrix membrane keypad with integrated status LEDs and ZIF ribbon connector.',
        torque_spec: 'Pressure-sensitive adhesive',
        disassembly_ref: 'Section 5.1',
        x_percent: 50,
        y_percent: 20,
      },
      {
        callout_id: 2,
        part_number: 'SYN-LV-8001',
        name: 'Internal Rechargeable Li-Ion Battery Pack (10.8V 4.4Ah)',
        description: 'Lithium-ion smart battery pack with integrated SMBus fuel gauge and thermal protection.',
        torque_spec: 'Retaining bracket Torx T10: 4.5 in-lbs',
        disassembly_ref: 'Section 5.8',
        x_percent: 30,
        y_percent: 65,
      },
      {
        callout_id: 3,
        part_number: 'SYN-LV-6102',
        name: 'Pole Clamp Assembly with Cam Lock Mechanism',
        description: 'Heavy-duty aluminum pole clamp supporting 0.75" to 1.5" IV poles with rubber friction jaws.',
        torque_spec: 'Torx T15: 12.0 in-lbs (1.35 N·m)',
        disassembly_ref: 'Section 5.9',
        x_percent: 78,
        y_percent: 70,
      },
      {
        callout_id: 4,
        part_number: 'SYN-LV-6101',
        name: 'Ergonomic Carry Handle with Recessed Grips',
        description: 'Molded handle mounting to top chassis with dual O-ring fluid seals.',
        torque_spec: 'Torx T10: 6.5 in-lbs',
        disassembly_ref: 'Section 5.9',
        x_percent: 50,
        y_percent: 8,
      },
    ],
  },
  {
    id: 'diagram-6-4',
    figure: 'Figure 6-4',
    title: 'Wireless RF Module & Antenna Routing Layout',
    page: 192,
    device_model: 'UNIVERSAL',
    description: 'Dual-band 802.11a/b/g/n Wi-Fi transceiver module, U.FL RF coax cable, and internal diversity antennas.',
    callouts: [
      {
        callout_id: 1,
        part_number: 'SYN-LV-7001',
        name: 'Wireless RF Communication Transceiver Module',
        description: 'Medical-grade secure 802.11a/b/g/n wireless card with WPA2-Enterprise / 802.1x EAP support.',
        torque_spec: 'Torx T6: 2.0 in-lbs (0.23 N·m)',
        disassembly_ref: 'Section 5.7',
        x_percent: 45,
        y_percent: 45,
        critical: true,
      },
      {
        callout_id: 2,
        part_number: 'SYN-LV-7002',
        name: 'Internal Dual-Band Dipole Antenna with U.FL Cable',
        description: 'Precision impedance-matched 2.4/5GHz internal antenna routed along top casing perimeter.',
        torque_spec: 'Snaps into molded chassis guides',
        disassembly_ref: 'Section 5.7',
        x_percent: 75,
        y_percent: 25,
      },
    ],
  },
];

// Complete Section Index (Sections 1 through 8 + Fastener Matrix)
export const OEM_MANUAL_SECTIONS: ManualSection[] = [
  // SECTION 1: GENERAL INFORMATION
  {
    id: '1.0',
    section_number: 'Section 1',
    title: 'General Information & System Principles of Operation',
    page_range: 'pp. 1–18',
    start_page: 1,
    end_page: 18,
    device_model: 'UNIVERSAL',
    category: 'Overview',
    summary:
      'Provides functional description of modular infusion platform architecture, Inter-Unit Interface (IUI) bus communication, dual-processor safety supervisory subsystem, optical isolation, and power distribution topology.',
  },

  // SECTION 2: PREVENTIVE MAINTENANCE & SAFETY INSPECTION
  {
    id: '2.0',
    section_number: 'Section 2',
    title: 'Preventive Maintenance & Safety Inspection (PMSI)',
    page_range: 'pp. 19–32',
    start_page: 19,
    end_page: 32,
    device_model: 'UNIVERSAL',
    category: 'PMSI',
    summary:
      'Scheduled 12-month maintenance schedule, visual integrity criteria, physical cleaning/chemical compatibility guide, and electrical safety testing per NFPA 99 & IEC 60601-1 standards.',
    verification_protocol: {
      test_name: 'Electrical Safety & Chassis Leakage Test',
      page: 26,
      spec_tolerance: 'Ground wire resistance ≤ 0.1 Ω; Chassis leakage current ≤ 100 µA (normal), ≤ 300 µA (single fault)',
      test_equipment: ['Electrical Safety Analyzer (Fluke Biomedical ESA612 or equivalent)', 'Ground test lead'],
      pass_criteria: 'Zero ungrounded paths, insulation resistance > 10 MΩ at 500V DC.',
    },
  },

  // SECTION 3: PERFORMANCE VERIFICATION TESTING (PVT)
  {
    id: '3.3',
    section_number: 'Section 3.3',
    title: 'Performance Verification: Gravimetric Delivery Flow Accuracy Test',
    page_range: 'pp. 38–43',
    start_page: 38,
    end_page: 43,
    device_model: 'UNIVERSAL',
    category: 'PVT',
    summary:
      'Detailed test protocol to measure volumetric delivery accuracy using gravimetric water collection on a calibrated analytical balance at rates of 25 mL/hr and 125 mL/hr (LVP-X1) or 5 and 50 mL/hr (SYR-X1).',
    applicable_codes: ['E-201', 'E-202'],
    verification_protocol: {
      test_name: 'Gravimetric Delivery Accuracy Verification',
      page: 40,
      spec_tolerance: 'LVP-X1: ±5.0% of nominal volume; SYR-X1: ±2.0% of nominal volume',
      test_equipment: ['Analytical Balance (0.001g resolution)', 'Evaporation trap', 'Degassed deionized water', 'Graduated beaker'],
      pass_criteria: 'Calculated delivery volume based on mass and water density must be within ±5% (LVP) or ±2% (SYR) across 1-hour collection.',
    },
  },
  {
    id: '3.4',
    section_number: 'Section 3.4',
    title: 'Performance Verification: Downstream Occlusion Alarm Pressure Test',
    page_range: 'pp. 44–47',
    start_page: 44,
    end_page: 47,
    device_model: 'UNIVERSAL',
    category: 'PVT',
    summary:
      'Standard protocol to verify downstream occlusion alarm trigger point using a calibrated digital pressure gauge and shutoff valve at 125 mL/hr delivery.',
    applicable_codes: ['E-102'],
    verification_protocol: {
      test_name: 'Downstream Occlusion Pressure Test',
      page: 45,
      spec_tolerance: 'Alarm pressure: 10.0 ± 2.0 psi (nominal threshold setting)',
      test_equipment: ['Digital Pressure Gauge (0–30 psi, 0.1% accuracy)', 'Luer stopcock', 'Water-filled test set'],
      pass_criteria: 'Pump must enter alarm state, cease pumping motor drive, and sound audible high-priority alarm between 8.0 psi and 12.0 psi within 45 seconds of stopcock closure.',
    },
  },
  {
    id: '3.5',
    section_number: 'Section 3.5',
    title: 'Performance Verification: Upstream Occlusion Test Protocol',
    page_range: 'pp. 48–51',
    start_page: 48,
    end_page: 51,
    device_model: 'LVP-X1',
    category: 'PVT',
    summary:
      'Protocol for verifying fluid container restriction / closed roller clamp alarm detection on the upstream line above the pumping chamber.',
    applicable_codes: ['E-101'],
    verification_protocol: {
      test_name: 'Upstream Occlusion Detection Test',
      page: 49,
      spec_tolerance: 'Alarm within 60 seconds after closing roller clamp at 125 mL/hr',
      test_equipment: ['Standard dedicated IV tubing set', 'Fluid reservoir (500 mL)', 'IV pole fixture'],
      pass_criteria: 'System displays E-101 Upstream Occlusion Alarm and halts delivery within 60 seconds.',
    },
  },
  {
    id: '3.7',
    section_number: 'Section 3.7',
    title: 'Performance Verification: Syringe Size & Plunger Detection Test',
    page_range: 'pp. 54–57',
    start_page: 54,
    end_page: 57,
    device_model: 'SYR-X1',
    category: 'PVT',
    summary:
      'Verification of syringe barrel size potentiometer and driver head plunger flange engagement across full library set (3, 5, 10, 20, 30, and 60 mL gauges).',
    applicable_codes: ['E-401', 'E-402'],
    verification_protocol: {
      test_name: 'Syringe Sensor Multi-Size Detection Protocol',
      page: 55,
      spec_tolerance: 'Correct recognition of all 6 syringe gauge blocks without operator override',
      test_equipment: ['Precision Machined Syringe Gauge Block Set (3, 5, 10, 20, 30, 60 mL)'],
      pass_criteria: 'Display instantly identifies inserted gauge block size within ±0.2 mm outer diameter tolerance.',
    },
  },

  // SECTION 4: TROUBLESHOOTING & FAULT TREES
  {
    id: '4.1',
    section_number: 'Section 4.1',
    title: 'Troubleshooting: Upstream Occlusion Alarm (E-101)',
    page_range: 'pp. 60–63',
    start_page: 60,
    end_page: 63,
    device_model: 'LVP-X1',
    category: 'Troubleshooting',
    summary:
      'Fault analysis for nuisance or continuous E-101 upstream occlusion alerts. Covers roller clamp checks, fluid chamber vacuum, upstream transducer drift, and replacement procedures.',
    applicable_codes: ['E-101'],
    applicable_parts: ['SYN-LV-2102'],
    diagram_id: 'diagram-6-1',
  },
  {
    id: '4.2',
    section_number: 'Section 4.2',
    title: 'Troubleshooting: Downstream Occlusion Alarm (E-102)',
    page_range: 'pp. 64–71',
    start_page: 64,
    end_page: 71,
    device_model: 'UNIVERSAL',
    category: 'Troubleshooting',
    summary:
      'Step-by-step diagnostic tree for E-102. Details distinguishing between door latch pawl wear (holding set away from sensor), sensor zero drift (> ±0.5 psi), and transducer diaphragm damage.',
    applicable_codes: ['E-102'],
    applicable_parts: ['SYN-LV-2101', 'SYN-SY-2101', 'SYN-LV-4001'],
    diagram_id: 'diagram-6-1',
  },
  {
    id: '4.3',
    section_number: 'Section 4.3',
    title: 'Troubleshooting: Delivery Accuracy & Motor Stalling (E-201 / E-202)',
    page_range: 'pp. 72–79',
    start_page: 72,
    end_page: 79,
    device_model: 'UNIVERSAL',
    category: 'Troubleshooting',
    summary:
      'Root-cause resolution for under/over-infusion, motor step loss, optical encoder slip, and mechanical platen wear.',
    applicable_codes: ['E-201', 'E-202'],
    applicable_parts: ['SYN-LV-3001', 'SYN-LV-3010', 'SYN-SY-3001', 'SYN-SY-3010'],
    diagram_id: 'diagram-6-1',
  },
  {
    id: '4.4',
    section_number: 'Section 4.4',
    title: 'Troubleshooting: Door Interlock & Latch Mechanical Faults (E-301)',
    page_range: 'pp. 80–84',
    start_page: 80,
    end_page: 84,
    device_model: 'LVP-X1',
    category: 'Troubleshooting',
    summary:
      'Evaluation of door latch pawl spring tension, optical door sensor flags, and hinge pin alignment.',
    applicable_codes: ['E-301'],
    applicable_parts: ['SYN-LV-4001', 'SYN-LV-4002', 'SYN-LV-4003'],
    diagram_id: 'diagram-6-1',
  },
  {
    id: '4.5',
    section_number: 'Section 4.5',
    title: 'Troubleshooting: Plunger Detection Sensor & Flange Switch (E-401)',
    page_range: 'pp. 85–91',
    start_page: 85,
    end_page: 91,
    device_model: 'SYR-X1',
    category: 'Troubleshooting',
    summary:
      'Detection and repair of syringe plunger recognition failures. Focuses on dried medication removal, flange switch continuity, and cracked driver head housing.',
    applicable_codes: ['E-401'],
    applicable_parts: ['SYN-SY-2201', 'SYN-SY-2202'],
    diagram_id: 'diagram-6-2',
  },
  {
    id: '4.6',
    section_number: 'Section 4.6',
    title: 'Troubleshooting: Syringe Barrel Size Detection Faults (E-402)',
    page_range: 'pp. 92–97',
    start_page: 92,
    end_page: 97,
    device_model: 'SYR-X1',
    category: 'Troubleshooting',
    summary:
      'Diagnosis of incorrect syringe barrel size readings. Includes gauge set calibration vs potentiometer replacement.',
    applicable_codes: ['E-402'],
    applicable_parts: ['SYN-SY-2301', 'SYN-SY-2302'],
    diagram_id: 'diagram-6-2',
  },
  {
    id: '4.7',
    section_number: 'Section 4.7',
    title: 'Troubleshooting: Membrane Keypad Matrix & Unresponsive Keys (E-501)',
    page_range: 'pp. 98–101',
    start_page: 98,
    end_page: 101,
    device_model: 'UNIVERSAL',
    category: 'Troubleshooting',
    summary:
      'Membrane switch delamination, ribbon cable pin oxidation, fluid ingress under bezel, and keypad replacement.',
    applicable_codes: ['E-501'],
    applicable_parts: ['SYN-LV-5001', 'SYN-LV-5002', 'SYN-SY-5001'],
    diagram_id: 'diagram-6-3',
  },
  {
    id: '4.9',
    section_number: 'Section 4.9',
    title: 'Troubleshooting: Wireless EMR Connectivity & FW 3.2 Bug (E-601 / E-602)',
    page_range: 'pp. 102–108',
    start_page: 102,
    end_page: 108,
    device_model: 'UNIVERSAL',
    category: 'Troubleshooting',
    summary:
      'Resolution of wireless dropped packets, EMR mutual TLS certificate renewal, and the documented LVP-X1 Firmware 3.2 reconnect bug.',
    applicable_codes: ['E-601', 'E-602'],
    applicable_parts: ['SYN-LV-7001', 'SYN-SY-7001'],
    diagram_id: 'diagram-6-4',
  },
  {
    id: '4.10',
    section_number: 'Section 4.10',
    title: 'Troubleshooting: Internal Battery Subsystem & Charging (E-701)',
    page_range: 'pp. 109–114',
    start_page: 109,
    end_page: 114,
    device_model: 'UNIVERSAL',
    category: 'Troubleshooting',
    summary:
      'Battery run-time degradation, SMBus communication faults, internal cell impedance increase, and pack replacement.',
    applicable_codes: ['E-701'],
    applicable_parts: ['SYN-LV-8001', 'SYN-SY-8001'],
    diagram_id: 'diagram-6-3',
  },

  // SECTION 5: DISASSEMBLY PROCEDURES
  {
    id: '5.2',
    section_number: 'Section 5.2',
    title: 'Disassembly Procedure: Downstream & Upstream Pressure Transducer Replacement',
    page_range: 'pp. 122–128',
    start_page: 122,
    end_page: 128,
    device_model: 'LVP-X1',
    category: 'Disassembly',
    summary:
      'Step-by-step procedure to remove and replace downstream pressure transducer (SYN-LV-2101) or upstream pressure transducer (SYN-LV-2102) with ESD safety precautions and torque specifications.',
    required_tools: ['Torx T8 driver', 'Torx T10 driver', 'Calibrated torque screwdriver (2–10 in-lbs)', '70% Isopropyl alcohol wipes'],
    torque_specs: 'Sensor bracket screws: Torx T8 to 4.2 in-lbs (0.47 N·m); Chassis screws: Torx T10 to 6.5 in-lbs (0.73 N·m)',
    applicable_parts: ['SYN-LV-2101', 'SYN-LV-2102'],
    diagram_id: 'diagram-6-1',
    disassembly_steps: [
      {
        step_number: 1,
        instruction: 'Power off unit, disconnect AC mains cord, and undock from PCU communication bus.',
        warning: 'Ensure ESD grounding strap is worn before opening casing. High static discharge will damage sensor amplifier ICs.',
      },
      {
        step_number: 2,
        instruction: 'Remove four (4) Torx T10 rear housing screws and carefully separate front and rear case halves.',
        tool: 'Torx T10 driver',
        torque: 'Torque on reassembly: 6.5 in-lbs (0.73 N·m)',
      },
      {
        step_number: 3,
        instruction: 'Disconnect the battery harness and main sensor flex ribbon cable from header J4 on the main PCB.',
        caution: 'Do not pull directly on ribbon cable. Release zero-insertion-force (ZIF) latch before extracting flex tail.',
      },
      {
        step_number: 4,
        instruction: 'Remove two (2) Torx T8 screws securing the pressure transducer mounting bracket to the pumping chamber casting.',
        tool: 'Torx T8 driver',
        torque: 'Torque on reassembly: 4.2 in-lbs (0.47 N·m)',
        diagram_callout: 4,
      },
      {
        step_number: 5,
        instruction: 'Extract defective transducer assembly (SYN-LV-2101). Inspect silicone fluid gasket beneath sensor for liquid residue or tearing. Clean casting seat with 70% IPA.',
      },
      {
        step_number: 6,
        instruction: 'Seat new transducer assembly into guide pins. Hand-thread Torx T8 screws, then torque to 4.2 in-lbs in an alternating cross pattern.',
        torque: '4.2 in-lbs (0.47 N·m)',
      },
      {
        step_number: 7,
        instruction: 'Reassemble housing, torque case fasteners to 6.5 in-lbs, and execute Section 7.1 Pressure Transducer Calibration followed by Section 3.4 Downstream Occlusion Test.',
      },
    ],
  },
  {
    id: '5.3',
    section_number: 'Section 5.3',
    title: 'Disassembly Procedure: Pumping Mechanism Assembly & Motor Overhaul',
    page_range: 'pp. 129–136',
    start_page: 129,
    end_page: 136,
    device_model: 'LVP-X1',
    category: 'Disassembly',
    summary:
      'Replacement procedure for worn linear peristaltic pumping mechanism (SYN-LV-3001) and stepper motor drive coupling (SYN-LV-3010).',
    required_tools: ['Torx T10 driver', 'Torque driver', 'Loctite 242 threadlocker', 'Clean lint-free wipes'],
    torque_specs: 'Mechanism mount screws: Torx T10 to 5.5 in-lbs (0.62 N·m); Motor coupling set screws: 3.5 in-lbs',
    applicable_parts: ['SYN-LV-3001', 'SYN-LV-3010'],
    diagram_id: 'diagram-6-1',
    disassembly_steps: [
      {
        step_number: 1,
        instruction: 'Perform chassis separation per Section 5.1. Disconnect motor power harness from PCB header J7.',
      },
      {
        step_number: 2,
        instruction: 'Loosen motor drive coupling set screws and slide motor shaft out from camshaft sleeve.',
        tool: '1.5mm hex key',
      },
      {
        step_number: 3,
        instruction: 'Remove four (4) Torx T10 mechanism shoulder screws. Lift worn pumping mechanism (SYN-LV-3001) from chassis.',
        tool: 'Torx T10 driver',
        diagram_callout: 5,
      },
      {
        step_number: 4,
        instruction: 'Apply one drop of Loctite 242 to threads of new mounting screws. Install replacement pumping mechanism and torque to 5.5 in-lbs.',
        torque: '5.5 in-lbs (0.62 N·m)',
      },
      {
        step_number: 5,
        instruction: 'Re-couple stepper motor, secure casing, and execute Section 3.3 Gravimetric Flow Accuracy Test.',
      },
    ],
  },
  {
    id: '5.4',
    section_number: 'Section 5.4',
    title: 'Disassembly Procedure: Door Latch Assembly, Pawl & Hinge Replacement',
    page_range: 'pp. 137–142',
    start_page: 137,
    end_page: 142,
    device_model: 'LVP-X1',
    category: 'Disassembly',
    summary:
      'Removal and replacement of worn or broken door latch assembly (SYN-LV-4001), latch return spring, or sheared hinge pins (SYN-LV-4002).',
    required_tools: ['Torx T10 driver', 'Needle-nose pliers', 'Retaining ring pliers'],
    torque_specs: 'Latch retaining screws: Torx T10 to 4.5 in-lbs (0.51 N·m)',
    applicable_parts: ['SYN-LV-4001', 'SYN-LV-4002', 'SYN-LV-4003'],
    diagram_id: 'diagram-6-1',
    disassembly_steps: [
      {
        step_number: 1,
        instruction: 'Open door fully. Support door casting to avoid stressing lower hinge pivot pin.',
      },
      {
        step_number: 2,
        instruction: 'Using needle-nose pliers, carefully unhook the latch return spring from chassis anchor post.',
        caution: 'Spring is under tension. Wear safety glasses during spring extraction.',
      },
      {
        step_number: 3,
        instruction: 'Remove two (2) Torx T10 shoulder pivot screws securing latch pawl assembly (SYN-LV-4001).',
        tool: 'Torx T10 driver',
        torque: '4.5 in-lbs (0.51 N·m)',
        diagram_callout: 1,
      },
      {
        step_number: 4,
        instruction: 'Install replacement latch assembly. Re-attach return spring and verify smooth, snap-action closing over simulated IV set.',
      },
      {
        step_number: 5,
        instruction: 'Conduct Section 3.4 Downstream Occlusion Test to confirm complete compression of tubing against sensor face.',
      },
    ],
  },
  {
    id: '5.5',
    section_number: 'Section 5.5',
    title: 'Disassembly Procedure: Syringe Plunger Force Sensor & Driver Head Overhaul',
    page_range: 'pp. 143–150',
    start_page: 143,
    end_page: 150,
    device_model: 'SYR-X1',
    category: 'Disassembly',
    summary:
      'Complete overhaul procedure for SYR-X1 driver head: replacing plunger flange switch (SYN-SY-2201) or load cell driver head assembly (SYN-SY-2202).',
    required_tools: ['Torx T6 driver', 'Torx T8 driver', 'Small flat-blade precision probe', 'Digital multimeter'],
    torque_specs: 'Driver head carriage screws: Torx T8 to 4.0 in-lbs (0.45 N·m); Flange switch screws: Torx T6 to 2.2 in-lbs',
    applicable_parts: ['SYN-SY-2201', 'SYN-SY-2202'],
    diagram_id: 'diagram-6-2',
    disassembly_steps: [
      {
        step_number: 1,
        instruction: 'Drive syringe carriage to mid-stroke using service diagnostic mode or manual thumb release.',
      },
      {
        step_number: 2,
        instruction: 'Remove three (3) Torx T8 screws on driver head cover plate. Carefully split cover from cast housing.',
        tool: 'Torx T8 driver',
        torque: '4.0 in-lbs (0.45 N·m)',
      },
      {
        step_number: 3,
        instruction: 'Inspect flange switch microswitch contacts (SYN-SY-2201) and wipe away all dried drug residue with 70% IPA.',
        diagram_callout: 1,
      },
      {
        step_number: 4,
        instruction: 'If microswitch continuity does not hold or driver head casting is cracked, replace with new assembly (SYN-SY-2202).',
        diagram_callout: 2,
      },
      {
        step_number: 5,
        instruction: 'Reassemble driver head and execute Section 7.2 Syringe Force & Size Calibration.',
      },
    ],
  },
  {
    id: '5.7',
    section_number: 'Section 5.7',
    title: 'Disassembly Procedure: Wireless RF Module & Internal Antenna Replacement',
    page_range: 'pp. 157–162',
    start_page: 157,
    end_page: 162,
    device_model: 'UNIVERSAL',
    category: 'Disassembly',
    summary:
      'Replacement procedure for internal Wi-Fi communication card (SYN-LV-7001 / SYN-SY-7001), U.FL micro-coax RF cables, and antenna bracket routing.',
    required_tools: ['Torx T6 driver', 'Torx T10 driver', 'Plastic spudger for U.FL RF connector release'],
    torque_specs: 'Module retaining screws: Torx T6 to 2.0 in-lbs (0.23 N·m)',
    applicable_parts: ['SYN-LV-7001', 'SYN-SY-7001', 'SYN-LV-7002'],
    diagram_id: 'diagram-6-4',
    disassembly_steps: [
      {
        step_number: 1,
        instruction: 'Open rear chassis housing. Ground technician ESD strap to conductive chassis ground pad.',
      },
      {
        step_number: 2,
        instruction: 'Using plastic spudger, vertically pry up U.FL antenna connector from wireless daughterboard.',
        caution: 'Do not pry at an angle or yank coax lead; center pin socket is delicate and easily broken.',
      },
      {
        step_number: 3,
        instruction: 'Remove two (2) Torx T6 screws securing wireless module (SYN-LV-7001) to main PCB standoffs.',
        tool: 'Torx T6 driver',
        torque: '2.0 in-lbs (0.23 N·m)',
        diagram_callout: 1,
      },
      {
        step_number: 4,
        instruction: 'Seat replacement wireless module into mini-PCIe / proprietary header. Re-install Torx T6 screws.',
      },
      {
        step_number: 5,
        instruction: 'Press U.FL antenna connector onto module socket until tactile snap is felt.',
      },
      {
        step_number: 6,
        instruction: 'Apply facility wireless certificate profile and execute 24-hour network soak test.',
      },
    ],
  },

  // SECTION 7: CALIBRATION PROCEDURES
  {
    id: '7.1',
    section_number: 'Section 7.1',
    title: 'Calibration Procedure: Pressure Transducer Two-Point Digital Calibration',
    page_range: 'pp. 200–204',
    start_page: 200,
    end_page: 204,
    device_model: 'UNIVERSAL',
    category: 'Calibration',
    summary:
      'Two-point software calibration procedure for upstream and downstream pressure transducers using atmospheric zero reference (0.00 psi) and pneumatic verification pressure (10.00 ± 0.05 psi).',
    required_tools: ['Digital Calibrated Pressure Gauge (Fluke 700G or equivalent)', 'Hand pressure bulb with fine bleed valve', 'Dedicated calibration tubing set'],
    verification_protocol: {
      test_name: 'Pressure Transducer Digital Calibration',
      page: 202,
      spec_tolerance: 'Zero offset: 0.00 ± 0.20 psi; Span error: < 0.25 psi at 10.0 psi applied',
      test_equipment: ['Digital pressure gauge', 'Luer manifold', 'Calibration syringe'],
      pass_criteria: 'NVRAM records calibration factor with checksum verification; status changes to CALIBRATED.',
    },
  },
  {
    id: '7.2',
    section_number: 'Section 7.2',
    title: 'Calibration Procedure: Syringe Size Potentiometer 6-Point Calibration',
    page_range: 'pp. 205–209',
    start_page: 205,
    end_page: 209,
    device_model: 'SYR-X1',
    category: 'Calibration',
    summary:
      'Digital alignment of syringe barrel clamp potentiometer across 3, 5, 10, 20, 30, and 60 mL certified gauge blocks.',
    required_tools: ['Certified Syringe Calibration Block Set P/N CAL-SYR-6SET'],
  },

  // SECTION 8: ELECTRICAL SCHEMATICS
  {
    id: '8.1',
    section_number: 'Section 8.1',
    title: 'Electrical Schematics: 16-Pin IUI Bus Connector Pinout & Signal Wiring',
    page_range: 'pp. 215–218',
    start_page: 215,
    end_page: 218,
    device_model: 'UNIVERSAL',
    category: 'Schematics',
    summary:
      'Complete pinout schematic for the Inter-Unit Interface (IUI) gold leaf connectors. Detail of RS-485 differential comms (Pins 1–4), +12V DC power bus (Pins 5–8), logic ground (Pins 9–12), and hardware watchdog enable (Pins 13–16).',
  },
  {
    id: '8.2',
    section_number: 'Section 8.2',
    title: 'Electrical Schematics: Pressure Transducer Wheatstone Bridge Amplifier',
    page_range: 'pp. 219–222',
    start_page: 219,
    end_page: 222,
    device_model: 'UNIVERSAL',
    category: 'Schematics',
    summary:
      'Circuit diagram of the precision instrumentation amplifier, 2.5V precision voltage reference, low-pass EMI filtering, and 16-bit ADC input channels for pressure telemetry.',
  },

  // APPENDIX A: TORQUE MATRIX
  {
    id: 'app-a',
    section_number: 'Appendix A',
    title: 'Torque Specifications & Fastener Matrix',
    page_range: 'pp. 231–236',
    start_page: 231,
    end_page: 236,
    device_model: 'UNIVERSAL',
    category: 'Fasteners',
    summary:
      'Comprehensive table of all casing screws, bracket fasteners, shoulder bolts, threadlockers, and required driver bit sizes (Torx T6, T8, T10, T15).',
  },
];

export function findDiagramForPart(partNumber: string): { diagram: ExplodedDiagram; callout: DiagramCallout } | null {
  if (!partNumber) return null;
  const cleanPn = partNumber.trim().toUpperCase();
  for (const diag of OEM_EXPLODED_DIAGRAMS) {
    const callout = diag.callouts.find(c => c.part_number.toUpperCase() === cleanPn);
    if (callout) {
      return { diagram: diag, callout };
    }
  }
  return null;
}

export function findSectionForPart(partNumber: string): ManualSection | null {
  if (!partNumber) return null;
  const cleanPn = partNumber.trim().toUpperCase();
  return (
    OEM_MANUAL_SECTIONS.find(
      s => s.applicable_parts && s.applicable_parts.some(p => p.toUpperCase() === cleanPn)
    ) || null
  );
}
