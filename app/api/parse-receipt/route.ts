import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { pool } from '@/lib/db';
import { randomUUID } from 'crypto';

// Define schema matching the prompt requirements
const inventoryItemSchema = z.object({
  id: z.string().describe('normalized ingredient identifier in snake_case'),
  name: z.string().describe('short human-readable name'),
  quantity: z.number().describe('total quantity delivered'),
  unit: z.enum(['g', 'kg', 'ml', 'l', 'pcs']).describe('unit of measurement'),
  unitPrice: z.number().optional().describe('price per unit in euros'),
  expiryDate: z.string().optional().describe('ISO 8601 date string YYYY-MM-DD'),
});

const receiptSchema = z.object({
  items: z.array(inventoryItemSchema),
});

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return new Response('No file uploaded', { status: 400 });
    }

    // Convert file to base64
    const arrayBuffer = await file.arrayBuffer();
    const base64Image = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = file.type || 'image/jpeg';

    const result = await generateObject({
      model: google('gemini-3-pro-preview'),
      schema: receiptSchema,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              image: `data:${mimeType};base64,${base64Image}`,
            },
            {
              type: 'text',
              text: `You are helping a small restaurant digitize their inventory from a delivery receipt.
You will receive an **image of a receipt** that lists food items delivered to the restaurant.

Extract a list of items with these fields:

- id – a normalized ingredient identifier in snake_case. Map branded/specific items to CANONICAL ingredient names:
  - Any pizza dough, dough balls → "pizza_dough"
  - Any tomato sauce, passata, pizza sauce (Mutti, etc.) → "tomato_sauce"
  - Any mozzarella (fior di latte, buffalo, etc.) → "mozzarella"
  - Any salami (Milano, Napoli, etc.) → "salami"
  - Any parmesan, parmigiano → "parmesan"
  - Any prosciutto → "prosciutto"
  - Any olive oil → "olive_oil"
  - Any flour (Tipo 00, etc.) → "flour"
  - Any basil → "basil"
  - Any eggs → "eggs"
  - Use simple snake_case for other items.
- name – a short human-readable name, e.g. "Mozzarella", "Tomato Sauce".
- quantity – numeric total amount delivered. Convert to a sensible base unit:
  - Prefer "g" instead of "kg" (convert 5 kg → 5000 g).
  - Prefer "ml" instead of "l" (convert 5 l → 5000 ml).
  - For items sold in packs (e.g. "20 dough balls"), calculate total: 20 balls x 230g = 4600g.
- unit – one of "g", "kg", "ml", "l", "pcs".
- unitPrice – optional, numeric price per unit in euros if clearly available.
- expiryDate – optional, ISO 8601 date string YYYY-MM-DD if a best-before or expiry date is visible near the item.

Ignore non-food items and fees (delivery charges, VAT, etc.).`
            },
          ],
        },
      ],
    });

    const inventoryData = result.object;
    const id = randomUUID();
    const createdAt = new Date().toISOString();

    // Add default expiry dates based on ingredient type if not provided
    const defaultShelfLife: Record<string, number> = {
      // Fresh items - short shelf life (3-5 days)
      mozzarella: 5,
      basil: 3,
      // Cured meats - medium shelf life (7-10 days)  
      salami: 7,
      prosciutto: 7,
      // Sauces and oils - longer shelf life
      tomato_sauce: 14,
      olive_oil: 90,
      // Dry goods - very long shelf life
      flour: 180,
      pizza_dough: 3, // fresh dough expires fast
      // Dairy
      parmesan: 30,
      eggs: 21,
    };

    const today = new Date();
    const itemsWithExpiry = inventoryData.items.map(item => {
      if (item.expiryDate) return item; // already has expiry
      
      const shelfDays = defaultShelfLife[item.id];
      if (shelfDays) {
        const expiry = new Date(today);
        expiry.setDate(expiry.getDate() + shelfDays);
        return {
          ...item,
          expiryDate: expiry.toISOString().split('T')[0], // YYYY-MM-DD
        };
      }
      return item;
    });

    const query = `
      INSERT INTO inventory_snapshots (id, items, created_at)
      VALUES ($1, $2, $3)
      RETURNING *
    `;

    const values = [
      id,
      JSON.stringify(itemsWithExpiry),
      createdAt
    ];

    await pool.query(query, values);

    return Response.json({
      snapshot: {
        id,
        createdAt,
        items: itemsWithExpiry
      }
    });

  } catch (error) {
    console.error('Error parsing receipt:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

