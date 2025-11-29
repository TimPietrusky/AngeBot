import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { pool } from '@/lib/db';
import { randomUUID } from 'crypto';

const dishIngredientSchema = z.object({
  id: z.string().describe('normalized ingredient identifier in snake_case'),
  amountPerDish: z.number().describe('approximate numeric amount per single dish'),
  unit: z.enum(['g', 'ml', 'pcs', 'tbsp', 'tsp']).describe('unit of measurement')
});

const dishSchema = z.object({
  name: z.string(),
  basePrice: z.number(),
  currency: z.literal('EUR'),
  ingredients: z.array(dishIngredientSchema),
});

export async function POST(req: Request) {
  try {
    const { name, description } = await req.json();

    if (!name || !description) {
      return new Response('Name and description are required', { status: 400 });
    }

    const result = await generateObject({
      model: google('gemini-3-pro-preview'),
      schema: dishSchema,
      prompt: `
You are helping a small restaurant digitize their menu.
The user gives you the name of a dish and a free-text description.
Your job is to extract:
- name – short dish name
- basePrice – numeric price in euros (no currency symbol, dot as decimal separator)
- currency – always "EUR"
- ingredients – an array of ingredient objects, each with:
  - id – a normalized ingredient identifier in snake_case, e.g. "tomato_sauce", "mozzarella", "salami"
  - amountPerDish – approximate numeric amount per single dish
  - unit – one of "g", "ml", "pcs", "tbsp", "tsp" (prefer "g" and "ml" where possible)

If the description does not specify exact amounts, infer **reasonable typical values** for a single dish based on your cooking knowledge.

Examples:
- A standard 30 cm pizza usually uses about 70–100 g tomato sauce and 70–120 g grated cheese.
- A topping like salami on one pizza is typically 40–80 g.

Only include real, essential ingredients. Do not include vague concepts like "love" or "passion".

Input Name: ${name}
Input Description: ${description}
`,
    });

    const dishData = result.object;
    const id = randomUUID();
    const createdAt = new Date().toISOString();

    const query = `
      INSERT INTO dishes (id, name, base_price, currency, ingredients, created_at)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    
    // pg automatically stringifies objects for JSONB columns
    const values = [
      id,
      dishData.name,
      dishData.basePrice,
      dishData.currency,
      JSON.stringify(dishData.ingredients),
      createdAt
    ];

    await pool.query(query, values);

    return Response.json({
      dish: {
        id,
        ...dishData,
        createdAt
      }
    });

  } catch (error) {
    console.error('Error parsing recipe:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
