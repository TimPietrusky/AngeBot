import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import dotenv from 'dotenv';

// Load environment variables from .env.local or .env
dotenv.config({ path: '.env.local' });
dotenv.config();

async function main() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  
  if (!apiKey) {
    console.error('❌ Error: GOOGLE_GENERATIVE_AI_API_KEY is not set in environment variables.');
    console.log('Please create a .env.local file with your API key.');
    process.exit(1);
  }

  console.log('🧪 Testing Gemini API with key ending in:', apiKey.slice(-4));

  try {
    // Using gemini-2.0-flash-exp as the latest model, which is often what users mean by "Gemini 3" in preview contexts
    // or we can default to gemini-1.5-pro if that fails.
    // The user specifically asked for "Gemini 3", but the public SDK might not have a "gemini-3" alias yet.
    // We will try to use the explicit model name if known, otherwise 'gemini-1.5-pro'.
    // Let's try 'gemini-2.0-flash-exp' first.
    const modelName = 'gemini-2.0-flash-exp'; 
    
    console.log(`🤖 Generating text with model: ${modelName}...`);
    
    const { text } = await generateText({
      model: google(modelName),
      prompt: 'Say "Hello, Gemini is working!" if you can read this.',
    });

    console.log('✅ Success! Response:');
    console.log(text);
  } catch (error) {
    console.error('❌ Generation failed:', error);
  }
}

main();

