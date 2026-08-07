import { forwardRef } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Loader2 } from 'lucide-react';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const Button = forwardRef(({ 
  className, 
  variant = 'primary', 
  size = 'md', 
  fullWidth = false,
  isLoading = false, 
  disabled, 
  children, 
  leftIcon,
  rightIcon,
  ...props 
}, ref) => {
  const baseStyles = "inline-flex items-center justify-center font-medium transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white disabled:opacity-50 disabled:pointer-events-none active:scale-95";
  
  const variants = {
    primary: "bg-brand-500 text-white hover:bg-brand-600 focus:ring-brand-500 shadow-[0_0_15px_rgba(20,184,166,0.3)] hover:shadow-[0_0_25px_rgba(20,184,166,0.5)]",
    secondary: "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200 focus:ring-gray-300",
    outline: "border-2 border-brand-500 text-brand-500 hover:bg-brand-500/10 focus:ring-brand-500",
    ghost: "text-gray-500 hover:text-gray-900 hover:bg-gray-100 focus:ring-gray-300",
    danger: "bg-red-500/10 text-red-500 hover:bg-red-500/20 focus:ring-red-500 border border-red-500/20",
  };
  
  const sizes = {
    sm: "h-8 px-3 text-sm rounded-md",
    md: "h-11 px-6 text-sm rounded-lg",
    lg: "h-14 px-8 text-base rounded-xl",
    icon: "h-11 w-11 rounded-lg",
  };

  return (
    <button
      ref={ref}
      disabled={isLoading || disabled}
      className={cn(baseStyles, variants[variant], sizes[size], fullWidth && 'w-full', className)}
      {...props}
    >
      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {!isLoading && leftIcon && <span className="mr-2">{leftIcon}</span>}
      {children}
      {!isLoading && rightIcon && <span className="ml-2">{rightIcon}</span>}
    </button>
  );
});

Button.displayName = "Button";

export default Button;
