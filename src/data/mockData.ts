import type {
  Driver,
  Lorry,
  Trip,
  Order,
  AppNotification,
  LoadingParty,
  UnloadingParty,
  StoneSpec,
  DistrictRate
} from './types';

export const mockLorries: Lorry[] = [
  {
    id: 'l1790087231572',
    plate: 'AP 02BH 3666',
    driverId: 'd-1790087186459',
    status: 'active',
    location: 'Loading — Ramapuram yard',
    capacitySqft: 1805,
    addedOn: '2026-09-22'
  },
  {
    id: 'l1790143262600',
    plate: 'KA 09BH 3435',
    driverId: 'd1790143286328',
    status: 'idle',
    location: 'Depot — Ramapuram',
    capacitySqft: 5000,
    addedOn: '2026-09-23'
  },
  {
    id: 'l1791221657658',
    plate: 'KL 03BH 3333',
    driverId: 'd1791223400000',
    status: 'active',
    location: 'Loading — Ramapuram yard',
    capacitySqft: 5000,
    addedOn: '2026-10-05'
  }
];

export const mockDrivers: Driver[] = [
  {
    id: 'd-1790087186459',
    name: 'subhash',
    email: 'subhash@gmail.com',
    phone: '7732010001',
    lorryId: 'l1790087231572',
    status: 'active',
    joinedOn: '2026-09-22',
    tripsCompleted: 14
  },
  {
    id: 'd1790143286328',
    name: 'Ramesh',
    email: 'ramesh@gmail.com',
    phone: '7732010001',
    lorryId: 'l1790143262600',
    status: 'active',
    joinedOn: '2026-09-23',
    tripsCompleted: 8
  },
  {
    id: 'd1791223400000',
    name: 'Suresh',
    email: 'suresh@gmail.com',
    phone: '7732010003',
    lorryId: 'l1791221657658',
    status: 'active',
    joinedOn: '2026-10-05',
    tripsCompleted: 5
  }
];

export const mockLoadingParties: LoadingParty[] = [];
export const mockUnloadingParties: UnloadingParty[] = [];
export const mockTrips: Trip[] = [];
export const mockOrders: Order[] = [];
export const mockStoneSpecs: StoneSpec[] = [
  { id: 'sp_2x2_50', size: '2x2', thickness: '50mm', finish: 'rough', ratePerSqft: 22 },
  { id: 'sp_2x2_50_p', size: '2x2', thickness: '50mm', finish: 'polish', ratePerSqft: 22 },
  { id: 'sp_2x2_40', size: '2x2', thickness: '40mm', finish: 'polish', ratePerSqft: 19 },
  { id: 'sp_2x2_40_r', size: '2x2', thickness: '40mm', finish: 'rough', ratePerSqft: 19 },
  { id: 'sp_2x2_30', size: '2x2', thickness: '30mm', finish: 'rough', ratePerSqft: 17 },
  { id: 'sp_2x2_30_p', size: '2x2', thickness: '30mm', finish: 'polish', ratePerSqft: 17 },
  { id: 'sp_2x25_50', size: '2x2.5', thickness: '50mm', finish: 'rough', ratePerSqft: 20 },
  { id: 'sp_2x25_50_p', size: '2x2.5', thickness: '50mm', finish: 'polish', ratePerSqft: 20 },
  { id: 'sp_3x2_50', size: '3x2', thickness: '50mm', finish: 'rough', ratePerSqft: 23 },
  { id: 'sp_3x2_50_p', size: '3x2', thickness: '50mm', finish: 'polish', ratePerSqft: 23 },
  { id: 'sp_3x2_40', size: '3x2', thickness: '40mm', finish: 'polish', ratePerSqft: 21 },
  { id: 'sp_3x2_40_r', size: '3x2', thickness: '40mm', finish: 'rough', ratePerSqft: 21 },
  { id: 'sp_2x1_50', size: '2x1', thickness: '50mm', finish: 'rough', ratePerSqft: 19 },
  { id: 'sp_2x1_50_p', size: '2x1', thickness: '50mm', finish: 'polish', ratePerSqft: 19 },
  { id: 'sp_1x1_50', size: '1x1', thickness: '50mm', finish: 'rough', ratePerSqft: 19 },
  { id: 'sp_1x1_50_p', size: '1x1', thickness: '50mm', finish: 'polish', ratePerSqft: 19 },
  { id: 'sp_4x4_50', size: '4x4', thickness: '50mm', finish: 'rough', ratePerSqft: 4 },
  { id: 'sp_4x2_50', size: '4x2', thickness: '50mm', finish: 'rough', ratePerSqft: 24 },
  { id: 'sp_4x2_50_p', size: '4x2', thickness: '50mm', finish: 'polish', ratePerSqft: 24 },
  { id: 'sp_articles_50', size: 'Articles', thickness: '50mm', finish: 'polish', ratePerSqft: 65 },
  { id: 'sp_3x3_30', size: '3x3', thickness: '30mm', finish: 'rough', ratePerSqft: 18 },
  { id: 'sp_3x3_40', size: '3x3', thickness: '40mm', finish: 'polish', ratePerSqft: 20 },
  { id: 'sp_3x3_50', size: '3x3', thickness: '50mm', finish: 'rough', ratePerSqft: 22 }
];

// Base Thrissur rates and district differentials from handwritten spec sheet
const defaultBaseItems = [
  { size: '2x2', thickness: '50mm', tsrRate: 52 },
  { size: '2x2', thickness: '40mm', tsrRate: 46 },
  { size: '2x2', thickness: '30mm', tsrRate: 40 },
  { size: '2x2.5', thickness: '50mm', tsrRate: 48 },
  { size: '3x2', thickness: '50mm', tsrRate: 54 },
  { size: '3x2', thickness: '40mm', tsrRate: 50 },
  { size: '2x1', thickness: '50mm', tsrRate: 46 },
  { size: '1x1', thickness: '50mm', tsrRate: 46 },
  { size: '4x4', thickness: '50mm', tsrRate: 8 },
  { size: '4x2', thickness: '50mm', tsrRate: 56 },
  { size: 'Articles', thickness: '50mm', tsrRate: 140 },
  { size: '3x3', thickness: '30mm', tsrRate: 43 },
  { size: '3x3', thickness: '40mm', tsrRate: 48 },
  { size: '3x3', thickness: '50mm', tsrRate: 52 }
];

const targetDistricts = [
  { district: 'Thrissur', diff: 0 },
  { district: 'Palakkad', diff: -2 },
  { district: 'Malappuram', diff: -2 },
  { district: 'Calicut', diff: -2 },
  { district: 'Kozhikode', diff: -2 },
  { district: 'Kannur', diff: -1 },
  { district: 'Kasaragod', diff: -1 },
  { district: 'Wayanad', diff: -1 },
  { district: 'Ernakulam', diff: 0 }
];

export const mockDistrictRates: DistrictRate[] = targetDistricts.flatMap((d) =>
  defaultBaseItems.flatMap((item) => {
    const rate = Math.max(1, item.tsrRate + d.diff);
    const finishes: Finish[] = ['rough', 'polish'];
    return finishes.map((f) => ({
      id: `dr_${d.district.slice(0, 3).toLowerCase()}_${item.size.replace(/[^a-zA-Z0-9]/g, '')}_${item.thickness}_${f}`,
      district: d.district,
      size: item.size,
      thickness: item.thickness,
      finish: f,
      ratePerSqft: rate
    }));
  })
);
export const mockNotifications: AppNotification[] = [];
