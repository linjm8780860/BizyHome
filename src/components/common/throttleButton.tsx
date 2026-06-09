'use client';
import { Button } from '../ui/button';
import { useState } from 'react';

interface ThrottleButtonProps {
  children: React.ReactNode;
  onClick?: () => void | Promise<void>;
  disabled?: boolean;
  className?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  loadingTime?: number;
  icon?: React.ReactNode;
}

export default function ThrottleButton({
  children,
  onClick,
  disabled = false,
  className,
  variant = 'default',
  size = 'default',
  loadingTime = 1500,
  icon,
}: Readonly<ThrottleButtonProps>) {
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = async () => {
    if (isLoading || disabled) return;

    setIsLoading(true);

    try {
      if (onClick) {
        await onClick();
      }
    } catch (error) {
      console.error('Button click error:', error);
    } finally {
      // 1.5秒后重置loading状态
      setTimeout(() => {
        setIsLoading(false);
      }, loadingTime);
    }
  };

  // 渲染icon，loading时显示loading图标
  const renderIcon = () => {
    if (isLoading) {
      return (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
      );
    }
    return icon;
  };

  return (
    <Button
      onClick={handleClick}
      disabled={disabled || isLoading}
      className={className}
      variant={variant}
      size={size}
    >
      {(icon || isLoading) && <div className="mr-2">{renderIcon()}</div>}
      {children}
    </Button>
  );
}
