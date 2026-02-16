
import React, { useState, useCallback } from 'react';
import { generateAdCopy } from '../services/geminiService';
import Spinner from './common/Spinner';

interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

const AdCopyGenerator: React.FC = () => {
  const [product, setProduct] = useState('');
  const [prompt, setPrompt] = useState('Write a catchy tweet to promote this product.');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ text: string, sources: GroundingChunk[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product.trim() || !prompt.trim()) {
      setError('Please fill in both product description and your request.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const fullPrompt = `Product/Service: ${product}\n\nRequest: ${prompt}`;
      const response = await generateAdCopy(fullPrompt);
      setResult({
        text: response.text || 'No text generated.',
        sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [product, prompt]);

  return (
    <div className="bg-gray-800 rounded-lg shadow-xl p-6 md:p-8">
      <h2 className="text-2xl font-bold text-white mb-1">AI Ad Copywriter</h2>
      <p className="text-gray-400 mb-6">Generate compelling ad copy powered by real-time Google Search data.</p>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="product" className="block text-sm font-medium text-gray-300 mb-2">Product/Service Description</label>
          <textarea
            id="product"
            rows={4}
            className="w-full bg-gray-900 border border-gray-700 rounded-md shadow-sm p-3 text-white focus:ring-indigo-500 focus:border-indigo-500 transition"
            placeholder="e.g., An eco-friendly coffee subscription box that delivers freshly roasted beans."
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div>
          <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-2">Your Request</label>
          <input
            type="text"
            id="prompt"
            className="w-full bg-gray-900 border border-gray-700 rounded-md shadow-sm p-3 text-white focus:ring-indigo-500 focus:border-indigo-500 transition"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div className="text-right">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-500 disabled:cursor-not-allowed transition"
          >
            {isLoading && <Spinner />}
            {isLoading ? 'Generating...' : 'Generate Copy'}
          </button>
        </div>
      </form>

      {error && <div className="mt-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-md">{error}</div>}

      {result && (
        <div className="mt-8 pt-6 border-t border-gray-700">
          <h3 className="text-xl font-semibold mb-4">Generated Copy:</h3>
          <div className="bg-gray-900 rounded-md p-4 prose prose-invert prose-p:text-gray-300 prose-headings:text-white max-w-none">
            <p className="whitespace-pre-wrap">{result.text}</p>
          </div>
          {result.sources && result.sources.length > 0 && (
             <div className="mt-6">
                <h4 className="text-lg font-semibold mb-3">Sources:</h4>
                <ul className="space-y-2">
                    {result.sources.map((source, index) => source.web && (
                        <li key={index} className="flex items-center">
                           <a href={source.web.uri} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 text-sm truncate transition">
                            {source.web.title || source.web.uri}
                           </a>
                        </li>
                    ))}
                </ul>
             </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdCopyGenerator;
