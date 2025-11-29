import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  // Check for image path argument
  const imagePath = process.argv[2];
  if (!imagePath) {
    console.error("Usage: npx tsx scripts/test-receipt-vision.ts <image-path>");
    console.error("Example: npx tsx scripts/test-receipt-vision.ts receipt.jpg");
    process.exit(1);
  }

  const absolutePath = path.resolve(imagePath);
  if (!fs.existsSync(absolutePath)) {
    console.error(`File not found: ${absolutePath}`);
    process.exit(1);
  }

  try {
    // Read image and convert to base64
    const imageBuffer = fs.readFileSync(absolutePath);
    const base64Image = imageBuffer.toString("base64");

    // Determine MIME type from extension
    const ext = path.extname(absolutePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
      ".gif": "image/gif",
    };
    const mimeType = mimeTypes[ext] || "image/jpeg";

    const modelName = "gemini-3-pro-preview";
    console.log(`Analyzing image with: ${modelName}`);
    console.log(`Image: ${absolutePath}`);

    const { text } = await generateText({
      model: google(modelName),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              image: `data:${mimeType};base64,${base64Image}`,
            },
            {
              type: "text",
              text: `Analyze this receipt image and extract the data as JSON. Include:
- store_name: Name of the store/merchant
- date: Date of purchase (ISO format if possible)
- items: Array of items with name, quantity, unit_price, total_price
- subtotal: Subtotal before tax
- tax: Tax amount
- total: Total amount
- payment_method: Payment method if visible
- currency: Currency code (e.g., EUR, USD)

Return ONLY valid JSON, no markdown code blocks or explanation.`,
            },
          ],
        },
      ],
    });

    console.log("\nExtracted receipt data:");
    
    // Try to parse and pretty-print the JSON
    try {
      const parsed = JSON.parse(text);
      console.log(JSON.stringify(parsed, null, 2));
    } catch {
      // If not valid JSON, print raw response
      console.log(text);
    }
  } catch (error) {
    console.error("Error analyzing image:", error);
    process.exit(1);
  }
}

main();
