import { cn } from '../utils/helpers';

interface PriceInputProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

export default function PriceInput({
  value,
  onChange,
  disabled = false,
  className
}: PriceInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cents = parseInt(e.target.value, 10) || 0;
    onChange(cents);
  };

  const realValue = value / 100;

  return (
    <div className={cn('space-y-2', className)}>
      <label className="block text-sm font-medium text-gray-700">
        Preço (R$)
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
          R$
        </span>
        <input
          type="number"
          value={realValue}
          onChange={handleChange}
          disabled={disabled}
          className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
          step="0.01"
          min="0"
          placeholder="0.00"
        />
      </div>
    </div>
  );
}