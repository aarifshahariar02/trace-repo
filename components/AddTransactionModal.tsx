import React, { useState, useEffect } from 'react';
import { X, Check, Trash2, Calendar } from 'lucide-react';
import { CategoryType, Transaction } from '../types';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (amount: number, category: CategoryType, title: string, date: string, id?: string) => void;
  onDelete?: (id: string) => void;
  currencySymbol: string;
  editTransaction?: Transaction | null;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  onDelete,
  currencySymbol,
  editTransaction 
}) => {
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryType>(CategoryType.FOOD);
  const [date, setDate] = useState('');

  // Reset or populate form when modal opens/closes or editTransaction changes
  useEffect(() => {
    if (isOpen) {
      if (editTransaction) {
        setAmount(Math.abs(editTransaction.amount).toString());
        setTitle(editTransaction.title);
        setCategory(editTransaction.category);
        
        // Try to parse existing date or use today
        let dateStr = new Date().toISOString().split('T')[0];
        if (editTransaction.date.toLowerCase().includes('today')) {
             dateStr = new Date().toISOString().split('T')[0];
        } else if (editTransaction.date.toLowerCase().includes('yesterday')) {
             const d = new Date();
             d.setDate(d.getDate() - 1);
             dateStr = d.toISOString().split('T')[0];
        } else {
             // Try to parse formats like "Sep 28, 2023"
             const d = new Date(editTransaction.date);
             if (!isNaN(d.getTime())) {
                dateStr = d.toISOString().split('T')[0];
             }
        }
        setDate(dateStr);
      } else {
        setAmount('');
        setTitle('');
        setCategory(CategoryType.FOOD);
        setDate(new Date().toISOString().split('T')[0]);
      }
    }
  }, [isOpen, editTransaction]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !title || !date) return;
    
    let numAmount = parseFloat(amount);
    // Determine sign based on category logic
    if (category !== CategoryType.INCOME) {
        numAmount = -Math.abs(numAmount);
    } else {
        numAmount = Math.abs(numAmount);
    }

    onSave(numAmount, category, title, date, editTransaction?.id);
    onClose();
  };

  const handleDelete = () => {
    if (editTransaction && onDelete) {
      onDelete(editTransaction.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-surface p-6 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-white/10 animate-in slide-in-from-bottom duration-300">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-white">
            {editTransaction ? 'Edit Transaction' : 'New Transaction'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-6 h-6 text-secondary" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-secondary uppercase tracking-wider mb-2">Amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white text-xl font-medium">{currencySymbol}</span>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-surfaceLight border border-white/10 rounded-2xl py-4 pl-10 pr-4 text-xl text-white focus:outline-none focus:border-white/30 transition-colors"
                placeholder="0.00"
                autoFocus={!editTransaction}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-secondary uppercase tracking-wider mb-2">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-surfaceLight border border-white/10 rounded-2xl py-4 px-4 text-white focus:outline-none focus:border-white/30 transition-colors"
              placeholder="e.g. Lunch at Joe's"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-secondary uppercase tracking-wider mb-2">Date</label>
            <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary w-5 h-5 pointer-events-none" />
                <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-surfaceLight border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-white/30 transition-colors appearance-none min-h-[58px]"
                />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-secondary uppercase tracking-wider mb-2">Category</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(CategoryType).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`py-2 px-1 rounded-xl text-xs font-medium transition-all ${
                    category === cat
                      ? 'bg-white text-black'
                      : 'bg-surfaceLight text-secondary hover:bg-white/5'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 mt-8">
            <button
              type="submit"
              className="w-full bg-white text-black font-bold py-4 rounded-2xl hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              {editTransaction ? 'Save Changes' : 'Add Transaction'}
            </button>
            
            {editTransaction && (
              <button
                type="button"
                onClick={handleDelete}
                className="w-full bg-red-500/10 text-red-500 font-bold py-4 rounded-2xl hover:bg-red-500/20 transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 className="w-5 h-5" />
                Delete Transaction
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};