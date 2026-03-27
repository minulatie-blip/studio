
'use server';
/**
 * @fileOverview This file implements a Genkit flow for generating a realistic demo user profile.
 * Handles rate limits by falling back to high-quality placeholders and pre-defined personas.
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

const fallbackPersonas: { username: string; gender: 'Male' | 'Female' }[] = [
  { username: "VibeExplorer", gender: "Female" },
  { username: "SunnyVibes", gender: "Female" },
  { username: "OceanDreamer", gender: "Female" },
  { username: "MidnightStar", gender: "Female" },
  { username: "DesertSky", gender: "Male" },
  { username: "UrbanEcho", gender: "Male" },
  { username: "PixelArtisan", gender: "Male" },
  { username: "CodeWizard", gender: "Male" },
];

const generateDemoUserForMatchingFlow = ai.defineFlow(
  {
    name: 'generateDemoUserForMatchingFlow',
    inputSchema: GenerateDemoUserForMatchingInputSchema,
    outputSchema: GenerateDemoUserForMatchingOutputSchema,
  },
  async () => {
    let persona;
    
    try {
      const { output } = await generateUserPersonaPrompt({});
      persona = output;
    } catch (error) {
      console.warn('Persona generation failed, using fallback:', error);
      persona = fallbackPersonas[Math.floor(Math.random() * fallbackPersonas.length)];
    }

    if (!persona || !persona.username || !persona.gender) {
      persona = fallbackPersonas[Math.floor(Math.random() * fallbackPersonas.length)];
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
      // Fallback to picsum if quota is hit or generation fails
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
