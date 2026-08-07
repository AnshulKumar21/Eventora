import { cn } from './Button';

export default function Badge({ 
  children, 
  variant = 'default', 
  className,
  ...props 
}) {
  const variants = {
    default: "bg-gray-100 text-gray-600 border border-gray-200",
    primary: "bg-brand-500/10 text-brand-500 border border-brand-500/20",
    success: "bg-green-500/10 text-green-600 border border-green-500/20",
    warning: "bg-yellow-500/10 text-yellow-600 border border-yellow-500/20",
    danger: "bg-red-500/10 text-red-600 border border-red-500/20",
    outline: "bg-transparent text-gray-500 border border-gray-300",
  };

  return (
    <span 
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
