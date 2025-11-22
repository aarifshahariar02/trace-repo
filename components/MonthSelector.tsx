import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, addMonths, subMonths } from 'date-fns';

interface MonthSelectorProps {
  currentDate: Date;
  onMonthChange: (date: Date) => void;
}

export const MonthSelector: React.FC<MonthSelectorProps> = ({ currentDate, onMonthChange }) => {
  const handlePrev = () => {
    onMonthChange(subMonths(currentDate, 1));
  };

  const handleNext = () => {
    onMonthChange(addMonths(currentDate, 1));
  };

  return (
    <div className="flex items-center justify-between bg-surface rounded-2xl p-2 border border-white/5 mb-4">
      <button 
        onClick={handlePrev}
        className="p-2 rounded-xl hover:bg-white/10 text-secondary hover:text-white transition-colors"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      
      <div className="text-center">
        <span className="text-sm font-bold tracking-wide">
          {format(currentDate, 'MMMM yyyy')}
        </span>
      </div>

      <button 
        onClick={handleNext}
        className="p-2 rounded-xl hover:bg-white/10 text-secondary hover:text-white transition-colors"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};