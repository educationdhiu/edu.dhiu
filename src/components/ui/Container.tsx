import type { ElementType, ReactNode } from 'react';

type ContainerWidth = 'narrow' | 'default' | 'wide';

const WIDTH_CLASSES: Record<ContainerWidth, string> = {
  narrow: 'max-w-3xl',
  default: 'max-w-6xl',
  wide: 'max-w-7xl',
};

interface ContainerProps {
  as?: ElementType;
  width?: ContainerWidth;
  className?: string;
  children: ReactNode;
}

export function Container({
  as: Component = 'div',
  width = 'default',
  className = '',
  children,
}: ContainerProps) {
  return (
    <Component className={`mx-auto w-full px-5 sm:px-8 lg:px-10 ${WIDTH_CLASSES[width]} ${className}`}>
      {children}
    </Component>
  );
}
