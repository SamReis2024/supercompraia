interface ProgressBarProps {
  progress: number;
  size?: number;
  color?: string;
  backgroundColor?: string;
}

export default function ProgressBar({
  progress,
  size = 100,
  color = '#3b82f6',
  backgroundColor = '#e5e7eb'
}: ProgressBarProps) {
  return (
    <div
      className="progress-bar"
      style={{
        width: size,
        height: 8,
        backgroundColor,
        borderRadius: 4,
        overflow: 'hidden',
        position: 'relative'
      }}
    >
      <div
        className="progress-bar-fill"
        style={{
          width: `${Math.min(progress, 100)}%`,
          height: '100%',
          backgroundColor: color,
          transition: 'width 0.3s ease'
        }}
      />
    </div>
  );
}