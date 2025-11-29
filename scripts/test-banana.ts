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
    console.log(`Testing image model: ${modelName}`);

    const result = await generateText({
      model: google(modelName),
      providerOptions: {
        google: {
          responseModalities: ["IMAGE"],
        },
      },
      prompt: "A futuristic banana floating in space, digital art style",
    });

    console.log("Success!");

    if (result.files && result.files.length > 0) {
      console.log("Number of images:", result.files.length);

      const file = result.files[0];
      const base64Data = await file.base64;
      const buffer = Buffer.from(base64Data, "base64");

      const ext = file.mediaType?.split("/")[1] || "jpg";
      const outputPath = path.join(process.cwd(), `output-banana.${ext}`);

      fs.writeFileSync(outputPath, buffer);
      console.log(`Image saved to: ${outputPath}`);
    }
  } catch (error) {
    console.error("Error testing model:", error);
  }
}

main();
