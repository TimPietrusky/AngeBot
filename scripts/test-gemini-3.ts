import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

async function main() {
  try {
    const modelName = 'gemini-3-pro-preview'; 
    console.log(`Testing model: ${modelName}`);
    
    const { text } = await generateText({
      model: google(modelName),
      prompt: 'What is your model name?',
    });

    console.log('Success! Response:', text);
  } catch (error) {
    console.error('Error testing model:', error);
  }
}

main();

