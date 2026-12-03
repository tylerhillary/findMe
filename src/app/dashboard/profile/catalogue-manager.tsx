"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Loader2, ShoppingBag, Trash2, X } from "lucide-react";
import { addCatalogueItemAction, deleteCatalogueItemAction } from "@/app/actions";
import { MAX_CATALOGUE_ITEMS } from "@/lib/work-limits";
import { shrink } from "@/lib/shrink-image";
import { FieldError, Input, Label, btn, cn, formatMoney } from "@/components/ui";

type Item = { id: string; url: string; name: string; price: number; description: string };

/** The pro's catalogue: goods they sell, each with a photo, name and price. Shown on their public profile. */
export function CatalogueManager({ items }: { items: Item[] }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const room = MAX_CATALOGUE_ITEMS - items.length;

  async function pick(file: File | undefined) {
    if (!file) return;
    setErrors((e) => ({ ...e, photo: "" }));
    if (!file.type.startsWith("image/")) return setErrors((e) => ({ ...e, photo: "Choose a photo (JPEG or PNG)." }));
    setBusy("Preparing photo…");
    try {
      setPhoto(await shrink(file));
    } catch {
      setErrors((e) => ({ ...e, photo: "That photo couldn't be read. Try a different one." }));
    }
    setBusy(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function save() {
    setError("");
    const e: Record<string, string> = {};
    if (!photo) e.photo = "Add a photo of the item.";
    if (name.trim().length < 2) e.name = "Give the item a name.";
    const amount = Number(price.replace(/[^\d.]/g, ""));
    if (!amount || amount <= 0) e.price = "Enter a price in naira.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy("Saving…");
    const res = await addCatalogueItemAction({ image: photo!, name, price: amount, description });
    setBusy(null);
    if (res.fieldErrors) return setErrors(res.fieldErrors);
    if (res.error) return setError(res.error);
    setPhoto(null);
    setName("");
    setPrice("");
    setDescription("");
  }

  return (
    <section id="catalogue" className="card scroll-mt-24 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-bold"><ShoppingBag className="size-5 text-brand-600" /> Your catalogue</p>
        <span className="text-xs font-semibold tabular-nums text-muted">{items.length}/{MAX_CATALOGUE_ITEMS}</span>
      </div>
      <p className="mt-1 text-sm text-muted">List the goods you sell with a photo, name and price. Clients can order them straight from your profile.</p>

      {items.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {items.map((it) => (
            <li key={it.id} className="group relative overflow-hidden rounded-xl border border-line bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.url} alt={it.name} loading="lazy" className="aspect-square w-full bg-zinc-100 object-cover" />
              <div className="px-2 py-1.5">
                <p className="truncate text-xs font-semibold">{it.name}</p>
                <p className="text-sm font-extrabold">{formatMoney(it.price)}</p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${it.name}`}
                disabled={busy !== null}
                onClick={() =>
                  start(async () => {
                    setBusy("Removing…");
                    const res = await deleteCatalogueItemAction(it.id);
                    if (res.error) setError(res.error);
                    setBusy(null);
                  })
                }
                className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-white/90 text-red-600 shadow-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {room > 0 ? (
        <div className="mt-4 space-y-3 rounded-xl bg-zinc-50 p-3">
          <p className="text-sm font-semibold">Add an item</p>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {photo ? (
            <div className="relative w-28">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="New item" className="aspect-square w-28 rounded-xl object-cover" />
              <button type="button" aria-label="Remove photo" onClick={() => setPhoto(null)} className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-white text-ink shadow">
                <X className="size-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => fileInput.current?.click()}
              className="grid aspect-square w-28 place-items-center rounded-xl border-2 border-dashed border-line bg-white text-muted transition hover:border-brand-300 hover:text-brand-600"
            >
              <span className="flex flex-col items-center gap-1 text-xs font-medium"><ImagePlus className="size-5" /> Photo</span>
            </button>
          )}
          <FieldError msg={errors.photo} />
          <div>
            <Label htmlFor="item-name">Name</Label>
            <Input id="item-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. Ankara gown, size 12" aria-invalid={!!errors.name} />
            <FieldError msg={errors.name} />
          </div>
          <div>
            <Label htmlFor="item-price">Price (₦)</Label>
            <Input id="item-price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 25000" aria-invalid={!!errors.price} />
            <FieldError msg={errors.price} />
          </div>
          <div>
            <Label htmlFor="item-desc" hint="Optional">Details</Label>
            <Input id="item-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} placeholder="Size, colour, what's included…" />
          </div>
          <button type="button" disabled={busy !== null} onClick={save} className={cn(btn("primary", "md"), "w-full")}>
            {busy ? <><Loader2 className="size-4 animate-spin" /> {busy}</> : "Add to catalogue"}
          </button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-muted">You&apos;re listing the most items allowed ({MAX_CATALOGUE_ITEMS}). Remove one to add another.</p>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </section>
  );
}
