'use server';
/**
 * @fileOverview Genkit flow to verify if the person on camera matches their profile gender.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const VerifyGenderInputSchema = z.object({
  photoDataUri: z.string().describe("Base64 image frame from the video stream."),
  claimedGender: z.enum(['Male', 'Female', 'Other']),
});

const VerifyGenderOutputSchema = z.object({
  isMatch: z.boolean().describe("Whether the detected gender matches the claimed gender."),
  detectedGender: z.string().describe("The gender detected by the AI."),
  confidence: z.number().describe("Confidence score of the detection."),
});

export async function verifyGender(input: { photoDataUri: string; claimedGender: string }) {
  return verifyGenderFlow(input);
}

const verifyGenderFlow = ai.defineFlow(
  {
    name: 'verifyGenderFlow',
    inputSchema: VerifyGenderInputSchema,
    outputSchema: VerifyGenderOutputSchema,
  },
  async (input) => {
    const { output } = await ai.generate({
      model: 'googleai/gemini-2.0-flash',
      prompt: [
        { text: `Analyze this image and identify the gender of the person. 
                 The user claims to be ${input.claimedGender}. 
                 Return if it's a match or not. Be strict. 
                 If the user is Female and the person is clearly Male, set isMatch to false.` },
        { media: { url: input.photoDataUri, contentType: 'image/jpeg' } }
      ],
      output: { schema: VerifyGenderOutputSchema }
    });

    return output!;
  }
);
