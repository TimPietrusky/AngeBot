import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { PromoPlan } from '@/lib/types';

const captionSchema = z.object({
  id: z.string(),
  language: z.string(),
  channel: z.literal('instagram'),
  text: z.string(),
});

const responseSchema = z.object({
  captions: z.array(captionSchema),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { promoPlan, language = 'en' } = body as { promoPlan: PromoPlan; language?: string };

    if (!promoPlan || !promoPlan.items || promoPlan.items.length === 0) {
      return new Response('No promo plan provided', { status: 400 });
    }

    const result = await generateObject({
      model: google('gemini-3-pro-preview'),
      schema: responseSchema,
      prompt: `You are helping a small local restaurant write social media posts for a limited-time promo campaign.

You will receive a promoPlan object with fields like:
- title
- discountPercent
- durationDays
- items (with dishName, oldPrice, newPrice)
- impact (estimatedExtraDishes, estimatedFoodSavedKg, estimatedProfitImpactEur)

PROMO PLAN:
${JSON.stringify(promoPlan, null, 2)}

Your task:
- Generate 2 or 3 short, friendly caption suggestions for Instagram.
- The tone should be casual, warm and clear.
- Mention the promo title, discount, dishes and how long the promo runs.
- If impact is provided, include a subtle reference like "help us save ${promoPlan.impact?.estimatedFoodSavedKg || 'some'} kg of food" or "that's up to ${promoPlan.impact?.estimatedExtraDishes || 'many'} extra pizzas instead of waste".
- Include one emoji at most per sentence, and no more than 3 total.
- Do not use hashtags, and do not mention specific dates (just "today", "this weekend", "the next ${promoPlan.durationDays} days", etc.).

Language:
- Write captions fully in ${language === 'de' ? 'German' : 'English'}.

Respond with only valid JSON in this shape:
{
  "captions": [
    {
      "id": "1",
      "language": "${language}",
      "channel": "instagram",
      "text": "..."
    }
  ]
}`,
    });

    return Response.json(result.object);

  } catch (error) {
    console.error('Error generating social captions:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

