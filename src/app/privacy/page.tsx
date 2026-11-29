import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SUPPORT_EMAIL, supportMailto } from "@/lib/company";

export const metadata: Metadata = { title: "Privacy Policy", description: "How findMe collects, uses and protects your personal data." };

// Plain-English starting point written for the Nigeria Data Protection Act 2023.
// Have it reviewed by a Nigerian lawyer and add your registered business details before launch.
export default function PrivacyPage() {
  const mail = (
    <a href={supportMailto("Privacy request")} className="break-all">
      {SUPPORT_EMAIL}
    </a>
  );
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="29 November 2026"
      intro={
        <p>
          findMe is brought to you by Radius Technology (&ldquo;we&rdquo;, &ldquo;us&rdquo;), which is responsible for your personal data on findMe.
          findMe connects people who need things done with skilled professionals across Nigeria, and arranges each job itself. This policy explains what personal data we
          collect, why, who can see it, and the rights you have under the Nigeria Data Protection Act 2023 (NDPA). Questions? Email {mail}.
        </p>
      }
      sections={[
        {
          id: "what",
          title: "What we collect",
          body: (
            <ul>
              <li><strong>Account details:</strong> your name, email address and password. Passwords are handled by Google Firebase Authentication; we never see or store them.</li>
              <li><strong>Phone number:</strong> the number you add, whether it&apos;s on WhatsApp, and whether findMe has verified it. To verify it we give you a 4-digit code and confirm it by phone call or WhatsApp.</li>
              <li><strong>Location:</strong> your state and city or town, and, for professionals and every job request, a street address and an optional nearest landmark.</li>
              <li><strong>Profile:</strong> photo, cover image, business name, headline, bio, category, skills, rates, availability and services (professionals).</li>
              <li><strong>Work photos (professionals):</strong> up to 5 pictures of your work. We shrink them to small, low-quality images before storing them.</li>
              <li><strong>Jobs:</strong> what you ask for, the details and requirements you write, when and where it&apos;s needed, the price, payment status, whether the job was confirmed, problems reported under the findMe Guarantee and how they were resolved, and reviews.</li>
              <li><strong>Payments and payouts:</strong> card and transfer payments are handled by Paystack; we never see or store your card details. We keep the payment reference and amount. Professionals give us the bank account findMe pays them into, which Paystack checks with the bank to confirm the account name.</li>
              <li><strong>NIN (optional):</strong> if you choose to verify your ID, your National Identification Number, used once to confirm it. See <a href="#nin">Identity checks</a>.</li>
              <li><strong>Support:</strong> messages you send through the contact form, by email, or in the help chat when you ask to talk to an agent (with your name, email and the questions you asked the chatbot).</li>
              <li><strong>Safety:</strong> reports and blocks you make, and reports made about you.</li>
              <li><strong>Searches that find nobody:</strong> the words, category and state of the search, so we know which professionals to recruit. We don&apos;t record who searched.</li>
            </ul>
          ),
        },
        {
          id: "why",
          title: "Why we use it",
          body: (
            <ul>
              <li><strong>To arrange your jobs</strong> (performance of our agreement with you): pricing requests, taking payment, choosing and sending a professional, paying professionals, and handling refunds.</li>
              <li><strong>To match people nearby:</strong> we use your state and city or town to show clients the professionals closest to them, and professionals the requests closest to them.</li>
              <li><strong>To keep findMe safe</strong> (our legitimate interest and legal obligations): verifying phone numbers, emails and IDs, preventing fraud and spam, investigating reports and Guarantee claims, and removing fake or harmful accounts.</li>
              <li><strong>To talk to you:</strong> alerts about your jobs, payments and messages, replies to your support questions, and important account emails. These emails are part of the service; you can ask us to send fewer at any time.</li>
              <li><strong>To improve findMe</strong>, using information in aggregate (for example, how many jobs are booked again).</li>
            </ul>
          ),
        },
        {
          id: "nin",
          title: "Identity checks (NIN)",
          body: (
            <>
              <p>
                Anyone on findMe can choose to verify their identity with their NIN. It&apos;s optional, and it earns an &ldquo;ID verified&rdquo; badge
                (professionals also rank higher in search). It helps protect people from fake and impersonated accounts.
              </p>
              <ul>
                <li>We send your NIN to our verification provider, <strong>Dojah</strong>, which checks it against the National Identity Management Commission (NIMC) record.</li>
                <li>We only use the result to confirm the record exists and that its name matches your findMe name. We don&apos;t keep your photo, date of birth or any other NIMC details.</li>
                <li>We <strong>never store your full NIN</strong>. We keep the last 4 digits and a one-way fingerprint so the same NIN can&apos;t back two accounts.</li>
                <li>Your NIN is never shown to anyone, including other users. Profiles only show an &ldquo;ID verified&rdquo; badge.</li>
                <li>Deleting your account deletes these records.</li>
              </ul>
            </>
          ),
        },
        {
          id: "sharing",
          title: "Who can see your information",
          body: (
            <>
              <ul>
                <li><strong>Everyone:</strong> a professional&apos;s public profile: name or business name, photo, headline, bio, city or town and state, skills, services, rates, work photos, badges, rating and reviews.</li>
                <li><strong>Professionals, before a job is theirs:</strong> an open request&apos;s title, category, city or town and state, timing and number of requirements, so they can tell findMe they can do it. Never the client&apos;s name, phone number or street address.</li>
                <li><strong>The professional findMe sends:</strong> the client&apos;s name, phone number, street address, landmark and job details, so they can do the job.</li>
                <li><strong>Clients:</strong> see the professional&apos;s first name or business name and profile, never their phone number.</li>
                <li><strong>Never public:</strong> your email address, phone number, street address and landmark, bank details, password and NIN.</li>
                <li><strong>The findMe team:</strong> staff who arrange jobs, verify numbers and answer support see what they need for that work.</li>
                <li>
                  <strong>Service providers</strong> who process data for us under contract: Vercel (website hosting), Google Firebase (sign-in and database, stored in the European
                  Union), Paystack (payments, refunds and payouts), Dojah (optional NIN checks) and our email provider (Google Gmail or Resend).
                </li>
              </ul>
              <p>We don&apos;t sell your personal data. We may disclose information if the law requires it or to protect users from fraud or harm.</p>
            </>
          ),
        },
        {
          id: "device",
          title: "Cookies and your device",
          body: (
            <ul>
              <li>A sign-in cookie keeps you signed in, and a small cookie remembers whether you&apos;re on the Hiring or Working side of your dashboard.</li>
              <li>Your browser remembers a few things on your device only, such as an open help chat and whether you dismissed a reminder.</li>
              <li>We don&apos;t use advertising or tracking cookies.</li>
            </ul>
          ),
        },
        {
          id: "retention",
          title: "How long we keep it",
          body: (
            <>
              <p>
                We keep your data while your account is open. When you delete your account, your profile, phone number, location, skills, services, work photos, payout details,
                NIN records and notifications are removed straight away.
              </p>
              <p>
                Some records stay because they&apos;re part of someone else&apos;s record or our legal obligations: jobs and their payments (kept for accounting and tax),
                conversations (shown to the other person as &ldquo;findMe user&rdquo;), reviews you wrote, support messages, and reports needed to protect the community.
              </p>
            </>
          ),
        },
        {
          id: "rights",
          title: "Your rights",
          body: (
            <>
              <p>Under the NDPA you can:</p>
              <ul>
                <li>Access and correct your data. Most of it is editable in <Link href="/dashboard/profile">Profile &amp; skills</Link>.</li>
                <li>Delete your account and data at any time in <Link href="/dashboard/settings">Account settings</Link>.</li>
                <li>Object to or restrict certain processing, withdraw consent, or ask for a copy of your data.</li>
                <li>Complain to the Nigeria Data Protection Commission (NDPC) if you believe we&apos;ve mishandled your data.</li>
              </ul>
              <p>
                To exercise any of these, email {mail} or <Link href="/contact">contact us</Link>. We&apos;ll respond within the time the law requires.
              </p>
            </>
          ),
        },
        {
          id: "security",
          title: "Security",
          body: (
            <p>
              Data travels over encrypted connections and is stored with Google Firebase. Browsers can&apos;t read our database directly: everything goes through our
              server, which checks who you are first. No system is perfectly secure, so please use a strong, unique password, and never share your password, OTPs or bank PINs
              with anyone. findMe will never ask for them.
            </p>
          ),
        },
        {
          id: "children",
          title: "Children",
          body: <p>findMe is for people aged 18 and over. We don&apos;t knowingly collect data from children; if you believe a child has an account, please tell us.</p>,
        },
        {
          id: "changes",
          title: "Changes to this policy",
          body: <p>If we make important changes, we&apos;ll update the date above and let you know in the app or by email.</p>,
        },
      ]}
    />
  );
}
