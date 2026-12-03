import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/firebase-admin";
import { getProviderProfile } from "@/lib/queries";
import { publicName } from "@/lib/names";
import { formatNgPhone } from "@/lib/phone";
import { formatMoney } from "@/components/ui";
import type { JobDoc, UserDoc } from "@/lib/schema";
import { RequestForm, type PickedPro } from "./request-form";
import { placeOf } from "@/lib/lgas";
import { normalizeCategory } from "@/lib/categories";
import { getCatalogueItem } from "@/lib/catalogue";
import { FarAwayCheck } from "@/components/far-away-check";
import { shownName } from "@/lib/names";

export const metadata: Metadata = { title: "Request a service" };

export default function RequestPage({ searchParams }: PageProps<"/request">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Suspense fallback={<div className="skeleton h-[600px] rounded-3xl" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/request">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const proId = one(sp.pro).slice(0, 128);
  const serviceId = one(sp.service).slice(0, 128);
  const itemId = one(sp.item).slice(0, 128);
  const againId = one(sp.again).slice(0, 128);
  const query = new URLSearchParams(Object.entries({ pro: proId, service: serviceId, item: itemId, again: againId }).filter(([, v]) => v)).toString();
  // Anyone can browse pros, but booking needs an account: visitors fill in the sign-up form
  // first, then come straight back here with the same pro picked.
  const user = await getCurrentUser();
  if (!user) redirect(`/register?role=client&next=${encodeURIComponent(`/request${query ? `?${query}` : ""}`)}`);

  // "Book again": start from one of the client's own completed jobs, with the same pro.
  const again = againId && !againId.includes("/")
    ? await db().collection("jobs").doc(againId).get().then((s) => s.data() as JobDoc | undefined)
    : undefined;
  const repeat = again && again.clientId === user.id && again.status === "completed" && again.proId ? again : undefined;
  const pickId = repeat?.proId ?? proId;

  const [me, pro] = await Promise.all([
    db().collection("users").doc(user.id).get().then((s) => s.data() as UserDoc | undefined),
    pickId ? getProviderProfile(pickId) : Promise.resolve(null),
  ]);
  const service = pro?.services.find((s) => s.id === serviceId);
  // Ordering something from the pro's catalogue.
  const item = pro && itemId && !service ? await getCatalogueItem(pro.id, itemId) : null;
  const picked: PickedPro | null = pro
    ? {
        id: pro.id,
        name: publicName(pro),
        avatar: pro.avatar,
        headline: pro.headline,
        category: pro.category,
        rating: pro.rating,
        reviewCount: pro.reviewCount,
        // The pro's listed price, shown on the request form.
        price: service ? service.price : item ? item.price : pro.hourlyRate || pro.startingPrice || 0,
        unit: service ? (service.priceUnit === "hour" ? "hour" : "job") : item ? "item" : pro.rateUnit,
        serviceTitle: service?.title ?? (item ? `Order: ${item.name}` : repeat?.title ?? ""),
      }
    : null;

  // Where the job is: the earlier job's place for "Book again", otherwise the client's own.
  const from = repeat ?? me;
  const place = from ? placeOf(from) : { state: null, lga: null };

  return (
    <>
    {pro && !repeat && <FarAwayCheck pro={{ id: pro.id, name: shownName(pro), category: pro.category, state: pro.state, lga: pro.lga }} />}
    <RequestForm
      pro={picked}
      againOf={repeat && pro ? againId : undefined}
      defaults={{
        phone: me?.phone ? formatNgPhone(me.phone).replace(/^\+234 /, "") : "",
        place: {
          state: place.state ?? "",
          lga: place.lga ?? "",
          street: from?.street ?? "",
          landmark: from?.landmark ?? "",
        },
        category: normalizeCategory(repeat?.category ?? picked?.category),
        details: repeat?.details ?? (item ? `I'd like to order "${item.name}" (${formatMoney(item.price)}) from your catalogue.${item.description ? ` ${item.description}` : ""}` : ""),
        requirements: repeat?.requirements?.join("\n") ?? "",
      }}
    />
    </>
  );
}
