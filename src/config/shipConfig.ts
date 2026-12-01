export type SceneId =
  | 'exterior'
  | 'concourse'
  | 'lift'
  | 'basic'
  | 'premium'
  | 'vip'
  | 'bridge'
  | 'galley'
  | 'observatory'
  | 'service'
  | 'pod';

export interface ShipStatusConfig {
  shipName: string;
  dayNumber: number;
  daysUntilSail: number;
  aboardCount: number;
  loreCapacity: number;
  currentCoordinates: string;
  seaState: string;
  hullIntegrity: string;
}

export const DEFAULT_SHIP_CONFIG: ShipStatusConfig = {
  shipName: 'SAVIOUR',
  dayNumber: 3,
  daysUntilSail: 2,
  aboardCount: 112,
  loreCapacity: 250000,
  currentCoordinates: '47°14\'N · 31°08\'W · North Atlantic Staging',
  seaState: 'Blue Ocean Swell · Clear Horizon',
  hullIntegrity: '100% · All Bulkheads Sealed',
};

export interface DeckDefinition {
  id: SceneId;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  accessTier: 'Public' | 'Resident' | 'Premium' | 'VIP' | 'Restricted' | 'Crew / Story';
  colorHex: string;
  podRange?: [number, number];
}

export const SHIP_DECKS: DeckDefinition[] = [
  {
    id: 'concourse',
    code: 'MC',
    name: 'Main Concourse',
    subtitle: 'Boarding & Resident Services · Compass Atrium',
    description:
      'Two-storey orientation hub with the rotating brass model of Saviour, central reception desk, transparent ocean windows, and deck directory.',
    accessTier: 'Public',
    colorHex: '#e5c787',
  },
  {
    id: 'basic',
    code: 'D-04',
    name: 'Basic Deck',
    subtitle: 'Seats B-01 to B-76 · Practical Passenger Seating & Sealed Door',
    description:
      'Assigned comfortable passenger seating for all 76 Basic Deck followers, transparent sea windows, LED ceiling fixtures, light switches, and a sealed bulkhead door at the corridor end.',
    accessTier: 'Resident',
    colorHex: '#4be3c2',
  },
  {
    id: 'galley',
    code: 'D-04G',
    name: 'The Galley Café',
    subtitle: 'Checkered Marble · Orrery Chandelier · Chef @makieruo',
    description:
      'Exact livetheship.vip Galley style: checkered white/slate marble floor, golden Orrery planetary chandelier, crimson velvet booths, teal dining chairs, and illuminated menu board.',
    accessTier: 'Public',
    colorHex: '#f0a868',
  },
  {
    id: 'premium',
    code: 'D-07',
    name: 'Premium Deck',
    subtitle: 'Seats P-01 to P-26 · Luxury Lounge Seating & Brass Side Items',
    description:
      'Plush burgundy & navy armchairs for every Premium Deck follower, accompanied by marble-top brass side tables, warm table lamps, golden ship models, and wide ocean windows.',
    accessTier: 'Premium',
    colorHex: '#d9a76a',
  },
  {
    id: 'vip',
    code: 'D-09',
    name: 'VIP Deck Corridor',
    subtitle: 'Pods 896–903 · Art Deco Doors & Sealed Restricted Bulkhead',
    description:
      'Exact livetheship.vip Deck 9 style: glowing ruby/purple runner carpet, Art Deco gold-fan walls, glowing pendant dome lamps, VIP private pods with cyan windows, and a locked RESTRICTED door at the far end.',
    accessTier: 'VIP',
    colorHex: '#c58af9',
    podRange: [896, 903],
  },
  {
    id: 'bridge',
    code: 'BRG',
    name: 'Top Command Control Room',
    subtitle: 'Captain @jettfunn, Co-Captain @collin.etheridge, @f3lix & Guard @jesus_dagoatt',
    description:
      'High-level ship command center at the top of Saviour with wrap-around transparent ocean windshield, glowing holographic radar table, active officers pressing control buttons, and patrolling security guard.',
    accessTier: 'Restricted',
    colorHex: '#f4d998',
  },
  {
    id: 'observatory',
    code: 'D-11',
    name: 'Observatory & Viewing Deck',
    subtitle: 'Panoramic Ocean Windows · Star Map & Telescope',
    description:
      'Upper glass sanctuary overlooking the blue sea with celestial chart table, LED dome rings, and interactive brass navigation telescope.',
    accessTier: 'Public',
    colorHex: '#63b3ed',
  },
  {
    id: 'service',
    code: 'S-01',
    name: 'Lower Service Deck',
    subtitle: 'Bulkheads 01–08 · Watertight Sealed Door & Auxiliary Relays',
    description:
      'Industrial lower corridor with pulsing status lamps, overhead conduits, light switches, and a locked sealed watertight door at the end.',
    accessTier: 'Crew / Story',
    colorHex: '#e05a5a',
  },
  {
    id: 'exterior',
    code: 'EXT',
    name: 'Outside Saviour',
    subtitle: 'Three-Quarter Ocean Orbit · Day & Night Sea',
    description:
      'Orbit Saviour on the open blue ocean. Toggle between bright Day sunshine and glowing Night LED illumination.',
    accessTier: 'Public',
    colorHex: '#98a6be',
  },
];
