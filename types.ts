export enum CategoryType {
  FOOD = 'Food',
  TRANSPORT = 'Transport',
  SHOPPING = 'Shopping',
  ENTERTAINMENT = 'Entertainment',
  BILLS = 'Bills',
  INCOME = 'Income',
  OTHER = 'Other'
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  date: string;
  category: CategoryType;
  note?: string;
}

export interface ChartDataPoint {
  name: string;
  amount: number;
}