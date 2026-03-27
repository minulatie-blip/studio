
'use server';
/**
 * @fileOverview This file contains the Genkit flow for generating a unique user profile avatar.
 * Includes fallback logic for quota issues.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateUserProfileAvatarInputSchema = z
  .object({
    username: z.string().optional().describe('The username of the user.'),
    gender:
      z.enum(['Male', 'Female', 'Other']).optional().describe('The gender of the user.'),
  })
  .describe('Input for generating a user profile avatar.');
export type GenerateUserProfileAvatarInput = z.infer<
  typeof GenerateUserProfileAvatarInputSchema
>;

const GenerateUserProfileAvatarOutputSchema = z
  .object({
    avatarDataUri: z
      .string()
      .describe("A data URI or URL of the generated profile avatar."),
  })
  .describe('Output containing the generated user profile avatar data URI.');
export type GenerateUserProfileAvatarOutput = z.infer<
  typeof GenerateUserProfileAvatarOutputSchema
>;

export async function generateUserProfileAvatar(
  input: GenerateUserProfileAvatarInput
): Promise<GenerateUserProfileAvatarOutput> {
  return generateUserProfileAvatarFlow(input);
}

const generateUserProfileAvatarFlow = ai.defineFlow(
  {
    name: 'generateUserProfileAvatarFlow',
    inputSchema: GenerateUserProfileAvatarInputSchema,
    outputSchema: GenerateUserProfileAvatarOutputSchema,
  },
  async input => {
    let promptText = 'Generate a unique, modern, and abstract profile picture avatar with vibrant colors and a clean style.';

    if (input.username) {
      promptText += ` The avatar should represent a user named ${input.username}.`;
    }
    if (input.gender) {
      promptText += ` The avatar should be suitable for a ${input.gender} user.`;
    }

    try {
      const {media} = await ai.generate({
        model: 'googleai/imagen-4.0-fast-generate-001',
        prompt: promptText,
      });

      if (!media || !media.url) throw new Error('Generation failed');
      return { avatarDataUri: media.url };
    } catch (error) {
      // Fallback to high quality placeholder if GenAI fails
      const seed = input.username || Math.random().toString(36).substring(7);
      return {
        avatarDataUri: `https://picsum.photos/seed/${seed}/400/400`
      };
    }
  }
);
