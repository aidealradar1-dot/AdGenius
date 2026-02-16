
import React from 'react';

interface TabButtonProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}

const TabButton: React.FC<TabButtonProps> = ({ label, isActive, onClick, icon }) => {
  const baseClasses = "flex items-center whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 focus:outline-none";
  const activeClasses = "border-indigo-500 text-indigo-400";
  const inactiveClasses = "border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500";

  return (
    <button
      onClick={onClick}
      className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
    >
      <span className="mr-2">{icon}</span>
      {label}
    </button>
  );
};

export default TabButton;
