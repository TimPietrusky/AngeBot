import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  try {
    const modelName = "gemini-3-pro-image-preview";
    console.log(`Generating receipt image with: ${modelName}`);

    const result = await generateText({
      model: google(modelName),
      providerOptions: {
        google: {
          responseModalities: ["IMAGE"],
        },
      },
      prompt: `Generate a realistic photograph of a paper receipt from a restaurant supply wholesaler. The receipt should look like it was printed on thermal paper with slightly faded ink.

Details:
- Supplier: "METRO Cash & Carry"
- Date: November 29, 2024
- Customer: "Trattoria Bella Vista"
- Items purchased (typical restaurant ingredient shopping):
  * 5kg Tomatoes San Marzano - €12.50
  * 2kg Fresh Mozzarella - €18.90
  * 3L Extra Virgin Olive Oil - €24.00
  * 10kg Tipo 00 Flour - €8.50
  * 2kg Fresh Basil - €6.80
  * 5kg Parmesan Reggiano - €89.00
  * 3kg Prosciutto di Parma - €67.50
  * 2 boxes Fresh Eggs (30 each) - €14.00
- Subtotal, 7% VAT, and Total
- Payment: EC Card
- Include barcode at bottom

Make it look authentic - slightly crumpled, realistic thermal paper texture, typical receipt formatting.`,
    });

    console.log("Success!");

    if (result.files && result.files.length > 0) {
      console.log("Number of images:", result.files.length);

      const file = result.files[0];
      const base64Data = await file.base64;
      const buffer = Buffer.from(base64Data, "base64");

      const ext = file.mediaType?.split("/")[1] || "png";
      const outputPath = path.join(process.cwd(), `output-receipt.${ext}`);

      fs.writeFileSync(outputPath, buffer);
      console.log(`Receipt image saved to: ${outputPath}`);
    } else {
      console.log("No image generated");
      console.log("Response:", result.text);
    }
  } catch (error) {
    console.error("Error generating receipt:", error);
  }
}

main();

