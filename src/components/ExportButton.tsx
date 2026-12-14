import { Download } from 'lucide-react';
import { useExportData } from '../hooks';
import { toast } from 'react-hot-toast';

interface ExportButtonProps {
  label?: string;
  icon?: boolean;
}

export default function ExportButton({ label = 'Exportar', icon = true }: ExportButtonProps) {
  const exportData = useExportData();

  const handleExport = () => {
    exportData.mutate();
  };

  return (
    <button
      onClick={handleExport}
      disabled={exportData.isPending}
      className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {icon && <Download className="w-4 h-4" />}
      {label}
    </button>
  );
}