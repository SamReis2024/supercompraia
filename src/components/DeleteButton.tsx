import { Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface DeleteButtonProps {
  onConfirm?: () => void;
  label?: string;
  destructive?: boolean;
  disabled?: boolean;
}

export default function DeleteButton({
  onConfirm,
  label = 'Excluir',
  destructive = true,
  disabled = false
}: DeleteButtonProps) {
  const handleClick = () => {
    if (onConfirm) {
      onConfirm();
    } else {
      toast.success('Item excluído');
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
        destructive
          ? 'text-red-600 hover:bg-red-50 hover:text-red-700'
          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-700'
      } disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      <Trash2 className="w-4 h-4" />
      {label}
    </button>
  );
}