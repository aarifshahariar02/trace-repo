import React from 'react';
import { AreaChart, Area, XAxis, ResponsiveContainer, Tooltip, YAxis } from 'recharts';

export interface ChartDataPoint {
  name: string;
  amount: number;
  date?: string;
}

interface ExpenseChartProps {
  isGhostMode: boolean;
  currencySymbol: string;
  data: ChartDataPoint[];
}

export const ExpenseChart: React.FC<ExpenseChartProps> = ({ isGhostMode, currencySymbol, data }) => {
  return (
    <div className={`h-48 w-full mt-6 mb-2 transition-all duration-500 ${isGhostMode ? 'opacity-30 blur-sm' : 'opacity-100'}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{
            top: 10,
            right: 0,
            left: 0,
            bottom: 0,
          }}
        >
          <defs>
            <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#fff" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#fff" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <XAxis 
            dataKey="name" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#525252', fontSize: 10 }} 
            dy={10}
            interval="preserveStartEnd"
            minTickGap={10}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1E1E1E', border: 'none', borderRadius: '8px', color: '#fff' }}
            itemStyle={{ color: '#fff' }}
            labelStyle={{ color: '#a3a3a3', marginBottom: '0.5rem', fontSize: '12px' }}
            labelFormatter={(label, payload) => {
                if (payload && payload.length > 0 && payload[0].payload.date) {
                    return payload[0].payload.date;
                }
                return label;
            }}
            formatter={(value: number) => [`${currencySymbol}${value.toFixed(2)}`, 'Spent']}
          />
          <Area 
            type="monotone" 
            dataKey="amount" 
            stroke="#fff" 
            strokeWidth={2}
            fill="url(#colorAmount)" 
            animationDuration={1000}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};