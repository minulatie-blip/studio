'use server';
/**
 * @fileOverview This file contains the Genkit flow for generating a unique user profile avatar.
 *
 * - generateUserProfileAvatar - A function that generates a user profile avatar based on provided details.
 * - GenerateUserProfileAvatarInput - The input type for the generateUserProfileAvatar function.
 * - GenerateUserProfileAvatarOutput - The return type for the generateUserProfileAvatar function.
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
      .describe(
        "A data URI of the generated profile avatar that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
      ),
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

    const {media} = await ai.generate({
      model: 'googleai/imagen-4.0-fast-generate-001',
      prompt: promptText,
    });

    if (!media || !media.url) {
      throw new Error('Failed to generate avatar image.');
    }

    return {
      avatarDataUri: media.url,
    };
  }
);
