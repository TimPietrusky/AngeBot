import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

async function main() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    console.error('No API key found');
    return;
  }

  // console.log('Using API Key:', apiKey);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    const response = await fetch(url);
    
    if (!response.ok) {
        console.error(`Error: ${response.status} ${response.statusText}`);
        const text = await response.text();
        console.error(text);
        return;
    }

    const data = await response.json();
    
    if (data.models) {
      console.log('Available Models:');
      data.models.forEach((m: any) => {
        console.log(`- ${m.name} (${m.displayName})`);
        // check description if available to find clues about "Nano" or "Banana"
        if (m.description) {
            // console.log(`  Description: ${m.description}`);
        }
      });
    } else {
      console.log('No models found or error:', data);
    }
    
  } catch (error) {
    console.error('Error listing models:', error);
  }
}

main();
