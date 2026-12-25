export type M4ModelId =
  | 'coupe'
  | 'xdrive'
  | 'convertible'
  | 'cs'
  | 'csl';

export type PaintId =
  | 'isle-of-man'
  | 'sao-paulo'
  | 'toronto-red'
  | 'brooklyn-grey'
  | 'frozen-portimao'
  | 'black-sapphire';

export type WheelId = '826m-bicolor' | '826m-black' | '827m-bronze' | '1000m-gold';
export type CaliperId = 'm-blue' | 'm-red' | 'ceramic-gold';

export type AnatomyMode =
  | 'exterior'
  | 'xray'
  | 'exploded'
  | 'engine'
  | 'interior'
  | 'cutaway';

export type PartCategory =
  | 'Powertrain'
  | 'Chassis'
  | 'Body'
  | 'Interior'
  | 'Electronics';

export interface PaintOption {
  id: PaintId;
  name: string;
  hex: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  frozen: boolean;
  priceDelta: number;
}

export interface WheelOption {
  id: WheelId;
  name: string;
  size: string;
  spokeColor: string;
  accentColor: string;
  priceDelta: number;
  style: 'y-spoke' | 'split-cross';
}

export interface CaliperOption {
  id: CaliperId;
  name: string;
  hex: string;
  discColor: string;
  priceDelta: number;
}

export interface CarVariantConfig {
  id: M4ModelId;
  code: string;
  name: string;
  shortName: string;
  year: string;
  tagline: string;
  powerPs: number;
  powerHp: number;
  torqueNm: number;
  weightKg: number;
  zeroToHundred: string;
  topSpeedKmh: number;
  drivetrain: string;
  transmission: string;
  nurburgringLap?: string;
  basePriceUsd: number;
  defaultPaint: PaintId;
  defaultWheel: WheelId;
  defaultCaliper: CaliperId;
  tintHex: string;
  drlColor: string;
  isConvertible: boolean;
  hasDucktail: boolean;
  hasCarbonLip: boolean;
  hasRedStripes: boolean;
  hasHalfCage: boolean;
  hasXDrive: boolean;
  hasOledTaillights: boolean;
  tyreLabel: string;
  frontSplitterStyle: 'standard' | 'cs' | 'csl';
  roofStyle: 'carbon' | 'soft-top' | 'csl-carbon';
}

export interface PartSpec {
  id: string;
  name: string;
  category: PartCategory;
  material: string;
  weight: string;
  functionText: string;
  xrayColor: string;
  explodeVec: [number, number, number];
  focusOffset: [number, number, number];
}

export interface HotspotDef {
  id: string;
  label: string;
  subtitle: string;
  description: string;
  position: [number, number, number];
  mode: 'exterior' | 'interior';
}

export interface HeritageItem {
  year: string;
  chassis: string;
  name: string;
  engine: string;
  power: string;
  weight: string;
  highlight: string;
  image?: string;
  accentHex: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  spec: string;
  image: string;
  span?: 'wide' | 'tall' | 'standard';
}

export const M4_DIMENSIONS = {
  length: 4.794,
  width: 1.887,
  height: 1.393,
  wheelbase: 2.857,
  frontWheelZ: 1.43,
  rearWheelZ: -1.427,
  trackFront: 1.617,
  trackRear: 1.605,
  wheelRadiusFront: 0.34,
  wheelRadiusRear: 0.35,
  groundClearance: 0.12,
};

export const PAINT_OPTIONS: PaintOption[] = [
  {
    id: 'isle-of-man',
    name: 'Isle of Man Green',
    hex: '#0B5A3F',
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    frozen: false,
    priceDelta: 0,
  },
  {
    id: 'sao-paulo',
    name: 'Sao Paulo Yellow',
    hex: '#C4CF22',
    metalness: 0.22,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    frozen: false,
    priceDelta: 0,
  },
  {
    id: 'toronto-red',
    name: 'Toronto Red Metallic',
    hex: '#A81C18',
    metalness: 0.68,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    frozen: false,
    priceDelta: 650,
  },
  {
    id: 'brooklyn-grey',
    name: 'Brooklyn Grey Metallic',
    hex: '#7C848C',
    metalness: 0.45,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    frozen: false,
    priceDelta: 650,
  },
  {
    id: 'frozen-portimao',
    name: 'Frozen Portimao Blue',
    hex: '#193B8A',
    metalness: 0.65,
    roughness: 0.56,
    clearcoat: 0.12,
    clearcoatRoughness: 0.55,
    frozen: true,
    priceDelta: 3600,
  },
  {
    id: 'black-sapphire',
    name: 'Black Sapphire Metallic',
    hex: '#141619',
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    frozen: false,
    priceDelta: 650,
  },
];

export const WHEEL_OPTIONS: WheelOption[] = [
  {
    id: '826m-bicolor',
    name: '826M Bi-Colour',
    size: '19" / 20" Forged',
    spokeColor: '#B8BFC7',
    accentColor: '#1E2126',
    priceDelta: 0,
    style: 'y-spoke',
  },
  {
    id: '826m-black',
    name: '826M Jet Black',
    size: '19" / 20" Forged',
    spokeColor: '#1C1E22',
    accentColor: '#101214',
    priceDelta: 1300,
    style: 'y-spoke',
  },
  {
    id: '827m-bronze',
    name: '827M Gold Bronze',
    size: '19" / 20" CS Forged',
    spokeColor: '#8B7348',
    accentColor: '#56472A',
    priceDelta: 2900,
    style: 'split-cross',
  },
  {
    id: '1000m-gold',
    name: '1000M Frozen Gold',
    size: '20" / 21" M Performance',
    spokeColor: '#BFA15F',
    accentColor: '#6D5A30',
    priceDelta: 4800,
    style: 'split-cross',
  },
];

export const CALIPER_OPTIONS: CaliperOption[] = [
  {
    id: 'm-blue',
    name: 'M Compound Blue',
    hex: '#1C69D4',
    discColor: '#8D939C',
    priceDelta: 0,
  },
  {
    id: 'm-red',
    name: 'M Compound Red',
    hex: '#D9221A',
    discColor: '#8D939C',
    priceDelta: 0,
  },
  {
    id: 'ceramic-gold',
    name: 'M Carbon Ceramic Gold',
    hex: '#C99A2E',
    discColor: '#3A3E44',
    priceDelta: 8500,
  },
];

export const CAR_VARIANTS: CarVariantConfig[] = [
  {
    id: 'coupe',
    code: 'G82',
    name: 'M4 Competition Coupé',
    shortName: 'COMPETITION COUPÉ',
    year: '2025',
    tagline: 'Pure rear-wheel-drive balance anchored by a twin-turbo inline-six.',
    powerPs: 510,
    powerHp: 503,
    torqueNm: 650,
    weightKg: 1725,
    zeroToHundred: '3.9 s',
    topSpeedKmh: 290,
    drivetrain: 'Rear-Wheel Drive',
    transmission: '8-Speed M Steptronic',
    basePriceUsd: 83200,
    defaultPaint: 'isle-of-man',
    defaultWheel: '826m-bicolor',
    defaultCaliper: 'm-red',
    tintHex: '#063322',
    drlColor: '#F4F8FF',
    isConvertible: false,
    hasDucktail: false,
    hasCarbonLip: true,
    hasRedStripes: false,
    hasHalfCage: false,
    hasXDrive: false,
    hasOledTaillights: false,
    tyreLabel: 'MICHELIN PILOT SPORT 4 S',
    frontSplitterStyle: 'standard',
    roofStyle: 'carbon',
  },
  {
    id: 'xdrive',
    code: 'G82 LCI',
    name: 'M4 Competition M xDrive',
    shortName: 'M xDRIVE',
    year: '2025',
    tagline: 'Intelligent all-wheel traction delivering relentless 3.5-second launches.',
    powerPs: 530,
    powerHp: 523,
    torqueNm: 650,
    weightKg: 1775,
    zeroToHundred: '3.5 s',
    topSpeedKmh: 290,
    drivetrain: 'M xDrive AWD (2WD Mode)',
    transmission: '8-Speed M Steptronic',
    basePriceUsd: 88300,
    defaultPaint: 'brooklyn-grey',
    defaultWheel: '826m-black',
    defaultCaliper: 'm-blue',
    tintHex: '#182433',
    drlColor: '#F4F8FF',
    isConvertible: false,
    hasDucktail: false,
    hasCarbonLip: true,
    hasRedStripes: false,
    hasHalfCage: false,
    hasXDrive: true,
    hasOledTaillights: true,
    tyreLabel: 'MICHELIN PILOT SPORT 4 S',
    frontSplitterStyle: 'standard',
    roofStyle: 'carbon',
  },
  {
    id: 'convertible',
    code: 'G83',
    name: 'M4 Competition Convertible',
    shortName: 'CONVERTIBLE',
    year: '2025',
    tagline: 'Unfiltered S58 inline-six acoustics beneath an engineered panel-bow soft-top.',
    powerPs: 530,
    powerHp: 523,
    torqueNm: 650,
    weightKg: 1920,
    zeroToHundred: '3.7 s',
    topSpeedKmh: 280,
    drivetrain: 'M xDrive AWD',
    transmission: '8-Speed M Steptronic',
    basePriceUsd: 95300,
    defaultPaint: 'frozen-portimao',
    defaultWheel: '826m-bicolor',
    defaultCaliper: 'ceramic-gold',
    tintHex: '#0A1E46',
    drlColor: '#F4F8FF',
    isConvertible: true,
    hasDucktail: false,
    hasCarbonLip: false,
    hasRedStripes: false,
    hasHalfCage: false,
    hasXDrive: true,
    hasOledTaillights: true,
    tyreLabel: 'MICHELIN PILOT SPORT 4 S',
    frontSplitterStyle: 'standard',
    roofStyle: 'soft-top',
  },
  {
    id: 'cs',
    code: 'G82 CS',
    name: 'BMW M4 CS',
    shortName: 'M4 CS',
    year: '2025',
    tagline: 'Competition Sport calibration with yellow GT DRLs and 550 PS forged fury.',
    powerPs: 550,
    powerHp: 543,
    torqueNm: 650,
    weightKg: 1705,
    zeroToHundred: '3.4 s',
    topSpeedKmh: 302,
    drivetrain: 'M xDrive AWD',
    transmission: '8-Speed M Steptronic',
    nurburgringLap: '7:21.99',
    basePriceUsd: 124675,
    defaultPaint: 'sao-paulo',
    defaultWheel: '827m-bronze',
    defaultCaliper: 'm-red',
    tintHex: '#2C2F08',
    drlColor: '#FFD629',
    isConvertible: false,
    hasDucktail: false,
    hasCarbonLip: true,
    hasRedStripes: false,
    hasHalfCage: false,
    hasXDrive: true,
    hasOledTaillights: true,
    tyreLabel: 'MICHELIN PILOT SPORT CUP 2',
    frontSplitterStyle: 'cs',
    roofStyle: 'carbon',
  },
  {
    id: 'csl',
    code: 'G82 CSL',
    name: 'BMW M4 CSL',
    shortName: 'M4 CSL',
    year: '2024',
    tagline: 'Competition, Sport, Lightweight. 100 kg stripped. Built for the Nordschleife.',
    powerPs: 550,
    powerHp: 543,
    torqueNm: 650,
    weightKg: 1625,
    zeroToHundred: '3.7 s',
    topSpeedKmh: 307,
    drivetrain: 'Rear-Wheel Drive',
    transmission: '8-Speed M Steptronic',
    nurburgringLap: '7:18.14',
    basePriceUsd: 140895,
    defaultPaint: 'brooklyn-grey',
    defaultWheel: '1000m-gold',
    defaultCaliper: 'ceramic-gold',
    tintHex: '#3A0E0E',
    drlColor: '#FFD629',
    isConvertible: false,
    hasDucktail: true,
    hasCarbonLip: false,
    hasRedStripes: true,
    hasHalfCage: true,
    hasXDrive: false,
    hasOledTaillights: true,
    tyreLabel: 'MICHELIN PILOT SPORT CUP 2 R',
    frontSplitterStyle: 'csl',
    roofStyle: 'csl-carbon',
  },
];

export const PARTS_CATALOG: PartSpec[] = [
  {
    id: 'body_shell',
    name: 'CLAR Body Shell',
    category: 'Body',
    material: 'High-strength steel & aluminium',
    weight: '318 kg',
    functionText: 'Ultra-rigid torsional core with widened front and rear wheel arches.',
    xrayColor: '#3A79D8',
    explodeVec: [0, 0.35, 0],
    focusOffset: [4.2, 1.8, 3.8],
  },
  {
    id: 'hood',
    name: 'Powerdome Hood',
    category: 'Body',
    material: 'Aluminium / CFRP (CS, CSL)',
    weight: '11.4 kg',
    functionText: 'Sculpted dual powerdomes clear the top-mounted intercooler plenum and extract heat.',
    xrayColor: '#2B83F6',
    explodeVec: [0, 0.85, 0.45],
    focusOffset: [2.8, 2.0, 2.8],
  },
  {
    id: 'roof',
    name: 'Double-Bubble Roof',
    category: 'Body',
    material: 'Carbon-Fibre Reinforced Polymer',
    weight: '6.8 kg',
    functionText: 'Lowers centre of gravity by 6 mm and channels airflow cleanly over the rear deck.',
    xrayColor: '#4BA0FF',
    explodeVec: [0, 1.15, -0.05],
    focusOffset: [2.5, 2.3, 1.4],
  },
  {
    id: 'front_bumper',
    name: 'Kidney Grille & Air Curtains',
    category: 'Body',
    material: 'Composite ABS / Carbon splitter',
    weight: '9.2 kg',
    functionText: 'Frameless vertical kidney apertures feed dual high-capacity coolant and oil radiators.',
    xrayColor: '#1C69D4',
    explodeVec: [0, 0.05, 1.15],
    focusOffset: [2.4, 1.1, 3.6],
  },
  {
    id: 'rear_bumper',
    name: 'Diffuser & Rear Aero',
    category: 'Body',
    material: 'CFRP composite fins',
    weight: '8.7 kg',
    functionText: 'Accelerates underbody wake airflow to reduce rear-axle lift at 290+ km/h.',
    xrayColor: '#1C69D4',
    explodeVec: [0, 0.08, -1.1],
    focusOffset: [2.5, 1.0, -3.5],
  },
  {
    id: 'trunk',
    name: 'Trunk Lid / CSL Ducktail',
    category: 'Body',
    material: 'CFRP composite (CSL)',
    weight: '5.4 kg',
    functionText: 'Integrated ducktail lip generates substantial high-speed downforce without drag penalty.',
    xrayColor: '#2B83F6',
    explodeVec: [0, 0.85, -0.65],
    focusOffset: [2.5, 1.8, -3.2],
  },
  {
    id: 'door_left',
    name: 'Left Driver Door',
    category: 'Body',
    material: 'Stamped aluminium skin',
    weight: '19.5 kg',
    functionText: 'Frameless acoustic glazing with integrated side-impact reinforcement beams.',
    xrayColor: '#4BA0FF',
    explodeVec: [1.05, 0.1, 0],
    focusOffset: [3.2, 1.4, 1.2],
  },
  {
    id: 'door_right',
    name: 'Right Passenger Door',
    category: 'Body',
    material: 'Stamped aluminium skin',
    weight: '19.5 kg',
    functionText: 'Precision flush shut-line geometry carrying aerodynamic twin-stalk M mirrors.',
    xrayColor: '#4BA0FF',
    explodeVec: [-1.05, 0.1, 0],
    focusOffset: [-3.2, 1.4, 1.2],
  },
  {
    id: 'engine_s58',
    name: 'S58 3.0L Inline-Six',
    category: 'Powertrain',
    material: 'Closed-deck forged aluminium',
    weight: '169 kg',
    functionText: 'Twin mono-scroll turbos, 3D-printed cylinder head core, 7,200 rpm redline.',
    xrayColor: '#E22718',
    explodeVec: [0, 0.55, 0.25],
    focusOffset: [1.9, 1.45, 2.1],
  },
  {
    id: 'gearbox_zf',
    name: '8-Speed M Steptronic',
    category: 'Powertrain',
    material: 'Cast magnesium-aluminium housing',
    weight: '89 kg',
    functionText: 'ZF torque-converter gearbox with Drivelogic shift programming and launch control.',
    xrayColor: '#F58216',
    explodeVec: [0, -0.25, -0.15],
    focusOffset: [2.2, 0.7, 0.4],
  },
  {
    id: 'exhaust_quad',
    name: 'Quad Titanium Exhaust',
    category: 'Powertrain',
    material: 'Thin-wall titanium & stainless',
    weight: '18.2 kg',
    functionText: 'Dual-branch valved acoustic muffler exiting through 100 mm heat-blued tips.',
    xrayColor: '#C8CFD6',
    explodeVec: [0, -0.45, -0.5],
    focusOffset: [2.2, 0.65, -2.8],
  },
  {
    id: 'chassis_subframe',
    name: 'CLAR Floor Pan & Subframes',
    category: 'Chassis',
    material: 'Extruded aluminium & steel',
    weight: '142 kg',
    functionText: 'Direct solid-mounted rear subframe and double-joint front spring strut cradle.',
    xrayColor: '#27AE60',
    explodeVec: [0, -0.55, 0],
    focusOffset: [3.2, 0.9, 2.2],
  },
  {
    id: 'wheels_brakes',
    name: 'Forged Wheels & Brakes',
    category: 'Chassis',
    material: 'Forged alloy / Carbon-ceramic',
    weight: '68 kg (set)',
    functionText: 'Staggered 19"/20" setup with 6-piston fixed front calipers and drilled rotors.',
    xrayColor: '#F2C94C',
    explodeVec: [0, -0.15, 0],
    focusOffset: [2.6, 0.85, 1.8],
  },
  {
    id: 'interior_cockpit',
    name: 'M Carbon Cockpit',
    category: 'Interior',
    material: 'CFRP shells & Merino leather',
    weight: '62 kg',
    functionText: 'Full bucket seats, flat-bottom M wheel, and curved driver-oriented console.',
    xrayColor: '#9B51E0',
    explodeVec: [0, 0.45, -0.15],
    focusOffset: [1.2, 1.35, -0.6],
  },
  {
    id: 'lights_electronics',
    name: 'Laserlight & OLED Array',
    category: 'Electronics',
    material: 'Polycarbonate optics & diodes',
    weight: '12.6 kg',
    functionText: 'Adaptive BMW Laserlight headlamps paired with 3D-layered OLED taillights.',
    xrayColor: '#00D2FF',
    explodeVec: [0, 0.15, 0.55],
    focusOffset: [2.5, 1.15, 3.2],
  },
];

export const HOTSPOTS: HotspotDef[] = [
  {
    id: 'hs-grille',
    label: 'Frameless Kidney Grille',
    subtitle: 'Active Aero Intake',
    description: 'Maximises mass airflow to the low-temperature intercooler circuit and dual oil coolers under sustained track load.',
    position: [0, 0.52, 2.38],
    mode: 'exterior',
  },
  {
    id: 'hs-roof',
    label: 'CFRP Double-Bubble Roof',
    subtitle: 'Carbon Fibre Composite',
    description: 'Moulded from exposed twill carbon weave to shave mass at the highest point of the chassis.',
    position: [0, 1.39, 0.0],
    mode: 'exterior',
  },
  {
    id: 'hs-lights',
    label: 'BMW Laserlight DRLs',
    subtitle: 'Iconic Twin-Icon Optics',
    description: 'High-intensity white (or motorsport yellow on CS/CSL) daytime icons with adaptive beam shaping.',
    position: [0.68, 0.68, 2.15],
    mode: 'exterior',
  },
  {
    id: 'hs-exhaust',
    label: 'Quad 100mm Tailpipes',
    subtitle: 'Titanium Acoustic System',
    description: 'Electronically actuated exhaust flaps shift character from refined touring to raw S58 howl.',
    position: [0.42, 0.34, -2.35],
    mode: 'exterior',
  },
  {
    id: 'hs-wheel',
    label: 'Forged M Wheel & Ceramic',
    subtitle: 'Unsprung Mass Reduction',
    description: 'Six-piston fixed calipers clamp cross-drilled discs for fade-free lap-after-lap deceleration.',
    position: [0.95, 0.38, 1.43],
    mode: 'exterior',
  },
  {
    id: 'hs-int-wheel',
    label: 'M Leather Steering Wheel',
    subtitle: 'Red M1 / M2 Memory',
    description: 'Thick-rimmed flat-bottom profile with carbon shift paddles and dual instant chassis presets.',
    position: [0.38, 0.92, 0.42],
    mode: 'interior',
  },
  {
    id: 'hs-int-display',
    label: 'BMW Curved Display',
    subtitle: 'Live M Telemetry',
    description: 'High-resolution 12.3" + 14.9" glass panel projecting shift lights, RPM curve, and oil temperatures.',
    position: [0.05, 0.96, 0.64],
    mode: 'interior',
  },
  {
    id: 'hs-int-seats',
    label: 'M Carbon Bucket Seats',
    subtitle: '9.6 kg Saved per Pair',
    description: 'Deep lateral bolsters, thigh carbon centre divider, harness pass-throughs, and lit M4 emblems.',
    position: [0.38, 0.72, -0.18],
    mode: 'interior',
  },
  {
    id: 'hs-int-console',
    label: 'Centre Console & Drivelogic',
    subtitle: 'Tactile Red Start Button',
    description: 'Exposed matte carbon trim surrounds the M Steptronic selector and direct Setup/M Mode keys.',
    position: [0, 0.68, 0.16],
    mode: 'interior',
  },
];

export const HERITAGE_ITEMS: HeritageItem[] = [
  {
    year: '1986',
    chassis: 'E30 M3',
    name: 'The Homologation Legend',
    engine: 'S14 2.3L Inline-4',
    power: '200 PS',
    weight: '1,200 kg',
    highlight: 'Box-flared arches and DTM dominance forged the blueprint for every M3 and M4 to follow.',
    image: '/src/assets/images/heritage_e30_m3_1798210417109.jpg',
    accentHex: '#E22718',
  },
  {
    year: '1992',
    chassis: 'E36 M3',
    name: 'Inline-Six Awakening',
    engine: 'S50 3.0L Inline-6',
    power: '286 PS',
    weight: '1,460 kg',
    highlight: 'Introduced the unmistakable straight-six soundtrack and everyday grand touring poise.',
    accentHex: '#1C69D4',
  },
  {
    year: '2003',
    chassis: 'E46 M3 CSL',
    name: 'Carbon & Naturally Aspirated Purity',
    engine: 'S54 3.2L Inline-6',
    power: '360 PS',
    weight: '1,385 kg',
    highlight: 'Pioneered the CFRP roof, ducktail bootlid, and screaming 8,000 rpm airbox induction.',
    image: '/src/assets/images/heritage_e46_csl_1798210418780.jpg',
    accentHex: '#C8C8C8',
  },
  {
    year: '2010',
    chassis: 'E92 M3 GTS',
    name: 'The High-Revving V8 Era',
    engine: 'S65 4.4L V8',
    power: '450 PS',
    weight: '1,530 kg',
    highlight: 'Hand-finished motorsport orange track special with roll cage, titanium exhaust, and coilovers.',
    accentHex: '#F58216',
  },
  {
    year: '2016',
    chassis: 'F82 M4 GTS',
    name: 'Water-Injected Precision',
    engine: 'S55 3.0L Twin-Turbo I6',
    power: '500 PS',
    weight: '1,510 kg',
    highlight: 'Debuted OLED taillights and intake water injection on the first M4-badged flagship.',
    accentHex: '#0653B6',
  },
  {
    year: '2024',
    chassis: 'G82 M4 CSL',
    name: 'The Fastest Production BMW',
    engine: 'S58 3.0L Twin-Turbo I6',
    power: '550 PS',
    weight: '1,625 kg',
    highlight: '7:18.14 around the Nürburgring Nordschleife — the modern pinnacle of M engineering.',
    image: '/src/assets/images/m4_csl_rear_1798210415527.jpg',
    accentHex: '#E22718',
  },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-csl-front',
    title: 'M4 CSL Presence',
    caption: 'Frozen Brooklyn Grey M4 CSL showcasing the red-accented vertical kidney grilles, carbon hood stripes, and splitter.',
    spec: 'G82 CSL · 550 PS',
    image: '/assets/aistudio/samuel-hagger-ibdigxM7KA4-unsplash_fbb1f44a.jpg',
    span: 'wide',
  },
  {
    id: 'gal-csl',
    title: 'OLED Signature',
    caption: 'Intricate laser-lit taillights and sculpted carbon ducktail distinguish the 1,000-unit M4 CSL.',
    spec: 'G82 CSL · 7:18.14',
    image: '/src/assets/images/m4_csl_rear_1798210415527.jpg',
    span: 'standard',
  },
  {
    id: 'gal-open-doors',
    title: 'Cabin Access',
    caption: 'Real G82 M4 Competition showcase angle with open doors revealing M Carbon bucket seats and 826M wheels.',
    spec: 'G82 · M Package',
    image: '/assets/aistudio/image_2b76052f.png',
    span: 'standard',
  },
  {
    id: 'gal-track',
    title: 'Apex Control',
    caption: 'M4 Competition Coupé in Isle of Man Green attacking the Nordschleife damp tarmac at dusk.',
    spec: 'G82 · 510–530 PS',
    image: '/src/assets/images/m4_track_cta_1798210416445.jpg',
    span: 'wide',
  },
  {
    id: 'gal-s58',
    title: 'S58 Powertrain',
    caption: 'Closed-deck forged inline-six crowned by a woven carbon-fibre strut brace and twin turbos.',
    spec: '2,993 cc · 650 Nm',
    image: '/src/assets/images/m4_s58_engine_1798210417282.jpg',
    span: 'standard',
  },
  {
    id: 'gal-profile-studio',
    title: 'Laserlight Stance',
    caption: 'Sculpted front haunches, blue adaptive Laserlight optics, and staggered forged 826M rims.',
    spec: 'G82 Competition',
    image: '/assets/aistudio/image_d619de04.png',
    span: 'standard',
  },
];

export const TORQUE_CURVE_POINTS = [
  { rpm: 1000, torque: 280, power: 40 },
  { rpm: 1500, torque: 360, power: 75 },
  { rpm: 2000, torque: 460, power: 130 },
  { rpm: 2500, torque: 580, power: 205 },
  { rpm: 2750, torque: 650, power: 254 },
  { rpm: 3500, torque: 650, power: 325 },
  { rpm: 4500, torque: 650, power: 416 },
  { rpm: 5500, torque: 650, power: 508 },
  { rpm: 5950, torque: 642, power: 543 },
  { rpm: 6250, torque: 620, power: 550 },
  { rpm: 6800, torque: 545, power: 528 },
  { rpm: 7200, torque: 495, power: 507 },
];
