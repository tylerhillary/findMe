import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SUPPORT_EMAIL, supportMailto } from "@/lib/company";
import { FINDME_FEE_RATE, FINDME_MIN_FEE, MIN_JOB_PRICE } from "@/lib/fees";
import { GUARANTEE_DAYS } from "@/lib/guarantee";
import { MAX_WORK_PHOTOS } from "@/lib/work-limits";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export const metadata: Metadata = { title: "Terms of Service", description: "The rules for using findMe." };

// Plain-English starting point. Have it reviewed by a Nigerian lawyer and add your registered business details before launch.
export default function TermsPage() {
  const mail = (
    <a href={supportMailto()} className="break-all">
      {SUPPORT_EMAIL}
    </a>
  );
  const days = `${GUARANTEE_DAYS} days`;
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      updated="29 November 2026"
      intro={
        <p>
          These terms are the agreement between you and findMe when you use our website and services. By creating an account or using findMe, you agree to them.
          Please read them together with our <Link href="/privacy" className="font-semibold text-brand-700">Privacy Policy</Link>.
        </p>
      }
      sections={[
        {
          id: "what",
          title: "What findMe is",
          body: (
            <p>
              findMe is a service brought to you by Radius Technology (&ldquo;we&rdquo;, &ldquo;us&rdquo;). Clients tell findMe what they need, we agree a price with them, take
              their payment, and send an independent professional to do the job. Professionals are not employees or agents of findMe; they choose which jobs to accept and do
              the work themselves.
            </p>
          ),
        },
        {
          id: "accounts",
          title: "Your account",
          body: (
            <ul>
              <li>You must be 18 or older and give accurate information, including a real email address, phone number and location.</li>
              <li>findMe may verify your phone number by calling you or asking you to send a code on WhatsApp. Only verified numbers get the Phone verified badge.</li>
              <li>If you verify your ID, the NIN must be your own. Using someone else&apos;s NIN leads to removal.</li>
              <li>Keep your password secret. You&apos;re responsible for activity on your account.</li>
              <li>One person, one account. Don&apos;t impersonate anyone or create accounts for others without permission.</li>
            </ul>
          ),
        },
        {
          id: "pros",
          title: "If you offer services",
          body: (
            <ul>
              <li>Describe your skills, experience, prices and availability honestly, and write a bio that tells clients who you are.</li>
              <li>Give your real state, city or town and street address. findMe uses it to show you to clients near you.</li>
              <li>Work photos must be of your own work. Up to {MAX_WORK_PHOTOS} are shown on your profile. Don&apos;t post other people&apos;s work, people&apos;s faces without permission, or anything misleading.</li>
              <li>Telling findMe &ldquo;I can do this&rdquo; on an open request doesn&apos;t give you the job. findMe chooses who to send.</li>
              <li>Hold any licences or permits your work requires, and follow the law, including tax obligations.</li>
              <li>When findMe gives you a job, contact the client promptly, do the work to a professional standard and tick off each agreed requirement before marking it done.</li>
              <li>The bank account for your payouts must be in your own name or your business&apos;s name.</li>
            </ul>
          ),
        },
        {
          id: "clients",
          title: "If you hire",
          body: (
            <ul>
              <li>Describe the job clearly and honestly, list everything that must be done in its requirements, and treat professionals with respect.</li>
              <li>Give the correct address for the job and make sure the professional can get in at the agreed time.</li>
              <li>Pay findMe the price we agree with you. Never pay a professional directly for a job arranged through findMe.</li>
              <li>Confirm on findMe when the job is done, or report a problem if it isn&apos;t (see <Link href="#guarantee">the findMe Guarantee</Link>). If you don&apos;t answer within {days} of the professional marking it done, it&apos;s treated as confirmed.</li>
            </ul>
          ),
        },
        {
          id: "payments",
          title: "Payments and findMe's fee",
          body: (
            <ul>
              <li>Clients pay findMe for each job, by card or transfer through Paystack or by bank transfer to findMe. We hold the payment and pay the professional after the client confirms the job is done (or it&apos;s confirmed automatically after {days}).</li>
              <li>Signing up and listing your services are free. findMe keeps {Math.round(FINDME_FEE_RATE * 100)}% of the price the client pays, with a minimum of {naira(FINDME_MIN_FEE)} per job; the smallest job price is {naira(MIN_JOB_PRICE)}. The professional receives the rest and sees their exact pay on every job before they start.</li>
              <li>We pay professionals into the bank account in their profile, usually through Paystack. Delays caused by wrong bank details aren&apos;t findMe&apos;s responsibility.</li>
              <li>If a job is cancelled after you paid, or the work isn&apos;t done, email {mail} and we&apos;ll look into a refund.</li>
            </ul>
          ),
        },
        {
          id: "guarantee",
          title: "The findMe Guarantee",
          body: (
            <ul>
              <li>The guarantee covers jobs that are booked and paid for through findMe. It doesn&apos;t cover work arranged or paid for outside findMe.</li>
              <li>Every job has a list of agreed requirements. The client writes them when requesting, findMe confirms the final list with the price, and paying accepts it. The professional ticks off each requirement before marking the job done.</li>
              <li>Problems are judged against the agreed requirements. A report must say which requirement wasn&apos;t met. Work or expectations that weren&apos;t on the list aren&apos;t covered, so add anything that matters to you before you pay.</li>
              <li>When the professional marks a job done, the client has {days} to confirm it or report a problem on the job page. We hold the professional&apos;s pay during that time.</li>
              <li>When a problem is reported, the job isn&apos;t confirmed automatically and the professional isn&apos;t paid until findMe has looked into it. We may call both sides and ask for photos.</li>
              <li>If an agreed requirement wasn&apos;t met because of the professional&apos;s work, they fix or redo it at no extra cost before they&apos;re paid. If that isn&apos;t possible, findMe refunds the client the price they paid, and the professional isn&apos;t paid for the job.</li>
              <li>If the problem was caused by the client or someone else, or the work was done as agreed, the guarantee doesn&apos;t apply: the job is confirmed and the professional is paid.</li>
              <li>Once a client confirms a job is done, or the {days} pass without a report, the guarantee ends for that job.</li>
              <li>findMe&apos;s decision is final. Card refunds go back to the card or account used and can take a few working days to arrive.</li>
            </ul>
          ),
        },
        {
          id: "location",
          title: "Location and distance",
          body: (
            <ul>
              <li>findMe shows clients the professionals closest to them first, and professionals the requests closest to them. We may warn you when a professional is outside your area.</li>
              <li>A professional further away may take longer to arrive or cost more. You can still book them if they agree to the job.</li>
              <li>Street addresses and landmarks are private. Only findMe and the professional sent to the job see them.</li>
            </ul>
          ),
        },
        {
          id: "no-bypass",
          title: "Keeping jobs on findMe",
          body: (
            <>
              <p>findMe only works if jobs we arrange stay on findMe. If you&apos;re a professional, for clients findMe sends you:</p>
              <ul>
                <li>Don&apos;t give them your phone number, social media or other contact details, and hide your number when you call (dial #31# first).</li>
                <li>Don&apos;t ask them to contact you directly or to book you outside findMe, now or for 12 months after the job.</li>
                <li>Don&apos;t take payment from them for any work, whether for the findMe job or anything else they ask you to do. Tell them to request it through findMe.</li>
              </ul>
              <p>
                Clients: please book professionals you met on findMe through findMe. If a professional asks you to pay them directly or to deal with them outside findMe,
                please report it. It protects your money.
              </p>
              <p>
                Breaking these rules can lead to your account being suspended or closed, and any of your open jobs being given to someone else.
              </p>
            </>
          ),
        },
        {
          id: "conduct",
          title: "What's not allowed",
          body: (
            <ul>
              <li>Scams or fraud, including asking for money upfront under false pretences or pressuring anyone to pay outside an agreement.</li>
              <li>Harassment, threats, hate speech, or sharing someone&apos;s personal information without consent.</li>
              <li>Illegal services, fake profiles, fake reviews, or reviews in exchange for payment.</li>
              <li>Spam, scraping, or trying to access accounts or systems that aren&apos;t yours.</li>
            </ul>
          ),
        },
        {
          id: "content",
          title: "Your content",
          body: (
            <p>
              You own what you post on findMe, such as your bio, photos, work photos and reviews. You give findMe permission to show it on findMe and to use it to run and promote
              the service while it&apos;s on your profile. You confirm you have the right to post it. We may remove content that breaks these terms.
            </p>
          ),
        },
        {
          id: "support",
          title: "Help and complaints",
          body: (
            <ul>
              <li>The help chat on findMe answers common questions automatically. Its answers are general information; if anything differs from these terms, these terms apply.</li>
              <li>Ask the chat for an agent, use the <Link href="/contact">contact page</Link>, or email {mail} for complaints, refunds, verification and anything else about findMe. We usually reply within one working day.</li>
              <li>We send emails about your account and jobs, such as prices, payments and replies. They&apos;re part of the service; if you&apos;d like fewer, tell us.</li>
            </ul>
          ),
        },
        {
          id: "reviews",
          title: "Reviews and reports",
          body: (
            <p>
              Only clients whose job was completed through findMe can review it. Reviews must be honest and about your own experience. You can report anyone from their profile or a
              conversation; we review reports and may hide profiles that several people report while we investigate.
            </p>
          ),
        },
        {
          id: "suspension",
          title: "Suspension and closing accounts",
          body: (
            <p>
              We may limit, suspend or close accounts that break these terms or put others at risk, and remove content that does. You can delete your account at any time in{" "}
              <Link href="/dashboard/settings">Account settings</Link>.
            </p>
          ),
        },
        {
          id: "liability",
          title: "Our responsibility",
          body: (
            <>
              <p>
                We work hard to keep findMe safe and available, but we can&apos;t guarantee the work, conduct or identity of any user, and findMe is provided &ldquo;as is&rdquo;.
                To the extent the law allows, findMe isn&apos;t liable for losses caused by a user&apos;s own conduct, and our total liability for a job is limited to the amount
                paid to findMe for it.
              </p>
              <p>Nothing in these terms limits rights you have under Nigerian consumer protection law that can&apos;t be limited.</p>
            </>
          ),
        },
        {
          id: "law",
          title: "Law and disputes",
          body: (
            <p>
              These terms are governed by the laws of the Federal Republic of Nigeria. If you have a complaint, please email {mail} or <Link href="/contact">contact us</Link> first.
              Most issues can be resolved quickly.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes",
          body: <p>We may update these terms. If changes are significant we&apos;ll tell you in the app or by email; continuing to use findMe means you accept them.</p>,
        },
      ]}
    />
  );
}
