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
- Date: November 24, 2025
- Customer: "Trattoria Bella Vista"
- Items purchased (restaurant ingredient shopping including pizza ingredients):
  * Pizza Dough Balls 230g x20 - €18.90
  * Mutti Pizza Sauce 2.5kg - €8.45
  * Mozzarella Fior di Latte 1kg - €12.90
  * Milano Salami 1kg - €18.50
  * San Marzano Tomatoes 2.5kg - €7.85
  * Extra Virgin Olive Oil 5L - €32.90
  * Tipo 00 Flour 25kg - €21.50
  * Fresh Basil 200g - €4.20
  * Parmigiano Reggiano 1kg - €19.90
  * Prosciutto di Parma 1.5kg - €42.50
  * Fresh Eggs 90pcs - €18.90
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
      const outputPath = path.join(process.cwd(), `output-receipt-pizza.${ext}`);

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

