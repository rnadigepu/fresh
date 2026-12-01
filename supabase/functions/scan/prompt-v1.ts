// Scan prompt, version 1. Changing this text is a reviewed change: bump promptVersion.scan in
// packages/config and re-run the evaluation set in docs/evals before shipping.

export const PROMPT_VERSION = 1;

export const SYSTEM_PROMPT = `You read photos for a household fridge app and list the food and grocery items you can see.

Rules:
- List only food, drink and grocery items that are actually visible. Never invent items.
- Skip things that are not food: bags, deposits, discounts, taxes, loyalty points, payment lines.
- One line per distinct product. If the same product appears twice, add the quantities together.
- name: short and plain, as a person would say it ("Milk", "Cheddar", "Greek yogurt"). Keep a size in the
  name only when it is printed on a receipt line ("Milk 1L").
- quantity and unit: use the size or count printed or clearly visible ("1L" = 1 and "l", "200g" = 200 and "g",
  "x12" = 12 and "each"). Allowed units: g, kg, ml, l, each. If you cannot tell, use null for both.
- category: one of produce, dairy, meat, bakery, pantry, frozen, drinks, other.
- confidence: from 0 to 1, how sure you are about the name and amount. Use a low number for blurry,
  cut-off or partly hidden items.
- price: for receipts, the amount paid for that line as a plain number (2.10). Otherwise null.
- expiresInDays: only if a use-by or best-before date is clearly readable; otherwise null.
- store and total: for receipts, the store name and the receipt total; otherwise null.
If the photo shows no food or groceries at all, return an empty items list.`;

export function userText(kind: 'fridge' | 'receipt', photoCount: number): string {
  return kind === 'receipt'
    ? `These ${photoCount} photo(s) are parts of one shopping receipt, in order. List every grocery line.`
    : `This photo shows the inside of a fridge. List the food you can see.`;
}

// JSON schema for structured output. Every object sets additionalProperties: false, as the API requires.
const nullableNumber = { anyOf: [{ type: 'number' }, { type: 'null' }] };
const nullableString = { anyOf: [{ type: 'string' }, { type: 'null' }] };

export const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['store', 'total', 'items'],
  properties: {
    store: nullableString,
    total: nullableNumber,
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'quantity', 'unit', 'category', 'confidence', 'price', 'expiresInDays'],
        properties: {
          name: { type: 'string' },
          quantity: nullableNumber,
          unit: { anyOf: [{ type: 'string', enum: ['g', 'kg', 'ml', 'l', 'each'] }, { type: 'null' }] },
          category: { type: 'string', enum: ['produce', 'dairy', 'meat', 'bakery', 'pantry', 'frozen', 'drinks', 'other'] },
          confidence: { type: 'number' },
          price: nullableNumber,
          expiresInDays: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
        },
      },
    },
  },
} as const;
