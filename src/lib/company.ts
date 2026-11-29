/**
 * findMe's official email: customer service, complaints and verification. Every admin and sign-up
 * email goes here, every email findMe sends has it as the reply-to, and the site shows it as the
 * address to write to.
 */
export const SUPPORT_EMAIL = "findmenigeria360@gmail.com";
export const supportMailto = (subject?: string) => `mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
