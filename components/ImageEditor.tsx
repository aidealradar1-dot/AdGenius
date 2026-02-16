import React, { useState, useCallback, useRef } from 'react';
import { editImage } from '../services/geminiService';
import { fileToBase64 } from '../utils/fileUtils';
import Spinner from './common/Spinner';

const ImageEditor: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('Add a retro filter');
  const [isLoading, setIsLoading] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setResultImage(null);
      setError(null);
    }
  };

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile || !prompt.trim()) {
      setError('Please upload an image and provide an edit instruction.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setResultImage(null);

    try {
      const base64Image = await fileToBase64(imageFile);
      const mimeType = imageFile.type;
      const editedImageUrl = await editImage(base64Image, mimeType, prompt);
      setResultImage(editedImageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred while editing the image.');
    } finally {
      setIsLoading(false);
    }
  }, [imageFile, prompt]);
  
  const triggerFileSelect = () => fileInputRef.current?.click();

  const handleDownload = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    const mimeType = resultImage.split(';')[0].split(':')[1];
    const extension = mimeType.split('/')[1] || 'png';
    link.download = `edited-image.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  return (
    <div className="bg-gray-800 rounded-lg shadow-xl p-6 md:p-8">
      <h2 className="text-2xl font-bold text-white mb-1">AI Image Editor</h2>
      <p className="text-gray-400 mb-6">Edit your images with simple text commands.</p>
      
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
                <label htmlFor="edit-prompt" className="block text-sm font-medium text-gray-300 mb-2">Edit Instruction</label>
                <input
                    type="text"
                    id="edit-prompt"
                    className="w-full bg-gray-900 border border-gray-700 rounded-md shadow-sm p-3 text-white focus:ring-indigo-500 focus:border-indigo-500 transition"
                    placeholder="e.g., Remove the person in the background"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    disabled={isLoading || !imageFile}
                />
              </div>

              <button
                  type="submit"
                  disabled={isLoading || !imageFile}
                  className="w-full inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-500 disabled:cursor-not-allowed transition"
              >
                  {isLoading && <Spinner />}
                  {isLoading ? 'Generating...' : 'Generate Edit'}
              </button>
            </form>
        </div>

        {/* Output Column */}
        <div className="flex flex-col items-center justify-center bg-gray-900/50 rounded-lg p-4 min-h-[300px]">
           {isLoading && <Spinner large={true} />}
           {!isLoading && !resultImage && <p className="text-gray-500">Your edited image will appear here</p>}
           {resultImage && (
             <div className="text-center">
                <img src={resultImage} alt="Generated result" className="max-w-full max-h-96 rounded-md object-contain shadow-lg"/>
                <div className="mt-4">
                  <button
                      onClick={handleDownload}
                      className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition"
                  >
                    <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10.75 2.75a.75.75 0 00-1.5 0v8.614L6.295 8.235a.75.75 0 10-1.09 1.03l4.25 4.5a.75.75 0 001.09 0l4.25-4.5a.75.75 0 00-1.09-1.03l-2.955 3.129V2.75z" />
                      <path d="M3.5 12.75a.75.75 0 00-1.5 0v2.5A2.75 2.75 0 004.75 18h10.5A2.75 2.75 0 0018 15.25v-2.5a.75.75 0 00-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5z" />
                    </svg>
                    Download Image
                  </button>
                </div>
             </div>
           )}
           {error && <div className="mt-4 p-4 w-full bg-red-900/50 border border-red-700 text-red-300 rounded-md">{error}</div>}
        </div>
      </div>
    </div>
  );
};

export default ImageEditor;
