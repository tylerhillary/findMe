import { Briefcase, Camera, Car, ChefHat, Code2, GraduationCap, Home, PartyPopper, Shirt, Sparkles, type LucideProps } from "lucide-react";
import { CATEGORIES, normalizeCategory } from "@/lib/categories";

const ICONS = { Briefcase, Camera, Car, ChefHat, Code2, GraduationCap, Home, PartyPopper, Shirt, Sparkles };

export function CategoryIcon({ slug, ...props }: { slug: string } & LucideProps) {
  const s = normalizeCategory(slug);
  const cat = CATEGORIES.find((c) => c.slug === s);
  const Icon = cat ? ICONS[cat.icon] : Briefcase;
  return <Icon {...props} />;
}
