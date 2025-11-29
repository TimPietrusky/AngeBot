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
    const modelName = 'gemini-3-pro-preview'; 
    
    console.log(`🤖 Generating text with model: ${modelName}...`);
    
    const { text } = await generateText({
      model: google(modelName),
      prompt: 'Say "Hello, Gemini 3 is working!" if you can read this.',
    });

    console.log('✅ Success! Response:');
    console.log(text);
  } catch (error) {
    console.error('❌ Generation failed:', error);
  }
}

main();
