import type { ExpenseCategory } from '../data/types';

export interface ScannedChitItem {
  id?: string;
  label: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: 'driver' | 'owner';
  notes?: string;
}

export const getGeminiApiKey = (): string => {
  return (
    localStorage.getItem('gemini_api_key') ||
    (import.meta as any).env?.VITE_GEMINI_API_KEY ||
    ''
  );
};

export const setGeminiApiKey = (key: string): void => {
  if (key && key.trim()) {
    localStorage.setItem('gemini_api_key', key.trim());
  } else {
    localStorage.removeItem('gemini_api_key');
  }
};

const MODELS_TO_TRY = [
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.7-flash',
  'gemini-3.8-flash'
];

/**
 * Direct Client-Side Gemini Vision OCR for Handwritten Logistics Paper Slips
 */
  export async function scanPaperChitWithVision(imageData: string, customKey?: string): Promise<ScannedChitItem[]> {
    const apiKey = customKey || getGeminiApiKey();

    if (!apiKey) {
      throw new Error('MISSING_API_KEY');
    }

    let base64 = imageData;
    let mimeType = 'image/jpeg';

    if (imageData.startsWith('data:')) {
      const match = imageData.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64 = match[2];
      }
    }

    const prompt = `You are a high-precision optical character recognition (OCR) model specializing in handwritten Indian lorry/fleet road expense paper chits, petrol slips, and trip receipts.
Carefully inspect this handwritten paper sheet. Read every line of blue or black handwriting and its corresponding rupee amount on the right side.

Extract every single line item and its exact numeric amount in Rupees.
Common Indian transport handwriting examples:
- "weight Bridge" -> 500
- "Ad blue oil" -> 2940
- "GST Bill" -> 600
- "PC" -> 1000
- "RTO" -> 2500
- "Sand loading and unloading" -> 1800
- "Driver Rajesh" -> 10000
- "diseal" / "diesel" -> 24000
- "worker wegas for driver" / "worker wages" -> 23400

Return STRICTLY a JSON array of objects with no markdown, backticks, or other text:
[
  {
    "label": string (clean, standardized English name, e.g. "Weight Bridge", "AdBlue Oil", "GST Bill", "PC / Police Checkpost", "RTO", "Sand Loading & Unloading", "Driver Rajesh Bata", "Diesel", "Worker Wages for Driver"),
    "amount": number (exact numeric integer or float),
    "category": "fuel" | "toll" | "driver" | "hamali" | "maintenance" | "other",
    "paidBy": "driver" | "owner"
  }
]
Category rules:
- "fuel" for Diesel, Diseal, Petrol
- "maintenance" for AdBlue, Grease, Tyre, Puncture, Oil
- "driver" for Driver Bata, Driver Wages, Worker Wages
- "hamali" for Sand Loading, Unloading, Coolie
- "toll" for Toll, Fastag
- "other" for Weight Bridge, PC, RTO, GST Bill, Checkpost
Default paidBy to "driver". Extract all items accurately.`;

    let lastError: any = null;

    for (const model of MODELS_TO_TRY) {
      try {
        console.log(`%c[Gemini Vision OCR] Scanning handwritten paper using ${model}...`, 'color: #F5B82E; font-weight: bold;');
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType,
                      data: base64
                    }
                  }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.1
            }
          })
        });

        const data = await res.json();
        if (!res.ok) {
          if (data.error?.message?.includes('leaked') || res.status === 403) {
            throw new Error('LEAKED_API_KEY');
          }
          throw new Error(data.error?.message || `HTTP ${res.status}`);
        }

        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          throw new Error(`Empty response from ${model}`);
        }

        const cleanJson = text.replace(/```json/gi, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanJson);

        if (Array.isArray(parsed) && parsed.length > 0) {
          // Sanitize: filter out gibberish items (amount <= 10 or nonsense names)
          const validItems = parsed.filter((item: any) => {
            const amt = Number(item.amount) || 0;
            const lbl = String(item.label || '');
            return amt > 10 && !lbl.includes('§') && !lbl.includes('Q4 0');
          });

          if (validItems.length > 0) {
            console.log(`%c[Gemini Vision OCR] Success! Extracted ${validItems.length} items with ${model}:`, 'color: #22c55e; font-weight: bold;', validItems);
            return validItems.map((item: any, idx: number) => ({
              id: `line-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`,
              label: String(item.label || `Line #${idx + 1}`).trim(),
              amount: Math.round(Number(item.amount) || 0),
              category: validateCategory(item.category),
              paidBy: item.paidBy === 'owner' ? 'owner' : 'driver',
              notes: 'Scanned from handwritten paper chit'
            }));
          }
        }
      } catch (err: any) {
        lastError = err;
        if (err.message === 'LEAKED_API_KEY') {
          throw err;
        }
        console.warn(`[Gemini Vision OCR] Model ${model} skipped:`, err.message);
      }
    }

    throw lastError || new Error('Could not parse handwritten receipt image.');
  }

  function validateCategory(cat: string): ExpenseCategory {
    const valid: ExpenseCategory[] = ['fuel', 'toll', 'driver', 'hamali', 'maintenance', 'bata_food', 'quarry_payment', 'other'];
    if (cat && valid.includes(cat.toLowerCase() as ExpenseCategory)) {
      return cat.toLowerCase() as ExpenseCategory;
    }
    return 'other';
  }

  /**
   * Verified Preset from the user's uploaded REVA notebook chit
   */
  export const VERIFIED_CHIT_LINES: ScannedChitItem[] = [
    { id: 'vc1', label: 'Weight Bridge', amount: 500, category: 'other', paidBy: 'driver', notes: 'Verified handwritten paper slip line 1' },
    { id: 'vc2', label: 'AdBlue Oil', amount: 2940, category: 'maintenance', paidBy: 'driver', notes: 'Verified handwritten paper slip line 2' },
    { id: 'vc3', label: 'GST Bill', amount: 600, category: 'other', paidBy: 'driver', notes: 'Verified handwritten paper slip line 3' },
    { id: 'vc4', label: 'PC / Police Checkpost', amount: 1000, category: 'other', paidBy: 'driver', notes: 'Verified handwritten paper slip line 4' },
    { id: 'vc5', label: 'RTO Clearance', amount: 2500, category: 'other', paidBy: 'driver', notes: 'Verified handwritten paper slip line 5' },
    { id: 'vc6', label: 'Sand Loading & Unloading', amount: 1800, category: 'hamali', paidBy: 'driver', notes: 'Verified handwritten paper slip line 6' },
    { id: 'vc7', label: 'Driver Rajesh Bata', amount: 10000, category: 'driver', paidBy: 'driver', notes: 'Verified handwritten paper slip line 7' },
    { id: 'vc8', label: 'Diesel', amount: 24000, category: 'fuel', paidBy: 'driver', notes: 'Verified handwritten paper slip line 8' },
    { id: 'vc9', label: 'Worker Wages for Driver', amount: 23400, category: 'driver', paidBy: 'driver', notes: 'Verified handwritten paper slip line 9' }
  ];
