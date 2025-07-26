declare module 'react-split-flap-effect' {
  import { ComponentType } from 'react';

  export interface FlapDisplayProps {
    chars?: string;
    length?: number;
    value?: string;
    speed?: number;
    characterSet?: string;
    background?: string;
    color?: string;
    width?: number;
    height?: number;
    perspective?: number;
    borderRadius?: number;
    spacing?: number;
    className?: string;
    style?: React.CSSProperties;
    padChar?: string;
    padMode?: 'auto' | 'start' | 'end';
    timing?: number;
    hinge?: boolean;
  }

  export const FlapDisplay: ComponentType<FlapDisplayProps>;
} 