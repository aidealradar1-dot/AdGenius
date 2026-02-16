import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

// This file centralizes all API calls to the Google Gemini API.

/**
 * Generates ad copy using a text prompt with Google Search grounding.
 * @param prompt The user's full prompt including product description.
 * @returns The response from the Gemini API.
 */
export const generateAdCopy = async (prompt: string): Promise<GenerateContentResponse> => {
    // A new instance is created for each call to ensure the latest API key from the environment is used.
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });
        return response;
    } catch (error) {
        console.error("Error generating ad copy:", error);
        throw new Error("Failed to generate ad copy. Please check your API key and try again.");
    }
};

/**
 * Edits an image based on a text prompt.
 * @param base64Image The base64 encoded string of the image.
 * @param mimeType The MIME type of the image.
 * @param prompt The text prompt describing the desired edit.
 * @returns A base64 data URL for the edited image.
 */
export const editImage = async (base64Image: string, mimeType: string, prompt: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    { inlineData: { data: base64Image, mimeType } },
                    { text: prompt },
                ],
            },
        });
        
        for (const part of response.candidates?.[0]?.content.parts || []) {
            if (part.inlineData) {
                const base64EncodeString: string = part.inlineData.data;
                return `data:${part.inlineData.mimeType};base64,${base64EncodeString}`;
            }
        }
        throw new Error("No image was generated in the response.");
    } catch (error) {
        console.error("Error editing image:", error);
        throw new Error("Failed to edit the image. The model may not have been able to fulfill the request.");
    }
};

/**
 * Animates a static image into a video using the Veo model.
 * @param base64Image The base64 encoded string of the source image.
 * @param mimeType The MIME type of the image.
 * @param prompt The text prompt describing the animation.
 * @param aspectRatio The desired aspect ratio of the video.
 * @returns A URL to the generated video.
 */
export const animateImage = async (
    base64Image: string, 
    mimeType: string, 
    prompt: string, 
    aspectRatio: '16:9' | '9:16'
): Promise<string> => {
    // Re-initialize for Veo to ensure the user-selected paid API key is used.
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
        // FIX: Removed unsupported `stabilize` parameter from the API call config.
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: prompt,
            image: {
                imageBytes: base64Image,
                mimeType: mimeType,
            },
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: aspectRatio,
            }
        });

        // Poll for the result
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds between checks
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) {
            throw new Error("Video generation completed, but no download link was found.");
        }

        const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        if (!response.ok) {
            throw new Error(`Failed to fetch the generated video. Status: ${response.status}`);
        }
        const videoBlob = await response.blob();
        return URL.createObjectURL(videoBlob);
    } catch (error) {
        console.error("Error animating image:", error);
        throw error; // Re-throw to be handled by the component
    }
};