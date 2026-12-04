export type TransportModeType =
  | 'FLIGHT'
  | 'TRAIN'
  | 'MRT'
  | 'BUS'
  | 'TAXI'
  | 'OTHERS';

export const VALID_TRANSPORT_MODES: TransportModeType[] = [
  'FLIGHT',
  'TRAIN',
  'MRT',
  'BUS',
  'TAXI',
  'OTHERS',
];

export interface TransportModeConfig {
  mode: TransportModeType;
  label: string;
  icon: string;
  hasNumber: boolean;
  numberLabel?: string;
  numberPlaceholder?: string;
  fromPlaceholder: string;
  toPlaceholder: string;
}

export const TRANSPORT_MODES: TransportModeConfig[] = [
  {
    mode: 'FLIGHT',
    label: 'Flight',
    icon: 'flight',
    hasNumber: true,
    numberLabel: 'Flight Number',
    numberPlaceholder: 'e.g. NH 802 / JL 501',
    fromPlaceholder: 'e.g. Narita Airport (NRT)',
    toPlaceholder: 'e.g. Kansai Airport (KIX)',
  },
  {
    mode: 'TRAIN',
    label: 'Train',
    icon: 'train',
    hasNumber: true,
    numberLabel: 'Train Number',
    numberPlaceholder: "e.g. N'EX 22 / Nozomi 35",
    fromPlaceholder: 'e.g. Tokyo Station',
    toPlaceholder: 'e.g. Kyoto Station',
  },
  {
    mode: 'MRT',
    label: 'MRT',
    icon: 'subway',
    hasNumber: false,
    fromPlaceholder: 'e.g. Shibuya Station',
    toPlaceholder: 'e.g. Shinjuku Station',
  },
  {
    mode: 'BUS',
    label: 'Bus',
    icon: 'directions_bus',
    hasNumber: false,
    fromPlaceholder: 'e.g. Shinjuku Expressway Terminal',
    toPlaceholder: 'e.g. Kawaguchiko Station',
  },
  {
    mode: 'TAXI',
    label: 'Taxi',
    icon: 'local_taxi',
    hasNumber: false,
    fromPlaceholder: 'e.g. Hotel Lobby',
    toPlaceholder: 'e.g. Tokyo Station West Exit',
  },
  {
    mode: 'OTHERS',
    label: 'Others',
    icon: 'commute',
    hasNumber: false,
    fromPlaceholder: 'e.g. Ferry Terminal / Pick-up Point',
    toPlaceholder: 'e.g. Destination Drop-off',
  },
];

export function getTransportModeConfig(
  mode?: TransportModeType | string | null
): TransportModeConfig {
  return (
    TRANSPORT_MODES.find((t) => t.mode === mode) || TRANSPORT_MODES[5]
  );
}

export function buildTransportTitle({
  transportMode,
  transportFrom,
  transportTo,
  transportNumber,
}: {
  transportMode?: TransportModeType | string | null;
  transportFrom?: string | null;
  transportTo?: string | null;
  transportNumber?: string | null;
}): string {
  const cfg = getTransportModeConfig(transportMode);
  const from = (transportFrom || '').trim();
  const to = (transportTo || '').trim();
  const num = cfg.hasNumber ? (transportNumber || '').trim() : '';

  const prefix = num ? `${cfg.label} ${num}` : cfg.label;
  if (from && to) {
    return `${prefix}: ${from} → ${to}`;
  }
  if (from) {
    return `${prefix}: From ${from}`;
  }
  if (to) {
    return `${prefix}: To ${to}`;
  }
  return prefix;
}

