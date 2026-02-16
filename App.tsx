
import React, { useState } from 'react';
import Header from './components/Header';
import AdCopyGenerator from './components/AdCopyGenerator';
import ImageEditor from './components/ImageEditor';
import VideoAnimator from './components/VideoAnimator';
import TabButton from './components/TabButton';
import { GoogleIcon, ImageEditIcon, MovieIcon } from './components/common/Icons';

type Tab = 'copy' | 'image' | 'video';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('copy');

  const renderContent = () => {
    switch (activeTab) {
      case 'copy':
        return <AdCopyGenerator />;
      case 'image':
        return <ImageEditor />;
      case 'video':
        return <VideoAnimator />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="w-full">
          <div className="mb-8 border-b border-gray-700">
            <nav className="-mb-px flex space-x-4 sm:space-x-8" aria-label="Tabs">
              <TabButton
                label="AI Ad Copywriter"
                isActive={activeTab === 'copy'}
                onClick={() => setActiveTab('copy')}
                icon={<GoogleIcon />}
              />
              <TabButton
                label="AI Image Editor"
                isActive={activeTab === 'image'}
                onClick={() => setActiveTab('image')}
                icon={<ImageEditIcon />}
              />
              <TabButton
                label="AI Video Animator"
                isActive={activeTab === 'video'}
                onClick={() => setActiveTab('video')}
                icon={<MovieIcon />}
              />
            </nav>
          </div>
          <div className="transition-opacity duration-300">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
