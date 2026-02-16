import React, { useState, useCallback, useRef, useEffect } from 'react';
import { animateImage } from '../services/geminiService';
import { fileToBase64 } from '../utils/fileUtils';
import Spinner from './common/Spinner';

// Extend the Window interface to include aistudio
declare global {
  // FIX: Resolved a TypeScript error by defining the `AIStudio` interface
  // within the `declare global` block to ensure a single, consistent global type definition.
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    aistudio?: AIStudio;
  }
}

const loadingMessages = [
    "Warming up the digital canvas...",
    "Teaching pixels to dance...",
    "Composing a visual symphony...",
    "Rendering motion from stillness...",
    "Almost there, the magic is happening!"
];

const VideoAnimator: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('Animate this image with a subtle zoom and flowing particles.');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);
  const [resultVideo, setResultVideo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [isKeyChecked, setIsKeyChecked] = useState(false);

  const checkApiKey = useCallback(async () => {
    if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
      try {
        const keyStatus = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(keyStatus);
      } catch (e) {
        console.error("Error checking for API key:", e);
        setHasApiKey(false);
      }
    }
    setIsKeyChecked(true);
  }, []);

  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);
  
  // FIX: Used window.setInterval and window.clearInterval to ensure the browser's timer functions are used,
  // avoiding potential type conflicts with Node.js types (NodeJS.Timeout).
  useEffect(() => {
    if (isLoading) {
      const intervalId = window.setInterval(() => {
        setLoadingMessage(prev => {
          const currentIndex = loadingMessages.indexOf(prev);
          const nextIndex = (currentIndex + 1) % loadingMessages.length;
          return loadingMessages[nextIndex];
        });
      }, 3000);
      return () => window.clearInterval(intervalId);
    }
  }, [isLoading]);


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setResultVideo(null);
      setError(null);
    }
  };

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) {
      setError('Please upload an image to animate.');
      return;
    }
    setIsLoading(true);
    setLoadingMessage(loadingMessages[0]);
    setError(null);
    setResultVideo(null);

    try {
      const base64Image = await fileToBase64(imageFile);
      const mimeType = imageFile.type;
      // FIX: Removed `stabilize` parameter as it's not supported in the video generation API config.
      const videoUrl = await animateImage(base64Image, mimeType, prompt, aspectRatio);
      setResultVideo(videoUrl);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      if (errorMessage.includes("Requested entity was not found")) {
        setError("API Key error. Please select a valid key and try again.");
        setHasApiKey(false);
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [imageFile, prompt, aspectRatio]);

  const handleSelectKey = async () => {
      if(window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        try {
            await window.aistudio.openSelectKey();
            // Assume success and let the user proceed. The API call will validate the key.
            setHasApiKey(true);
            setError(null);
        } catch (e) {
            console.error("Error opening select key dialog:", e);
            setError("Could not open the API key selection dialog.");
        }
      }
  };
  
  const triggerFileSelect = () => fileInputRef.current?.click();

  if (!isKeyChecked) {
      return (
        <div className="flex justify-center items-center h-64 bg-gray-800 rounded-lg">
            <Spinner large />
        </div>
      );
  }

  if (!hasApiKey) {
      return (
          <div className="bg-gray-800 rounded-lg shadow-xl p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">API Key Required for Video Generation</h2>
              <p className="text-gray-400 mb-6">This feature uses the Veo model, which requires a paid Google Cloud project API key.</p>
              {error && <div className="mb-4 p-3 bg-red-900/50 border border-red-700 text-red-300 rounded-md">{error}</div>}
              <button
                  onClick={handleSelectKey}
                  className="px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
              >
                  Select API Key
              </button>
              <p className="text-xs text-gray-500 mt-4">
                  For more information, see the <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline hover:text-indigo-400">billing documentation</a>.
              </p>
          </div>
      );
  }

  return (
    <div className="bg-gray-800 rounded-lg shadow-xl p-6 md:p-8">
      <h2 className="text-2xl font-bold text-white mb-1">AI Video Animator</h2>
      <p className="text-gray-400 mb-6">Bring your static images to life with video generation.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Input Column */}
        <div className="flex flex-col space-y-4">
            <div 
                className="relative border-2 border-dashed border-gray-600 rounded-lg p-6 text-center cursor-pointer hover:border-indigo-500 transition-colors duration-200"
                onClick={triggerFileSelect}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/png, image/jpeg, image/webp"
                    disabled={isLoading}
                />
                {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="mx-auto max-h-64 rounded-md object-contain"/>
                ) : (
                    <div className="text-gray-400">
                        <svg className="mx-auto h-12 w-12" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                        <p className="mt-2">Click to upload an image</p>
                        <p className="text-xs">PNG, JPG, WEBP</p>
                    </div>
                )}
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                  <label htmlFor="video-prompt" className="block text-sm font-medium text-gray-300 mb-2">Animation Prompt (Optional)</label>
                  <input
                      type="text"
                      id="video-prompt"
                      className="w-full bg-gray-900 border border-gray-700 rounded-md shadow-sm p-3 text-white focus:ring-indigo-500 focus:border-indigo-500 transition"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      disabled={isLoading || !imageFile}
                  />
              </div>

              {/* FIX: Removed unsupported "Stabilize Video" option from the UI. */}

               <div>
                    <span className="block text-sm font-medium text-gray-300 mb-2">Aspect Ratio</span>
                    <div className="flex space-x-4">
                        <label className="flex items-center">
                            <input type="radio" name="aspectRatio" value="16:9" checked={aspectRatio === '16:9'} onChange={() => setAspectRatio('16:9')} className="form-radio h-4 w-4 text-indigo-600 bg-gray-700 border-gray-600 focus:ring-indigo-500" disabled={isLoading} />
                            <span className="ml-2 text-sm text-gray-300">16:9 (Landscape)</span>
                        </label>
                        <label className="flex items-center">
                            <input type="radio" name="aspectRatio" value="9:16" checked={aspectRatio === '9:16'} onChange={() => setAspectRatio('9:16')} className="form-radio h-4 w-4 text-indigo-600 bg-gray-700 border-gray-600 focus:ring-indigo-500" disabled={isLoading} />
                            <span className="ml-2 text-sm text-gray-300">9:16 (Portrait)</span>
                        </label>
                    </div>
                </div>

              <button
                  type="submit"
                  disabled={isLoading || !imageFile}
                  className="w-full inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-500 disabled:cursor-not-allowed transition"
              >
                  {isLoading && <Spinner />}
                  {isLoading ? 'Generating...' : 'Animate Image'}
              </button>
            </form>
        </div>

        {/* Output Column */}
        <div className="flex flex-col items-center justify-center bg-gray-900/50 rounded-lg p-4 min-h-[300px]">
           {isLoading && (
               <div className="text-center">
                   <Spinner large={true} />
                   <p className="mt-4 text-gray-300">{loadingMessage}</p>
                   <p className="text-sm text-gray-500 mt-2">(Video generation can take a few minutes)</p>
               </div>
           )}
           {!isLoading && !resultVideo && <p className="text-gray-500">Your animated video will appear here</p>}
           {resultVideo && (
              <video src={resultVideo} controls autoPlay loop className="max-w-full max-h-96 rounded-md shadow-lg" />
           )}
           {error && <div className="mt-4 p-4 w-full bg-red-900/50 border border-red-700 text-red-300 rounded-md">{error}</div>}
        </div>
      </div>
    </div>
  );
};

export default VideoAnimator;