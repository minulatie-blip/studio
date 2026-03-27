'use server';
/**
 * @fileOverview This file implements a Genkit flow for generating a realistic demo user profile.
 *
 * - generateDemoUserForMatching - A function that generates a demo user profile including a name, gender, and AI-generated avatar.
 * - GenerateDemoUserForMatchingInput - The input type for the generateDemoUserForMatching function.
 * - GenerateDemoUserForMatchingOutput - The return type for the generateDemoUserForMatching function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateDemoUserForMatchingInputSchema = z.object({});
export type GenerateDemoUserForMatchingInput = z.infer<typeof GenerateDemoUserForMatchingInputSchema>;

const GenerateDemoUserForMatchingOutputSchema = z.object({
  username: z.string().describe('The generated username for the demo user.'),
  gender: z.enum(['Male', 'Female']).describe('The generated gender for the demo user.'),
  avatarUrl: z.string().url().describe('A data URI for the AI-generated profile avatar.'),
});
export type GenerateDemoUserForMatchingOutput = z.infer<typeof GenerateDemoUserForMatchingOutputSchema>;

// Prompt to generate the username and gender
const generateUserPersonaPrompt = ai.definePrompt({
  name: 'generateUserPersonaPrompt',
  input: { schema: GenerateDemoUserForMatchingInputSchema },
  output: { schema: z.object({ username: z.string(), gender: z.enum(['Male', 'Female']) }) },
  prompt: `Generate a realistic and friendly username and assign a gender (either 'Male' or 'Female') for a new demo user. The gender should be chosen randomly to ensure a balanced distribution over time.
  
  Example output:
  {
    "username": "ChattyPatty",
    "gender": "Female"
  }
  
  Ensure the username is unique and appealing.`,
});

const generateDemoUserForMatchingFlow = ai.defineFlow(
  {
    name: 'generateDemoUserForMatchingFlow',
    inputSchema: GenerateDemoUserForMatchingInputSchema,
    outputSchema: GenerateDemoUserForMatchingOutputSchema,
  },
  async () => {
    // 1. Generate username and gender
    const { output: persona } = await generateUserPersonaPrompt({});

    if (!persona || !persona.username || !persona.gender) {
      throw new Error('Failed to generate user persona.');
    }

    const { username, gender } = persona;
    let avatarPromptText: string;

    // 2. Determine avatar generation prompt based on gender
    if (gender === 'Female') {
      avatarPromptText = 'a realistic and friendly female user profile picture, close-up, natural lighting, diverse ethnicity, simple background, modern art style, vibrant colors, photorealistic';
    } else { // Male
      avatarPromptText = 'a realistic and friendly male user profile picture, close-up, natural lighting, diverse ethnicity, simple background, modern art style, vibrant colors, photorealistic';
    }

    // 3. Generate avatar using an image generation model
    const { media } = await ai.generate({
      model: 'googleai/imagen-4.0-fast-generate-001',
      prompt: avatarPromptText,
      config: {
        safetySettings: [
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
        ],
      },
    });

    if (!media || !media.url) {
      throw new Error('Failed to generate avatar image.');
    }

    // 4. Return the combined profile
    return {
      username,
      gender,
      avatarUrl: media.url,
    };
  }
);

export async function generateDemoUserForMatching(
  input: GenerateDemoUserForMatchingInput
): Promise<GenerateDemoUserForMatchingOutput> {
  return generateDemoUserForMatchingFlow(input);
}
