import { SceneId } from './shipConfig';

export interface CastCharacter {
  id: string;
  handle: string;
  displayName: string;
  roleTitle: string;
  isCrew: boolean;
  deckId: SceneId;
  tier: 'VIP' | 'Premium' | 'Basic' | 'Crew';
  podNumber?: number;
  seatLabel?: string;
  position: [number, number, number];
  rotationY: number;
  uniformColor: string;
  accentColor: string;
  skinTone: string;
  hatType?: 'captain' | 'officer' | 'guard' | 'chef' | 'beanie' | 'none';
  activity:
    | 'helm'
    | 'console'
    | 'guard_patrol'
    | 'cooking'
    | 'carrying'
    | 'walking'
    | 'seated'
    | 'window'
    | 'talking';
  patrolRangeZ?: [number, number];
  patrolRangeX?: [number, number];
  walkSpeed?: number;
  bio: string;
  statusLine: string;
}

export interface ResidentPodRecord {
  podNumber: number;
  deckId: 'basic' | 'premium' | 'vip';
  ownerHandle: string;
  displayName: string;
  roleBadge: string;
  privacy: 'public' | 'friends' | 'private';
  online: boolean;
  bio: string;
  wallColor: string;
  stars: number;
  items: { itemId: string; gridX: number; gridZ: number; rotY: number }[];
  guestbook: { from: string; text: string; time: string }[];
}

export const VIP_FOLLOWERS: string[] = [
  'slumpzz415',
  'mirinda_0607',
  'suha5h.xyz_',
  '007lostinreality',
  'ananya.garimidi',
];

export const PREMIUM_FOLLOWERS: string[] = [
  'zainnali_44',
  'navneet96819',
  'csharp2013',
  'luka.laske',
  'shadowclan_me',
  'mj_warrior666',
  'barrak_alghais',
  'jztsandrah',
  'kingma0214',
  'andrearomano1506',
  'billykasters',
  'var1daan',
  'kaidanangus',
  'shiva_thakur00.5',
  'ognjen_vukovojac',
  'r.sale14',
  'i.sa_me9',
  '__.kxyd3n',
  'zl1jon',
  'spicyhatnachos123',
  'big_red121710',
  'allmortals_shallfall',
  'aaryancaptures',
  'yingniyaa_',
  'iaf810_officer',
];

export const BASIC_FOLLOWERS: string[] = [
  'netrebameno1312',
  'vsoliman42',
  'malekakkad_',
  'klemenmatija',
  'dubjay1k',
  'existentially_challenged_here',
  'eli_gutierrez67',
  'jsmtgoat',
  'luv_darkskinsss',
  'dylan_p250208',
  'tj_love4life',
  'tiaan9043',
  'noahberlioe',
  'dikkeliciouss',
  'joshua.cooling',
  'agasthya_147',
  'dashaouna_',
  'ben.ting2',
  'sh1ch1ck3nnn',
  'hunter.dezaivion',
  'elias15n_',
  'kelojl',
  'nemo2chopped',
  'michael.uhhidk',
  'cbiagio4',
  'yourlamegf',
  'bhumin06',
  'carterfsd09',
  'gage.fergg',
  'usamaiftikhar1999',
  'pilot_og41ife',
  'kinglebron_lover198',
  'havenheimer',
  'woxkwhitx',
  'allmight_fang',
  'kurdo366z',
  'rundquist_27',
  'be_creative_jayyyy',
  '6m0ke',
  'maxca_v',
  'cant.be_sanjeev',
  'mick_hopes_freedom',
  'solo_ints17',
  'marieroenn11',
  'bmw_man__49696',
  'rohanmitra2001',
  '5starr._unknownn',
  'ishantkushwah12041',
  'k.h.u.s.h.i_kushwaha',
  'sandlerwilcobly',
  'butchroll',
  'kenzou5149',
  'slatkvamp',
  'diana.m.m16',
  'seip007',
  'mousumiislam972',
  'alioune30146',
  'squirrel.2443321',
  'gecko.43623092',
  'chipmunk.5873530',
  'owl.98372149',
  'chameleon.70940190',
  'jordanadams77188',
  'jayjbou',
  'airlineatlas',
  'matt.skoro',
  'sivadcamden20',
  'domboler1228',
  'a.ura06',
  'w3irdkidfrmda504',
  'seth_md17',
  'ewr_touaf',
  'oakesfrederick58',
  'themanwhoeddonqulio',
  'sarahk382',
  'agentcotybagz808',
];

const SKIN_TONES = ['#eabfa0', '#d8a07a', '#f2ccb4', '#c68b63', '#e2b18e', '#b57c56'];
const PREMIUM_OUTFITS = ['#5e273a', '#1d3c58', '#2a4d47', '#4a3159', '#5a3d28', '#25395c'];
const BASIC_OUTFITS = ['#223a54', '#2a4858', '#35495e', '#26453e', '#3c4354', '#1f364d'];
const VIP_OUTFITS = ['#4a1f43', '#1c2d4f', '#5c2338', '#2d2047', '#3b2854'];

function buildCompleteCastAndFollowers(): CastCharacter[] {
  const list: CastCharacter[] = [
    // 1. Command Bridge Control Room Officers & Guard (Collision-free positions behind consoles/wheel on raised dais y=0.18!)
    {
      id: 'cast-jettfunn',
      handle: '@jettfunn',
      displayName: 'Captain Jett',
      roleTitle: 'Captain · Command Control',
      isCrew: true,
      deckId: 'bridge',
      tier: 'Crew',
      podNumber: 901,
      seatLabel: 'Bridge Helm Command Station #1',
      // Helm is at z = -6.45; Captain stands on the dais at y=0.18, z=-5.55 facing forward (rotationY: Math.PI)
      position: [0, 0.18, -5.55],
      rotationY: Math.PI,
      uniformColor: '#0e1f3a',
      accentColor: '#f4d998',
      skinTone: '#e0b18c',
      hatType: 'captain',
      activity: 'helm',
      bio: 'Captain of Saviour (also berthed on Premium Deck). Actively steering the helm, checking radar vectors, and operating bridge throttles.',
      statusLine: 'Command Bridge · Operating Helm & Radar Controls',
    },
    {
      id: 'cast-collin',
      handle: '@collin.etheridge',
      displayName: 'Collin Etheridge',
      roleTitle: 'Co-Captain · Control Wing',
      isCrew: true,
      deckId: 'bridge',
      tier: 'Crew',
      podNumber: 902,
      seatLabel: 'Bridge Co-Captain Control Station #2',
      // Console is at x=2.8, z=-5.9; Co-Captain stands cleanly behind it at x=2.8, y=0.18, z=-5.05 facing console
      position: [2.8, 0.18, -5.05],
      rotationY: Math.PI - 0.25,
      uniformColor: '#152a4a',
      accentColor: '#e5c787',
      skinTone: '#eabfa0',
      hatType: 'officer',
      activity: 'console',
      bio: 'Co-Captain working the starboard bridge control desk, pressing telemetry switches and scanning sea charts.',
      statusLine: 'Command Bridge · Pressing Control Switches & Trim',
    },
    {
      id: 'cast-f3lix',
      handle: '@f3lix',
      displayName: 'Felix',
      roleTitle: 'Chief Navigator',
      isCrew: true,
      deckId: 'bridge',
      tier: 'Crew',
      podNumber: 903,
      seatLabel: 'Bridge Navigation Plotter #3',
      // Console is at x=-2.8, z=-5.9; Felix stands cleanly behind it at x=-2.8, y=0.18, z=-5.05 facing console
      position: [-2.8, 0.18, -5.05],
      rotationY: Math.PI + 0.25,
      uniformColor: '#173054',
      accentColor: '#4be3c2',
      skinTone: '#f0c8ad',
      hatType: 'officer',
      activity: 'console',
      bio: 'Chief Navigator Felix plotting ocean waypoints, beacon telemetry, and compass headings on the port bridge console.',
      statusLine: 'Command Bridge · Calibrating Navigation Waypoints',
    },
    {
      id: 'cast-jesus',
      handle: '@jesus_dagoatt',
      displayName: 'Jesus',
      roleTitle: 'Guard / Security Officer',
      isCrew: true,
      deckId: 'bridge',
      tier: 'Crew',
      seatLabel: 'Bridge Perimeter Patrol & Premium Berth #43',
      // Clear open floor at z = 1.4 across the security threshold
      position: [-3.0, 0, 1.4],
      rotationY: 1.57,
      uniformColor: '#1a273d',
      accentColor: '#4be3c2',
      skinTone: '#c9936b',
      hatType: 'guard',
      activity: 'guard_patrol',
      patrolRangeX: [-3.4, 3.4],
      walkSpeed: 1.3,
      bio: 'Guard / Security Officer actively patrolling back and forth across the Command Bridge threshold to protect the control room.',
      statusLine: 'Patrolling Command Bridge Threshold',
    },

    // 2. The Galley Crew (Collision-free! Counter is at z=-5.2 [occupying -5.85 to -4.55], so Chef @makieruo stands BEHIND the counter at z=-6.35 facing +Z [rotationY: 0]!)
    {
      id: 'cast-makieruo',
      handle: '@makieruo',
      displayName: 'Chef Makieruo',
      roleTitle: 'Head Chef (Premium Deck)',
      isCrew: true,
      deckId: 'galley',
      tier: 'Crew',
      seatLabel: 'Galley Service Counter & Premium Lounge Seat #P-01',
      position: [-1.2, 0, -6.35],
      rotationY: 0,
      uniformColor: '#f5f2eb',
      accentColor: '#e5c787',
      skinTone: '#ecc5a8',
      hatType: 'chef',
      activity: 'cooking',
      bio: 'Head Chef of Saviour (resident of Premium Deck). Running the Galley café counter and hot ration line.',
      statusLine: 'Behind The Galley Counter · Preparing Ark Burgers & Broth',
    },
    {
      id: 'cast-person3578',
      handle: '@person__3578',
      displayName: 'Person 3578',
      roleTitle: 'Galley & Supply Crew (Basic Deck)',
      isCrew: true,
      deckId: 'galley',
      tier: 'Crew',
      seatLabel: 'Galley Supply Route & Basic Seat #B-65',
      // Walks in the wide clear central aisle at x = -1.2 between z = -2.8 and z = 4.5 (clear of booths at x=-4.6 and tables at x=2.2+)
      position: [-1.2, 0, 0.5],
      rotationY: 0,
      uniformColor: '#1f3d61',
      accentColor: '#4be3c2',
      skinTone: '#d7a27b',
      hatType: 'beanie',
      activity: 'walking',
      patrolRangeZ: [-2.6, 4.6],
      walkSpeed: 1.2,
      bio: 'Moving provisions and hot trays between Chef @makieruo’s counter and the dining tables.',
      statusLine: 'Walking Galley Aisle · Delivering Rations',
    },

    // Reception Steward in Main Concourse (Desk is at z=-5.2; Steward stands cleanly BEHIND the desk at z=-6.25 facing +Z [rotationY: 0])
    {
      id: 'cast-aria',
      handle: '@aria.marina',
      displayName: 'Aria Marina',
      roleTitle: 'Boarding Desk Steward',
      isCrew: true,
      deckId: 'concourse',
      tier: 'Crew',
      seatLabel: 'Main Concourse Reception Desk',
      position: [0, 0, -6.25],
      rotationY: 0,
      uniformColor: '#15294a',
      accentColor: '#e5c787',
      skinTone: '#e6b89c',
      hatType: 'officer',
      activity: 'console',
      bio: 'Welcoming passengers at the Main Concourse reception desk and assigning personal pods.',
      statusLine: 'Main Concourse Desk · Assigning Resident Pods',
    },
  ];

  // 3. VIP Deck Guests (Pods 900..896 in the Art Deco VIP Corridor — walk in clear central runner aisle x = -0.8 to 0.8)
  VIP_FOLLOWERS.forEach((rawHandle, idx) => {
    const handle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    const podNum = 900 - idx;
    const laneX = idx % 2 === 0 ? -0.65 : 0.65;
    const zBase = -6 + idx * 3.0;
    list.push({
      id: `vip-${rawHandle}`,
      handle,
      displayName: rawHandle,
      roleTitle: `VIP Pod #${podNum}`,
      isCrew: false,
      deckId: 'vip',
      tier: 'VIP',
      podNumber: podNum,
      seatLabel: `VIP Personal Pod #${podNum}`,
      position: [laneX, 0, zBase],
      rotationY: idx % 2 === 0 ? 0 : Math.PI,
      uniformColor: VIP_OUTFITS[idx % VIP_OUTFITS.length],
      accentColor: '#f4d998',
      skinTone: SKIN_TONES[idx % SKIN_TONES.length],
      hatType: 'none',
      activity: 'walking',
      patrolRangeZ: [-9.5, 8.5],
      walkSpeed: 0.9 + (idx % 3) * 0.18,
      bio: `VIP Guest aboard Saviour with personal luxury Pod #${podNum} on the Art Deco VIP Corridor.`,
      statusLine: `VIP Deck · Pod #${podNum} Resident`,
    });
  });

  // 4. Premium Deck Followers (Seated avatars aligned cleanly on seat cushions at x = ±3.42, and walking avatars in the clear carpet lanes x = ±0.85)
  PREMIUM_FOLLOWERS.forEach((rawHandle, idx) => {
    const handle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    const seatNum = idx + 1;
    const seatCode = `P-${String(seatNum).padStart(2, '0')}`;

    const row = Math.floor(idx / 2);
    const side = idx % 2 === 0 ? -1 : 1;
    const zPos = -11.5 + row * 1.95;
    const isRoaming = idx % 3 === 0;

    list.push({
      id: `prem-${rawHandle}`,
      handle,
      displayName: rawHandle,
      roleTitle: `Premium Seat ${seatCode}`,
      isCrew: rawHandle === 'iaf810_officer',
      deckId: 'premium',
      tier: 'Premium',
      seatLabel: `Premium Luxury Lounge Seat ${seatCode}`,
      // When seated, sit slightly forward on the chair cushion (side * 3.38) so their back doesn't clip through the chair backrest
      position: isRoaming ? [side * 0.85, 0, zPos] : [side * 3.38, 0.04, zPos],
      rotationY: isRoaming ? 0 : side < 0 ? Math.PI / 2 : -Math.PI / 2,
      uniformColor: PREMIUM_OUTFITS[idx % PREMIUM_OUTFITS.length],
      accentColor: '#e5c787',
      skinTone: SKIN_TONES[idx % SKIN_TONES.length],
      hatType: rawHandle === 'iaf810_officer' ? 'officer' : 'none',
      activity: isRoaming ? 'walking' : 'seated',
      patrolRangeZ: isRoaming ? [-11.5, 10.5] : undefined,
      walkSpeed: 0.9 + (idx % 4) * 0.14,
      bio: `Confirmed Premium Deck passenger seated at luxury armchair ${seatCode} with brass side-table & lamp.`,
      statusLine: isRoaming
        ? `Strolling Premium Deck Promenade (Seat ${seatCode})`
        : `Relaxing in Premium Luxury Seat ${seatCode}`,
    });
  });

  // 5. Basic Deck Followers (76 passengers! Seated cleanly on their chair cushions, or walking in the clear central corridor aisle x = ±0.75)
  BASIC_FOLLOWERS.forEach((rawHandle, idx) => {
    const handle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    const seatNum = idx + 1;
    const seatCode = `B-${String(seatNum).padStart(2, '0')}`;

    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const xOffsets = [-3.82, -2.62, 2.62, 3.82];
    const zPos = -14.5 + row * 1.55;
    const isWalker = idx % 4 === 0;

    list.push({
      id: `basic-${rawHandle}`,
      handle,
      displayName: rawHandle,
      roleTitle: `Basic Seat ${seatCode}`,
      isCrew: false,
      deckId: 'basic',
      tier: 'Basic',
      seatLabel: `Basic Deck Berth Seat ${seatCode}`,
      position: isWalker ? [idx % 8 === 0 ? -0.75 : 0.75, 0, zPos] : [xOffsets[col], 0.06, zPos],
      rotationY: isWalker ? (idx % 8 === 0 ? 0 : Math.PI) : col < 2 ? Math.PI / 2 : -Math.PI / 2,
      uniformColor: BASIC_OUTFITS[idx % BASIC_OUTFITS.length],
      accentColor: '#4be3c2',
      skinTone: SKIN_TONES[idx % SKIN_TONES.length],
      hatType: idx % 7 === 0 ? 'beanie' : 'none',
      activity: isWalker ? 'walking' : 'seated',
      patrolRangeZ: isWalker ? [-13.5, 13.5] : undefined,
      walkSpeed: 1.0 + (idx % 5) * 0.12,
      bio: `Boarded Basic Deck resident assigned to Seat ${seatCode} aboard Saviour.`,
      statusLine: isWalker
        ? `Walking Basic Deck Corridor (Seat ${seatCode})`
        : `Seated at Basic Deck Berth ${seatCode}`,
    });
  });

  // 6. Main Concourse Walkers (Clear lanes at x = ±2.8 and x = ±3.6, completely clear of the center brass ship pedestal at r=1.35 and side sofas at x=±6.0!)
  const concourseVisitors = [
    { handle: '@zainnali_44', role: 'Premium Seat P-01', x: -2.8, z: -2.0, zRange: [-3.8, 5.5] as [number, number] },
    { handle: '@slumpzz415', role: 'VIP Pod #900', x: 2.8, z: 1.5, zRange: [-3.8, 5.5] as [number, number] },
    { handle: '@netrebameno1312', role: 'Basic Seat B-01', x: -3.6, z: 3.2, zRange: [-3.5, 6.0] as [number, number] },
    { handle: '@vsoliman42', role: 'Basic Seat B-02', x: 3.6, z: -1.5, zRange: [-3.5, 6.0] as [number, number] },
  ];
  concourseVisitors.forEach((v, i) => {
    list.push({
      id: `concourse-vis-${i}`,
      handle: v.handle,
      displayName: v.handle.replace('@', ''),
      roleTitle: v.role,
      isCrew: false,
      deckId: 'concourse',
      tier: 'Premium',
      seatLabel: v.role,
      position: [v.x, 0, v.z],
      rotationY: 0,
      uniformColor: PREMIUM_OUTFITS[i % PREMIUM_OUTFITS.length],
      accentColor: '#f3d893',
      skinTone: SKIN_TONES[i % SKIN_TONES.length],
      hatType: 'none',
      activity: 'walking',
      patrolRangeZ: v.zRange,
      walkSpeed: 1.1,
      bio: `Exploring the Main Concourse compass lobby before departure (${v.role}).`,
      statusLine: 'Main Concourse · Walking & Chatting',
    });
  });

  // 7. Galley Café Visitors (Walking in clear aisles x = -2.2 and x = 0.2, completely clear of booths and café tables!)
  const galleyDiners = [
    { handle: '@navneet96819', role: 'Premium Seat P-02', x: -2.3, z: 0.5 },
    { handle: '@csharp2013', role: 'Premium Seat P-03', x: 0.2, z: 1.8 },
    { handle: '@malekakkad_', role: 'Basic Seat B-03', x: -0.5, z: 3.5 },
  ];
  galleyDiners.forEach((g, i) => {
    list.push({
      id: `galley-vis-${i}`,
      handle: g.handle,
      displayName: g.handle.replace('@', ''),
      roleTitle: g.role,
      isCrew: false,
      deckId: 'galley',
      tier: 'Basic',
      seatLabel: g.role,
      position: [g.x, 0, g.z],
      rotationY: 0,
      uniformColor: BASIC_OUTFITS[i % BASIC_OUTFITS.length],
      accentColor: '#e5c787',
      skinTone: SKIN_TONES[(i + 2) % SKIN_TONES.length],
      hatType: 'none',
      activity: 'walking',
      patrolRangeZ: [-2.4, 5.2],
      walkSpeed: 1.05,
      bio: `Visiting Chef @makieruo in The Galley Café (${g.role}).`,
      statusLine: 'The Galley Café · Enjoying Hot Rations',
    });
  });

  return list;
}

export const CORE_CAST_AND_RESIDENTS: CastCharacter[] = buildCompleteCastAndFollowers();

export const INITIAL_RESIDENT_PODS: ResidentPodRecord[] = [
  {
    podNumber: 900,
    deckId: 'vip',
    ownerHandle: '@slumpzz415',
    displayName: 'slumpzz415',
    roleBadge: 'VIP Deck Guest · Pod #900',
    privacy: 'public',
    online: true,
    bio: 'VIP Suite #900 on the Art Deco corridor. Velvet plum upholstery, brass lamps, and panoramic ocean glass.',
    wallColor: '#341d3b',
    stars: 42,
    items: [
      { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'chair-burgundy', gridX: 1, gridZ: 1, rotY: 3 },
      { itemId: 'lamp-amber', gridX: -1, gridZ: 1, rotY: 0 },
      { itemId: 'model-ship', gridX: 0, gridZ: 0, rotY: 0 },
    ],
    guestbook: [
      { from: '@jettfunn', text: 'Welcome aboard VIP Suite 900! Smooth seas ahead.', time: '1h ago' },
    ],
  },
  {
    podNumber: 899,
    deckId: 'vip',
    ownerHandle: '@mirinda_0607',
    displayName: 'mirinda_0607',
    roleBadge: 'VIP Deck Guest · Pod #899',
    privacy: 'public',
    online: true,
    bio: 'VIP Suite #899 right across the glowing purple carpet corridor.',
    wallColor: '#3b2447',
    stars: 39,
    items: [
      { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'plant-monstera', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'globe-compass', gridX: 0, gridZ: 0, rotY: 0 },
      { itemId: 'lamp-amber', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 898,
    deckId: 'vip',
    ownerHandle: '@suha5h.xyz_',
    displayName: 'suha5h.xyz_',
    roleBadge: 'VIP Deck Guest · Pod #898',
    privacy: 'public',
    online: true,
    bio: 'VIP Suite #898 · Custom brass trim and celestial astrolabe.',
    wallColor: '#2d1c38',
    stars: 35,
    items: [
      { itemId: 'bed-navy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'lamp-amber', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 897,
    deckId: 'vip',
    ownerHandle: '@007lostinreality',
    displayName: '007lostinreality',
    roleBadge: 'VIP Deck Guest · Pod #897',
    privacy: 'public',
    online: true,
    bio: 'VIP Suite #897 · Ocean views and midnight tea.',
    wallColor: '#1d2b48',
    stars: 31,
    items: [
      { itemId: 'bed-teal', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'chair-burgundy', gridX: 1, gridZ: 0, rotY: 2 },
      { itemId: 'plant-fern', gridX: -1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 896,
    deckId: 'vip',
    ownerHandle: '@ananya.garimidi',
    displayName: 'ananya.garimidi',
    roleBadge: 'VIP Deck Guest · Pod #896',
    privacy: 'public',
    online: true,
    bio: 'VIP Suite #896 · Stargazing charts and botanical planters.',
    wallColor: '#381f38',
    stars: 46,
    items: [
      { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'plant-monstera', gridX: -1, gridZ: 1, rotY: 0 },
      { itemId: 'lamp-amber', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 901,
    deckId: 'vip',
    ownerHandle: '@jettfunn',
    displayName: 'Captain Jett',
    roleBadge: 'Captain of Saviour',
    privacy: 'public',
    online: true,
    bio: 'Captain’s Quarters & Command Suite. Usually on the Command Bridge at the top of the ship.',
    wallColor: '#1c2a48',
    stars: 95,
    items: [
      { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'model-ship', gridX: 0, gridZ: 0, rotY: 0 },
      { itemId: 'globe-compass', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 902,
    deckId: 'vip',
    ownerHandle: '@collin.etheridge',
    displayName: 'Collin Etheridge',
    roleBadge: 'Co-Captain',
    privacy: 'public',
    online: true,
    bio: 'Co-Captain’s Cabin. Navigation logs and weather instruments.',
    wallColor: '#182b44',
    stars: 74,
    items: [
      { itemId: 'bed-navy', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'globe-compass', gridX: 0, gridZ: 0, rotY: 0 },
    ],
    guestbook: [],
  },
  {
    podNumber: 903,
    deckId: 'vip',
    ownerHandle: '@f3lix',
    displayName: 'Felix',
    roleBadge: 'Chief Navigator',
    privacy: 'public',
    online: true,
    bio: 'Chief Navigator’s Cabin. Star maps, sextants, and compasses.',
    wallColor: '#1a3448',
    stars: 68,
    items: [
      { itemId: 'bed-teal', gridX: -1, gridZ: -1, rotY: 0 },
      { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
      { itemId: 'globe-compass', gridX: 1, gridZ: 1, rotY: 0 },
    ],
    guestbook: [],
  },
];
