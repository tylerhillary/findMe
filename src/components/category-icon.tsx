import { Briefcase, Car, Code2, GraduationCap, Home, Palette, PartyPopper, Scissors, type LucideProps } from "lucide-react";
import { CATEGORIES, normalizeCategory } from "@/lib/categories";

const ICONS = { Briefcase, Car, Code2, GraduationCap, Home, Palette, PartyPopper, Scissors };

export function CategoryIcon({ slug, ...props }: { slug: string } & LucideProps) {
  const s = normalizeCategory(slug);
  const cat = CATEGORIES.find((c) => c.slug === s);
  const Icon = cat ? ICONS[cat.icon] : Briefcase;
  return <Icon {...props} />;
}
