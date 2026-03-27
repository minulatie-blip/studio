
'use server';
/**
 * @fileOverview A Genkit flow that generates a new friend profile including a random name, gender, and avatar.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateFriendProfileWithAvatarInputSchema = z.object({});
export type GenerateFriendProfileWithAvatarInput = z.infer<typeof GenerateFriendProfileWithAvatarInputSchema>;

const GenerateFriendProfileWithAvatarOutputSchema = z.object({
  name: z.string().describe('The randomly generated name of the friend.'),
  gender: z.enum(['Male', 'Female']).describe('The randomly generated gender of the friend.'),
  avatarUrl: z.string().describe("A URL or data URI for the profile avatar."),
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
    let avatarUrl: string;

    try {
      const { media } = await ai.generate({
        model: 'googleai/imagen-4.0-fast-generate-001',
        prompt: `A friendly, realistic profile picture of a ${randomGender.toLowerCase()} person, simple background.`,
      });
      avatarUrl = media?.url || `https://picsum.photos/seed/${randomName}/400/400`;
    } catch (e) {
      avatarUrl = `https://picsum.photos/seed/${randomName}/400/400`;
    }

    return {
      name: randomName,
      gender: randomGender,
      avatarUrl: avatarUrl,
    };
  }
);
