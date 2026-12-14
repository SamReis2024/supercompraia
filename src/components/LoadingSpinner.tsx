interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  text?: string;
}

export default function LoadingSpinner({
  size = 'md',
  color = '#3b82f6',
  text
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-2">
      <div
        className={`animate-spin rounded-full border-2 border-t-transparent ${sizeClasses[size]}`}
        style={{ borderColor: `${color} transparent ${color} transparent` }}
      />
      {text && <span className="text-sm text-gray-600">{text}</span>}
    </div>
  );
}