export const CATEGORIES = [
  { slug: "home", name: "Home Services & Repairs", icon: "Home", hue: "from-emerald-500 to-teal-500", keywords: ["Home Services", "Repairs", "Maintenance", "Cleaning", "Laundry", "Solar", "Generators", "Power"] },
  { slug: "tech", name: "Technology & IT", icon: "Code2", hue: "from-violet-500 to-indigo-500", keywords: ["Development", "Software", "IT", "Tech Support", "Web", "Apps", "Data"] },
  { slug: "fashion", name: "Fashion & Design", icon: "Shirt", hue: "from-fuchsia-500 to-pink-500", keywords: ["Fashion", "Tailoring", "Clothing", "Design", "Graphic Design", "Branding", "Logo"] },
  { slug: "beauty", name: "Beauty & Wellness", icon: "Sparkles", hue: "from-pink-500 to-rose-500", keywords: ["Beauty", "Hair", "Makeup", "Nails", "Health", "Wellness", "Fitness", "Spa"] },
  { slug: "events", name: "Events & Hospitality", icon: "PartyPopper", hue: "from-orange-500 to-amber-500", keywords: ["Events", "Party", "Wedding", "Hospitality", "Accommodation", "Rentals"] },
  { slug: "food", name: "Food & Catering", icon: "ChefHat", hue: "from-red-500 to-orange-500", keywords: ["Food", "Catering", "Chef", "Cooking", "Baking", "Cakes"] },
  { slug: "creative", name: "Media, Music & Writing", icon: "Camera", hue: "from-purple-500 to-fuchsia-500", keywords: ["Photo", "Video", "Music", "Audio", "Writing", "Translation", "Media"] },
  { slug: "business", name: "Business, Finance & Marketing", icon: "Briefcase", hue: "from-lime-500 to-green-600", keywords: ["Business", "Finance", "Accounting", "Marketing", "Sales"] },
  { slug: "education", name: "Education & Training", icon: "GraduationCap", hue: "from-sky-500 to-blue-500", keywords: ["Tutoring", "Lessons", "Teaching", "Exam Prep"] },
  { slug: "auto", name: "Automotive & Logistics", icon: "Car", hue: "from-blue-600 to-cyan-500", keywords: ["Auto", "Mechanics", "Cars", "Delivery", "Logistics", "Moving"] },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

/**
 * The old, finer categories and the group each now belongs to. Profiles, services, jobs and
 * links saved before the regroup still carry these slugs, so every read goes through
 * `normalizeCategory`. `scripts/migrate-categories.mts` rewrites the stored data.
 */
export const LEGACY_CATEGORIES: Record<string, CategorySlug> = {
  home: "home",
  cleaning: "home",
  repairs: "home",
  power: "home",
  development: "tech",
  design: "fashion",
  photo: "creative",
  music: "creative",
  writing: "creative",
  business: "business",
  marketing: "business",
  tutoring: "education",
  fashion: "fashion",
  wellness: "beauty",
  events: "events",
  food: "food",
  hospitality: "events",
  rentals: "events",
  auto: "auto",
  logistics: "auto",
};

export const isCategory = (slug: string): slug is CategorySlug =>
  CATEGORIES.some((c) => c.slug === slug);

/** The current category for a slug, mapping old slugs to their new group. Unknown slugs pass through. */
export const normalizeCategory = (slug: string | undefined | null): string => {
  const s = slug ?? "";
  return isCategory(s) ? s : LEGACY_CATEGORIES[s] ?? s;
};

export const categoryName = (slug: string) => {
  const s = normalizeCategory(slug);
  return CATEGORIES.find((c) => c.slug === s)?.name ?? slug;
};

export const SKILL_LEVELS = ["Beginner", "Intermediate", "Expert"] as const;

export const REQUEST_STATUSES = ["pending", "accepted", "declined", "completed", "cancelled"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
