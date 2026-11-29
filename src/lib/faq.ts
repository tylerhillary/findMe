import { FINDME_FEE_LABEL, MIN_JOB_PRICE } from "./fees";
import { GUARANTEE_DAYS } from "./guarantee";
import { SUPPORT_EMAIL } from "./company";

/**
 * What the findMe chatbot knows. Each answer has the questions people ask in their own words
 * (`ask`), and an optional link. Keep answers short, plain and true to how findMe works today.
 */
export type Faq = { id: string; q: string; a: string; ask: string[]; link?: { href: string; label: string } };

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export const FAQS: Faq[] = [
  {
    id: "how",
    q: "How does findMe work?",
    a: "Tell findMe what you need. We send you one clear price, you pay findMe, and we send a checked pro to you. We only pay the pro after you confirm the job is done.",
    ask: ["how does it work", "how do i use findme", "what is findme", "how to hire", "how do i book", "how to get a pro", "process", "steps"],
    link: { href: "/#how", label: "How it works" },
  },
  {
    id: "book",
    q: "How do I book a pro?",
    a: "Search for what you need, open a pro's profile and tap \"Request\". If you're new you'll create a free account first, then fill in the job details and requirements. findMe replies with a price.",
    ask: ["book", "hire someone", "request a service", "book a pro", "get someone", "how do i request", "find a plumber", "hire"],
    link: { href: "/search", label: "Find talent" },
  },
  {
    id: "fees",
    q: "How much does findMe charge?",
    a: `It's free to sign up and to list your services. findMe keeps ${FINDME_FEE_LABEL} of each job, which is already inside the price the client pays. The smallest job is ${naira(MIN_JOB_PRICE)}.`,
    ask: ["fee", "fees", "commission", "charge", "how much", "cost", "price", "percentage", "pricing", "is it free", "subscription"],
    link: { href: "/#pricing", label: "Pricing" },
  },
  {
    id: "pay",
    q: "How do I pay, and is my money safe?",
    a: "You pay findMe, never the pro directly, by card or transfer through Paystack, or by bank transfer to findMe. We hold the money and only pay the pro after you confirm the job was done properly.",
    ask: ["pay", "payment", "paystack", "transfer", "card", "is my money safe", "escrow", "how to pay", "bank"],
  },
  {
    id: "guarantee",
    q: "What is the findMe Guarantee?",
    a: `After the pro says the job is done, you have ${GUARANTEE_DAYS} days to tap "Report a problem". findMe investigates against the requirements you agreed. If the pro is at fault they fix it for free, otherwise you get a refund. If the problem was caused by the client, it isn't covered.`,
    ask: ["guarantee", "bad job", "not done well", "spoilt", "poor work", "complain about pro", "report a problem", "unhappy", "not satisfied", "redo"],
    link: { href: "/terms#guarantee", label: "Guarantee terms" },
  },
  {
    id: "refund",
    q: "How do refunds work?",
    a: "If a job is cancelled after you paid, or a guarantee claim ends in a refund, findMe sends your money back: to your card through Paystack, or to your bank account if you paid by transfer.",
    ask: ["refund", "money back", "cancel", "cancelled", "return my money", "chargeback"],
  },
  {
    id: "requirements",
    q: "What are job requirements?",
    a: "When you request a job, you list what must be done for it to count as finished. findMe agrees that list with you before you pay, the pro ticks each item off, and if anything goes wrong it's what we check the work against.",
    ask: ["requirements", "what must be done", "agreed", "checklist", "scope", "terms of the job"],
  },
  {
    id: "contact-pro",
    q: "Can I call the pro directly?",
    a: "findMe arranges every job, so numbers aren't shown publicly. Once findMe assigns a pro to your paid job, the pro gets your number and calls you to arrange it.",
    ask: ["call the pro", "pro number", "phone number of pro", "contact pro", "whatsapp the pro", "talk to the pro"],
  },
  {
    id: "become-pro",
    q: "How do I offer my services?",
    a: "Create a free account and choose \"I want to offer my skills\", or switch to Working in your dashboard. Add your category, skills, where you work, a bio and photos of your work. findMe then sends you jobs that match.",
    ask: ["become a pro", "offer my skills", "list my services", "register as pro", "get jobs", "work with findme", "join as professional", "sell my service"],
    link: { href: "/register?role=provider", label: "Offer your skills" },
  },
  {
    id: "pro-paid",
    q: "When do pros get paid?",
    a: `As soon as the client confirms the job is done (or ${GUARANTEE_DAYS} days after you mark it done, if they don't reply), findMe pays your share into the bank account in your profile.`,
    ask: ["when do i get paid", "payout", "pro payment", "my money", "withdraw", "get paid", "bank details"],
  },
  {
    id: "verify-phone",
    q: "How do I verify my phone number?",
    a: "Your dashboard shows a 4-digit code. Send it to findMe on WhatsApp from your number, or wait for our call and read the code to us. Verified pros get the Phone verified badge.",
    ask: ["verify", "verification", "verify my number", "phone verified", "badge", "call code", "otp", "verified"],
  },
  {
    id: "verify-id",
    q: "How does ID verification work?",
    a: "Pros can add their NIN for an ID verified badge, which also lifts them in search. Your NIN is checked with NIMC and never shown to anyone.",
    ask: ["nin", "id verification", "identity", "id verified", "national id"],
  },
  {
    id: "safety",
    q: "How do I stay safe?",
    a: "Only pay through findMe, never directly to a pro. findMe will never ask for your password, OTP or bank PIN. If anyone asks you to pay off findMe, report them from their profile or the chat.",
    ask: ["scam", "safe", "safety", "fraud", "report", "suspicious", "fake", "pay outside"],
    link: { href: "/contact", label: "Report a problem" },
  },
  {
    id: "location",
    q: "Where does findMe work?",
    a: "findMe works across Nigeria. We show you pros in your city or town first, then the rest of your state. Pros further away may take longer or cost more to come to you.",
    ask: ["location", "where", "my area", "near me", "which states", "lagos", "abuja", "port harcourt", "outside my area"],
  },
  {
    id: "password",
    q: "I can't sign in",
    a: "Use \"Forgot password\" on the sign-in page to get a reset link by email. If you no longer have that email, use account recovery and findMe will confirm it's you by phone.",
    ask: ["forgot password", "can't sign in", "cannot login", "reset password", "locked out", "lost account", "login problem"],
    link: { href: "/forgot-password", label: "Reset password" },
  },
  {
    id: "delete",
    q: "How do I change or delete my account?",
    a: "Go to Account settings in your dashboard to change your email, phone or password, or to delete your account.",
    ask: ["delete account", "close account", "change email", "change phone", "settings", "remove my account"],
    link: { href: "/dashboard/settings", label: "Account settings" },
  },
  {
    id: "contact",
    q: "How do I contact findMe?",
    a: `Email ${SUPPORT_EMAIL}, use the Contact page, or tap "Talk to an agent" below and someone from the findMe team will reply here.`,
    ask: ["contact", "customer service", "support", "email", "phone number of findme", "complaint", "help"],
    link: { href: "/contact", label: "Contact page" },
  },
];

/** Questions shown as tappable chips when the chat opens. */
export const STARTERS = ["how", "fees", "guarantee", "pay", "become-pro"].map((id) => FAQS.find((f) => f.id === id)!);

const STOP = new Set(["a", "an", "the", "i", "my", "me", "is", "it", "to", "do", "does", "can", "how", "what", "on", "for", "of", "in", "and", "you", "your", "are", "with", "be", "please", "pls", "abeg", "this", "that", "there", "am"]);
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9₦ ]+/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w));

/** Same word, allowing small typos and plurals ("refnd", "fees"/"fee"). */
function near(a: string, b: string) {
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let diff = 0;
  for (let i = 0, j = 0; i < a.length && j < b.length; i++, j++) {
    if (a[i] !== b[j]) {
      if (++diff > 1) return false;
      if (a.length > b.length) j--;
      else if (b.length > a.length) i--;
    }
  }
  return true;
}

/** Wants a person, not the bot. */
export const wantsAgent = (text: string) => /\b(agent|human|person|someone real|customer (care|service)|talk to (you|someone|a person)|speak to)\b/i.test(text);

/**
 * The FAQ that best answers a question, or null when nothing is close enough (then the chat
 * offers an agent). Matches whole phrases first, then shared words.
 */
export function answer(question: string): Faq | null {
  const text = ` ${question.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ")} `;
  const qw = words(question);
  if (!qw.length) return null;
  let best: { f: Faq; score: number } | null = null;
  for (const f of FAQS) {
    let score = 0;
    for (const phrase of f.ask) {
      if (text.includes(` ${phrase} `)) score = Math.max(score, 4 + phrase.split(" ").length);
      const pw = words(phrase);
      const hits = pw.filter((w) => qw.some((x) => near(x, w))).length;
      if (pw.length && hits === pw.length) score = Math.max(score, 2 + hits);
      else if (hits) score = Math.max(score, hits * 1.2);
    }
    const qHits = words(f.q).filter((w) => qw.some((x) => near(x, w))).length;
    score += qHits * 0.6;
    if (!best || score > best.score) best = { f, score };
  }
  return best && best.score >= 2.4 ? best.f : null;
}
