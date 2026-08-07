import { User } from 'lucide-react';
import { cn } from './Button';

export default function Avatar({ src, alt, size = 'md', className, fallback }) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-base",
    xl: "h-20 w-20 text-xl",
  };

  const getInitials = (name) => {
    if (!name) return '';
    return name
      .split(' ')
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div 
      className={cn(
        "relative flex shrink-0 overflow-hidden rounded-full bg-gray-100 border border-gray-200",
        sizes[size],
        className
      )}
    >
      {src ? (
        <img
          src={src}
          alt={alt || "Avatar"}
          className="aspect-square h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-medium text-gray-500 bg-gray-100">
          {fallback ? getInitials(fallback) : <User className="h-1/2 w-1/2" />}
        </div>
      )}
    </div>
  );
}
