
'use server';
/**
 * @fileOverview This file implements a Genkit flow for generating a realistic demo user profile.
 * Handles rate limits by falling back to high-quality placeholders.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateDemoUserForMatchingInputSchema = z.object({});
export type GenerateDemoUserForMatchingInput = z.infer<typeof GenerateDemoUserForMatchingInputSchema>;

const GenerateDemoUserForMatchingOutputSchema = z.object({
  username: z.string().describe('The generated username for the demo user.'),
  gender: z.enum(['Male', 'Female']).describe('The generated gender for the demo user.'),
  avatarUrl: z.string().url().describe('A data URI or URL for the profile avatar.'),
});
export type GenerateDemoUserForMatchingOutput = z.infer<typeof GenerateDemoUserForMatchingOutputSchema>;

const generateUserPersonaPrompt = ai.definePrompt({
  name: 'generateUserPersonaPrompt',
  input: { schema: GenerateDemoUserForMatchingInputSchema },
  output: { schema: z.object({ username: z.string(), gender: z.enum(['Male', 'Female']) }) },
  prompt: `Generate a realistic and friendly username and assign a gender (either 'Male' or 'Female') for a new demo user. The gender should be chosen randomly.
  
  Example output:
  {
    "username": "VibeQueen",
    "gender": "Female"
  }`,
});

const generateDemoUserForMatchingFlow = ai.defineFlow(
  {
    name: 'generateDemoUserForMatchingFlow',
    inputSchema: GenerateDemoUserForMatchingInputSchema,
    outputSchema: GenerateDemoUserForMatchingOutputSchema,
  },
  async () => {
    const { output: persona } = await generateUserPersonaPrompt({});

    if (!persona || !persona.username || !persona.gender) {
      throw new Error('Failed to generate user persona.');
    }

    const { username, gender } = persona;
    let avatarUrl: string;

    try {
      const avatarPromptText = `a realistic and friendly ${gender.toLowerCase()} user profile picture, close-up, natural lighting, diverse, high quality`;

      const { media } = await ai.generate({
        model: 'googleai/imagen-4.0-fast-generate-001',
        prompt: avatarPromptText,
        config: {
          safetySettings: [
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
          ],
        },
      });

      if (!media || !media.url) throw new Error('Generation failed');
      avatarUrl = media.url;
    } catch (error) {
      // Fallback to picsum if quota is hit
      const seed = Math.random().toString(36).substring(7);
      avatarUrl = `https://picsum.photos/seed/${seed}/400/400`;
    }

    return { username, gender, avatarUrl };
  }
);

export async function generateDemoUserForMatching(
  input: GenerateDemoUserForMatchingInput
): Promise<GenerateDemoUserForMatchingOutput> {
  return generateDemoUserForMatchingFlow(input);
}
