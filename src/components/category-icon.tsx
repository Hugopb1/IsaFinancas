'use client';

import {
  Briefcase,
  Car,
  CircleEllipsis,
  HeartPulse,
  Home,
  Laptop,
  Repeat,
  Sparkles,
  TrendingUp,
  Utensils,
} from 'lucide-react';

interface CategoryIconProps {
  icon: string;
  className?: string;
}

export function CategoryIcon({ icon, className = 'h-4 w-4' }: CategoryIconProps) {
  switch (icon) {
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'trending-up':
      return <TrendingUp className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'repeat':
      return <Repeat className={className} />;
    default:
      return <CircleEllipsis className={className} />;
  }
}
