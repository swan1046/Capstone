import { assets, errorCodes, repairsByAsset } from './diagnosticEngine.ts';
import { Asset } from '../types/index.ts';

// ---------------------------------------------------------------------------
// USB-C pump link (SIMULATED)
//
// In the real product, the technician plugs the Alaris 8100 module into an
// iPhone or iPad with a USB-C cable and the app reads the module's identity
// and event log directly. iOS Safari has no WebUSB / Web Serial support, so a
// shipping version would run inside a native wrapper (e.g. Capacitor or a
// Swift app using ExternalAccessory). This prototype simulates that link with
// the synthetic fleet data so the workflow can be designed and tested.
// ---------------------------------------------------------------------------

export interface DeviceEvent {
  code: string;
  name: string;
  date: string;
}

export interface ConnectedPump {
  assetId: string;
  serialNumber: string;
  firmware: string;
  facility: string;
  channel: string;
  method: 'usb' | 'manual';
  eventLog: DeviceEvent[]; // empty when entered manually (no device link)
}

const codeName = (code: string) => errorCodes.find((e) => e.error_code === code)?.name || 'Unknown event';

export function pumpChannel(assetId: string): string {
  const num = parseInt(assetId.replace('PM-', ''), 10) || 1000;
  return ['Ch. A', 'Ch. B', 'Ch. C', 'Ch. D'][num % 4];
}

export function findPump(query: string): Asset | undefined {
  const q = query.trim().toUpperCase();
  if (!q) return undefined;
  return assets.find((a) => a.asset_id.toUpperCase() === q || a.serial_number.toUpperCase() === q);
}

export function searchPumps(query: string, limit = 6): Asset[] {
  const q = query.trim().toUpperCase();
  if (!q) return [];
  return assets
    .filter((a) => a.asset_id.toUpperCase().includes(q) || a.serial_number.toUpperCase().includes(q))
    .slice(0, limit);
}

function eventLogFor(assetId: string): DeviceEvent[] {
  return (repairsByAsset[assetId] || [])
    .filter((w) => w.error_code && w.error_code !== 'NONE')
    .slice(-3)
    .reverse()
    .map((w) => ({ code: w.error_code, name: codeName(w.error_code), date: w.date_reported }));
}

function toPump(asset: Asset, method: 'usb' | 'manual'): ConnectedPump {
  return {
    assetId: asset.asset_id,
    serialNumber: asset.serial_number,
    firmware: asset.firmware_version,
    facility: asset.facility,
    channel: pumpChannel(asset.asset_id),
    method,
    eventLog: method === 'usb' ? eventLogFor(asset.asset_id) : [],
  };
}

/** Simulates enumerating the module over USB-C and reading its identity and event log. */
export function readPumpOverUsb(asset: Asset): Promise<ConnectedPump> {
  return new Promise((resolve) => setTimeout(() => resolve(toPump(asset, 'usb')), 1400));
}

export function pumpFromManualEntry(asset: Asset): ConnectedPump {
  return toPump(asset, 'manual');
}
