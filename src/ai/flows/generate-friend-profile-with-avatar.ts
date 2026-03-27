'use server';
/**
 * @fileOverview A Genkit flow that generates a new friend profile including a random name, gender, and, if the friend is female, assigns an AI-generated profile picture.
 *
 * - generateFriendProfileWithAvatar - A function that handles the friend profile generation process.
 * - GenerateFriendProfileWithAvatarInput - The input type for the generateFriendProfileWithAvatar function.
 * - GenerateFriendProfileWithAvatarOutput - The return type for the generateFriendProfileWithAvatar function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateFriendProfileWithAvatarInputSchema = z.object({});
export type GenerateFriendProfileWithAvatarInput = z.infer<typeof GenerateFriendProfileWithAvatarInputSchema>;

const GenerateFriendProfileWithAvatarOutputSchema = z.object({
  name: z.string().describe('The randomly generated name of the friend.'),
  gender: z.enum(['Male', 'Female']).describe('The randomly generated gender of the friend.'),
  avatarUrl: z.string().optional().describe(
    "An AI-generated profile avatar as a data URI that includes a MIME type and uses Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'. Only present if the gender is Female."
  ),
});
export type GenerateFriendProfileWithAvatarOutput = z.infer<typeof GenerateFriendProfileWithAvatarOutputSchema>;

const names = [
  'Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Heidi',
  'Ivan', 'Judy', 'Kevin', 'Linda', 'Mike', 'Nancy', 'Oscar', 'Patty',
  'Quinn', 'Rachel', 'Steve', 'Tina', 'Uma', 'Victor', 'Wendy', 'Xavier',
  'Yara', 'Zack'
];

export async function generateFriendProfileWithAvatar(
  input: GenerateFriendProfileWithAvatarInput
): Promise<GenerateFriendProfileWithAvatarOutput> {
  return generateFriendProfileWithAvatarFlow(input);
}

const generateFriendProfileWithAvatarFlow = ai.defineFlow(
  {
    name: 'generateFriendProfileWithAvatarFlow',
    inputSchema: GenerateFriendProfileWithAvatarInputSchema,
    outputSchema: GenerateFriendProfileWithAvatarOutputSchema,
  },
  async () => {
    const randomName = names[Math.floor(Math.random() * names.length)];
    const randomGender = Math.random() < 0.5 ? 'Male' : 'Female';

    let avatarUrl: string | undefined;

    if (randomGender === 'Female') {
      const { media } = await ai.generate({
        model: 'googleai/imagen-4.0-fast-generate-001',
        prompt: 'A friendly, high-quality, realistic, minimalistic avatar of a young woman, suitable for a social media profile picture. Clean background, headshot.',
      });
      if (media) {
        avatarUrl = media.url;
      }
    }

    return {
      name: randomName,
      gender: randomGender,
      avatarUrl: avatarUrl,
    };
  }
);
