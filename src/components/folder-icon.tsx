import {
  BookOpen,
  Car,
  Film,
  Folder,
  Gamepad2,
  Gift,
  Globe,
  Heart,
  Home,
  Music,
  Plane,
  ShoppingBag,
  Star,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export const FOLDER_ICONS: Record<string, LucideIcon> = {
  film: Film,
  music: Music,
  "gamepad-2": Gamepad2,
  globe: Globe,
  "shopping-bag": ShoppingBag,
  star: Star,
  home: Home,
  car: Car,
  plane: Plane,
  book: BookOpen,
  gift: Gift,
  heart: Heart,
  food: Utensils,
};

export function FolderIcon({ name, size = 16 }: { name: string | null; size?: number }) {
  const Icon = (name && FOLDER_ICONS[name]) || Folder;
  return <Icon size={size} />;
}
