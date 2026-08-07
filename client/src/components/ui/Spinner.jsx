import { Loader2 } from 'lucide-react';
import { cn } from './Button';

export default function Spinner({ size = 'md', className, fullScreen = false }) {
  const sizes = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
    xl: "h-16 w-16"
  };

  const spinner = (
    <Loader2 className={cn("animate-spin text-brand-500", sizes[size], className)} />
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
}
