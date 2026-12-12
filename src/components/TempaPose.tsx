import { tx } from '../prefs';
import type { ImgHTMLAttributes } from 'react';
import { cx } from './ui';

export type TempaPoseName =
  | 'wave'
  | 'binoculars'
  | 'checklist'
  | 'thumbs-up'
  | 'party-popper'
  | 'sleeping-nest'
  | 'head-scratch'
  | 'pointing'
  | 'chat-bubble'
  | 'money-jar'
  | 'envelope';

export interface TempaPoseProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  pose: TempaPoseName;
  size?: 'sm' | 'md' | 'lg' | 'xl' | number;
  className?: string;
}

const POSE_FILES: Record<TempaPoseName, string> = {
  wave: 'img/tempa/tempa-pose-01-wave.jpg',
  binoculars: 'img/tempa/tempa-pose-02-binoculars.jpg',
  checklist: 'img/tempa/tempa-pose-03-checklist.jpg',
  'thumbs-up': 'img/tempa/tempa-pose-04-thumbs-up.jpg',
  'party-popper': 'img/tempa/tempa-pose-05-party-popper.jpg',
  'sleeping-nest': 'img/tempa/tempa-pose-06-sleeping-nest.jpg',
  'head-scratch': 'img/tempa/tempa-pose-07-head-scratch.jpg',
  pointing: 'img/tempa/tempa-pose-08-pointing.jpg',
  'chat-bubble': 'img/tempa/tempa-pose-09-chat-bubble.jpg',
  'money-jar': 'img/tempa/tempa-pose-10-money-jar.jpg',
  envelope: 'img/tempa/tempa-pose-11-envelope.jpg',
};

const POSE_ALTS: Record<TempaPoseName, string> = {
  wave: 'Tempa waving warmly to welcome you',
  binoculars: 'Tempa looking through binoculars to find the best vendors',
  checklist: 'Tempa holding an event planning checklist',
  'thumbs-up': 'Tempa giving a cheerful thumbs up',
  'party-popper': 'Tempa celebrating with a confetti party popper',
  'sleeping-nest': 'Tempa sleeping soundly in a woven nest',
  'head-scratch': 'Tempa scratching its head in friendly confusion',
  pointing: 'Tempa pointing confidently with helpful tips',
  'chat-bubble': 'Tempa ready to chat and help with your inquiry',
  'money-jar': 'Tempa guarding your event savings jar',
  envelope: 'Tempa delivering a special wedding invitation card',
};

const SIZE_CLASSES = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-36 h-36',
  xl: 'w-48 h-48',
};

export function TempaPose({ pose, size = 'md', alt, className, style, ...rest }: TempaPoseProps) {
  const src = POSE_FILES[pose] || POSE_FILES.wave;
  const defaultAlt = POSE_ALTS[pose] || 'Tempa mascot';
  const sizeClass = typeof size === 'string' ? SIZE_CLASSES[size] : undefined;
  const inlineSize = typeof size === 'number' ? { width: size, height: size } : undefined;

  return (
    <img
      src={src}
      alt={alt || tx(defaultAlt)}
      loading="lazy"
      className={cx(
        'object-contain rounded-2xl bg-kertas select-none pointer-events-none',
        sizeClass,
        className
      )}
      style={{ ...inlineSize, ...style }}
      {...rest}
    />
  );
}
