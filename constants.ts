import { Transaction, CategoryType } from './types';
import { Utensils, Car, ShoppingBag, Film, Home, DollarSign, CircleEllipsis } from 'lucide-react';

// Helper to get a date string relative to today
const getRelativeDate = (daysOffset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysOffset);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: '1',
    title: 'Spotify Premium',
    amount: -14.99,
    date: getRelativeDate(0), // Today
    category: CategoryType.ENTERTAINMENT,
    note: 'Monthly subscription'
  },
  {
    id: '2',
    title: 'Uber Ride',
    amount: -24.50,
    date: getRelativeDate(1), // Yesterday
    category: CategoryType.TRANSPORT,
  },
  {
    id: '3',
    title: 'Whole Foods',
    amount: -86.20,
    date: getRelativeDate(2),
    category: CategoryType.FOOD,
  },
  {
    id: '4',
    title: 'Freelance Payment',
    amount: 1250.00,
    date: getRelativeDate(5),
    category: CategoryType.INCOME,
  },
  {
    id: '5',
    title: 'Electric Bill',
    amount: -145.00,
    date: getRelativeDate(35), // Last month approx
    category: CategoryType.BILLS,
  },
  {
    id: '6',
    title: 'Coffee',
    amount: -5.50,
    date: getRelativeDate(36), // Last month approx
    category: CategoryType.FOOD,
  },
  {
    id: '7',
    title: 'Gym Membership',
    amount: -45.00,
    date: getRelativeDate(65), // 2 months ago
    category: CategoryType.OTHER,
  }
];

export const CATEGORY_ICONS: Record<CategoryType, any> = {
  [CategoryType.FOOD]: Utensils,
  [CategoryType.TRANSPORT]: Car,
  [CategoryType.SHOPPING]: ShoppingBag,
  [CategoryType.ENTERTAINMENT]: Film,
  [CategoryType.BILLS]: Home,
  [CategoryType.INCOME]: DollarSign,
  [CategoryType.OTHER]: CircleEllipsis,
};

export const CATEGORY_COLORS: Record<CategoryType, string> = {
  [CategoryType.FOOD]: 'bg-orange-500/10 text-orange-500',
  [CategoryType.TRANSPORT]: 'bg-blue-500/10 text-blue-500',
  [CategoryType.SHOPPING]: 'bg-purple-500/10 text-purple-500',
  [CategoryType.ENTERTAINMENT]: 'bg-pink-500/10 text-pink-500',
  [CategoryType.BILLS]: 'bg-yellow-500/10 text-yellow-500',
  [CategoryType.INCOME]: 'bg-emerald-500/10 text-emerald-500',
  [CategoryType.OTHER]: 'bg-gray-500/10 text-gray-500',
};