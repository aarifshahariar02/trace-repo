import React, { useMemo, useState } from 'react';
import { Transaction } from '../types';
import { GhostValue } from './GhostValue';

interface CalendarHeatmapProps {
  transactions: Transaction[];
  isGhostMode: boolean;
  currencySymbol: string;
}

export const CalendarHeatmap: React.FC<CalendarHeatmapProps> = ({ 
  transactions, 
  isGhostMode, 
  currencySymbol 
}) => {
  const [selectedDay, setSelectedDay] = useState<{ date: string; amount: number } | null>(null);

  // Helper to normalize dates to YYYY-MM-DD
  const parseDate = (dateStr: string): string => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (dateStr.toLowerCase().includes('today')) {
      return today.toISOString().split('T')[0];
    }
    if (dateStr.toLowerCase().includes('yesterday')) {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return yesterday.toISOString().split('T')[0];
    }
    
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
       const year = d.getFullYear();
       const month = String(d.getMonth() + 1).padStart(2, '0');
       const day = String(d.getDate()).padStart(2, '0');
       return `${year}-${month}-${day}`;
    }
    return '';
  };

  const heatmapData = useMemo(() => {
    const days = [];
    const today = new Date();
    // Show last 16 weeks (approx 4 months)
    const weeksToShow = 16;
    const totalDays = weeksToShow * 7;

    // Map of date -> total expense amount (absolute value)
    const expenseMap: Record<string, number> = {};
    let maxDailyExpense = 0;

    transactions.forEach(t => {
      if (t.amount < 0) {
        const dateKey = parseDate(t.date);
        if (dateKey) {
            const amount = Math.abs(t.amount);
            expenseMap[dateKey] = (expenseMap[dateKey] || 0) + amount;
            if (expenseMap[dateKey] > maxDailyExpense) {
                maxDailyExpense = expenseMap[dateKey];
            }
        }
      }
    });

    // Generate days array in reverse (today at end) but we want to display left-to-right
    // Standard contribution graphs usually go column by column (weeks). 
    // Simplified approach: Flex wrap grid or CSS Grid.
    // Let's generate dates from (Today - totalDays) to Today
    
    let currentStreak = 0;
    let streakBroken = false;

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      const amount = expenseMap[dateKey] || 0;

      // Calculate streak (counting backwards from today)
      if (!streakBroken) {
         // If it's today and we haven't spent yet, streak continues? 
         // Or if it's past days. Let's look at strictly past data for streak usually, 
         // but for this, let's count consecutive 0 spend days ending today/yesterday.
         const isToday = i === 0; 
         if (amount === 0) {
             currentStreak++;
         } else if (!isToday) {
             // If we spent money today, streak might be broken, or we just count completed days.
             // Let's keep it simple: consecutive days with 0 spend up to now.
             streakBroken = true;
             // If we spent today, streak is 0. If we spent yesterday, streak is 0.
             currentStreak = 0; 
         }
      }

      days.push({
        date: dateKey,
        amount: amount,
        intensity: amount === 0 ? 0 : Math.ceil((amount / maxDailyExpense) * 3) // 0=Green, 1-3=Red levels
      });
    }
    
    // Re-calculate streak correctly by iterating backwards from today
    let displayStreak = 0;
    // Check today
    const todayKey = new Date().toISOString().split('T')[0];
    const todayExpense = expenseMap[todayKey] || 0;
    
    // If we spent today, streak is 0. If not, start counting from today backwards.
    // Actually, if I haven't spent TODAY yet, my streak from yesterday is still alive. 
    // But if I spent today, it's gone.
    
    // Let's iterate backwards from yesterday to find the "completed" streak, 
    // add today if today is 0.
    
    for (let i = 0; i < totalDays; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split('T')[0];
        if ((expenseMap[key] || 0) === 0) {
            displayStreak++;
        } else {
            break;
        }
    }

    return { days, maxDailyExpense, currentStreak: displayStreak };
  }, [transactions]);

  return (
    <div className="bg-surface rounded-3xl p-6 border border-white/5 w-full mb-6">
      <div className="flex justify-between items-start mb-4">
        <div>
            <p className="text-xs text-secondary uppercase tracking-wider mb-1">Spending Habits</p>
            <h3 className="text-lg font-semibold">Heatmap</h3>
        </div>
        <div className="text-right">
             <p className="text-xs text-secondary uppercase tracking-wider mb-1">Current Streak</p>
             <div className="flex items-center justify-end gap-1">
                 <span className="text-xl font-bold text-emerald-400">{heatmapData.currentStreak}</span>
                 <span className="text-xs text-emerald-400/80">Days</span>
             </div>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="flex flex-wrap gap-1 justify-center sm:justify-start">
        {heatmapData.days.map((day, i) => {
          let bgClass = 'bg-emerald-500/20 border border-emerald-500/30'; // Default Green ($0 spend)
          
          if (day.amount > 0) {
             if (day.intensity === 1) bgClass = 'bg-rose-500/30 border border-rose-500/40';
             else if (day.intensity === 2) bgClass = 'bg-rose-500/60 border border-rose-500/70';
             else bgClass = 'bg-rose-500 border border-rose-400';
          }

          return (
            <div 
              key={day.date}
              className={`w-3 h-3 sm:w-4 sm:h-4 rounded-sm cursor-pointer transition-all hover:scale-125 hover:z-10 relative ${bgClass}`}
              onMouseEnter={() => setSelectedDay(day)}
              onMouseLeave={() => setSelectedDay(null)}
              onClick={() => setSelectedDay(day)}
            >
                {/* Tooltip for Hover */}
                {selectedDay?.date === day.date && (
                   <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-[10px] py-1 px-2 rounded border border-white/10 whitespace-nowrap z-20 pointer-events-none shadow-xl">
                       <div className="font-semibold">{day.date}</div>
                       <div>
                           {day.amount === 0 ? 'No Spend!' : (
                               <GhostValue value={day.amount} isGhostMode={isGhostMode} prefix={`-${currencySymbol}`} />
                           )}
                       </div>
                   </div>
                )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between mt-4 text-[10px] text-secondary">
          <span>Less</span>
          <div className="flex gap-1">
              <div className="w-3 h-3 rounded-sm bg-emerald-500/20 border border-emerald-500/30"></div>
              <div className="w-3 h-3 rounded-sm bg-rose-500/30 border border-rose-500/40"></div>
              <div className="w-3 h-3 rounded-sm bg-rose-500/60 border border-rose-500/70"></div>
              <div className="w-3 h-3 rounded-sm bg-rose-500 border border-rose-400"></div>
          </div>
          <span>More</span>
      </div>
      <p className="text-[10px] text-secondary/50 text-center mt-2">
        Green squares represent $0 spend days. Keep the streak alive!
      </p>
    </div>
  );
};
