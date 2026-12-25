export const formatINR = (n: number): string => {
  return '₹' + Math.round(n).toLocaleString('en-IN');
};

export const sizeToSqft: Record<string, number> = {
  '2x2': 4,
  '2x2.5': 5,
  '2x2 1/2': 5,
  '3x2': 6,
  '2x3': 6,
  '3x3': 9,
  '2x1': 2,
  '1x2': 2,
  '1x1': 1,
  '4x2': 8,
  '2x4': 8,
  '4x4': 1, // Cobbles / Cabuls (per unit calculation)
  'cabuls 4x4': 1,
  'articles': 1,
  '1.5x1.5': 2.25
};

export const getSqftFromSize = (sizeStr: string): number => {
  if (!sizeStr) return 4;
  const clean = sizeStr.trim().toLowerCase();
  if (sizeToSqft[clean] !== undefined) return sizeToSqft[clean];
  if (clean.includes('article') || clean.includes('cabuls')) return 1;
  const normalized = clean.replace('1/2', '.5');
  const parts = normalized.split('x');
  if (parts.length === 2) {
    const w = parseFloat(parts[0]);
    const h = parseFloat(parts[1]);
    if (!isNaN(w) && !isNaN(h) && w > 0 && h > 0) {
      return Number((w * h).toFixed(2));
    }
  }
  return 4;
};

export const districts = [
  'Thrissur',
  'Palakkad',
  'Malappuram',
  'Calicut',
  'Kozhikode',
  'Kannur',
  'Kasaragod',
  'Wayanad',
  'Ernakulam'
];
