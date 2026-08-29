"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Star, Zap, Clock, Shield, CheckCircle, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/ui/star-rating";
import { useCartStore } from "@/stores/cart-store";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ItemDetailDto } from "@/lib/api/catalog";
import { format, addDays } from "date-fns";

interface Props { item: ItemDetailDto; }

export function ItemDetailClient({ item }: Props) {
  const router = useRouter();
  const [activePhoto, setActivePhoto] = useState(0);
  const [specsOpen, setSpecsOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const { addItem, setDates } = useCartStore();

  const photos = item.photos.sort((a, b) => a.displayOrder - b.displayOrder);
  const days = startDate && endDate
    ? Math.max(1, Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000))
    : 0;
  const subtotal = days * item.dailyRate;
  const platformFee = Math.round(subtotal * 0.15 * 100) / 100;
  const total = subtotal + item.depositAmount + platformFee;

  const handleReserve = () => {
    if (!startDate || !endDate) {
      toast.error("Please select rental dates");
      return;
    }
    addItem({
      itemId: item.id,
      title: item.title,
      dailyRate: item.dailyRate,
      depositAmount: item.depositAmount,
      supplierId: item.supplierId,
      cityId: item.cityId,
      primaryPhotoUrl: photos[0]?.url ?? null,
    });
    setDates(startDate, endDate);
    router.push("/checkout");
  };

  const specs = item.specs ? (() => { try { return JSON.parse(item.specs!); } catch { return null; } })() : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
      {/* Breadcrumb */}
      <nav className="text-sm text-neutral-400 mb-6 flex items-center gap-2">
        <a href="/browse" className="hover:text-primary-600 transition-colors">Browse</a>
        <span>/</span>
        <span className="text-neutral-600">{item.categoryName}</span>
        <span>/</span>
        <span className="text-neutral-900 font-medium truncate max-w-xs">{item.title}</span>
      </nav>

      <div className="lg:grid lg:grid-cols-[1fr_380px] lg:gap-12">
        {/* Left column */}
        <div>
          {/* Photo gallery */}
          <div className="rounded-2xl overflow-hidden bg-neutral-100">
            {/* Main photo */}
            <div className="relative aspect-[16/10]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePhoto}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="absolute inset-0"
                >
                  {photos[activePhoto] ? (
                    <Image src={photos[activePhoto].url} alt={item.title} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100">
                      <span className="text-8xl">📦</span>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
              {item.bookingType === "instant" && (
                <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-amber-500 text-white text-sm font-semibold px-3 py-1.5 rounded-full shadow-lg">
                  <Zap className="w-3.5 h-3.5" /> Instant booking
                </div>
              )}
            </div>
            {/* Thumbnails */}
            {photos.length > 1 && (
              <div className="flex gap-2 p-3 bg-white border-t border-neutral-100">
                {photos.map((photo, i) => (
                  <button
                    key={photo.id}
                    onClick={() => setActivePhoto(i)}
                    className={`relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 ring-2 transition-all ${
                      i === activePhoto ? "ring-primary-600" : "ring-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <Image src={photo.url} alt="" fill className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title + meta */}
          <div className="mt-8">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-3xl font-display font-bold text-neutral-900">{item.title}</h1>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-neutral-500">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary-500" />
                <span>{item.cityName}</span>
              </div>
              <span>•</span>
              <span>{item.categoryName}</span>
              {item.avgRating && (
                <>
                  <span>•</span>
                  <StarRating rating={item.avgRating} count={item.reviewCount} />
                </>
              )}
            </div>
          </div>

          {/* Trust badges */}
          <div className="mt-6 flex flex-wrap gap-3">
            {[
              { icon: Shield, text: "Secure deposit" },
              { icon: Clock, text: `${item.bufferDays}d buffer between bookings` },
              { icon: CheckCircle, text: item.bookingType === "instant" ? "Instant confirmation" : "Request required" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2 bg-primary-50 text-primary-700 text-xs font-medium px-3 py-2 rounded-full">
                <Icon className="w-3.5 h-3.5" />
                {text}
              </div>
            ))}
          </div>

          {/* Description */}
          <div className="mt-8 prose prose-neutral max-w-none">
            <h2 className="text-lg font-display font-semibold text-neutral-900 mb-3">About this item</h2>
            <p className="text-neutral-600 leading-relaxed">{item.description}</p>
          </div>

          {/* Specs accordion */}
          {specs && (
            <div className="mt-8 border border-neutral-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setSpecsOpen(!specsOpen)}
                className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-neutral-50 transition-colors"
              >
                <span className="font-display font-semibold text-neutral-900">Technical specs</span>
                {specsOpen ? <ChevronUp className="w-4 h-4 text-neutral-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
              </button>
              <AnimatePresence>
                {specsOpen && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: "auto" }}
                    exit={{ height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 grid grid-cols-2 gap-3 border-t border-neutral-100">
                      {Object.entries(specs).map(([key, value]) => (
                        <div key={key} className="bg-neutral-50 rounded-lg px-4 py-3">
                          <p className="text-xs text-neutral-400 uppercase tracking-wide capitalize">{key.replace(/_/g, " ")}</p>
                          <p className="mt-0.5 text-sm font-medium text-neutral-800">
                            {Array.isArray(value) ? (value as string[]).join(", ") : String(value)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Supplier card */}
          <div className="mt-8 border border-neutral-200 rounded-2xl p-6">
            <h2 className="text-lg font-display font-semibold text-neutral-900 mb-4">Supplied by</h2>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold text-lg">
                {(item.supplierBusinessName ?? "S")[0].toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-neutral-900">{item.supplierBusinessName ?? "Local Supplier"}</p>
                {item.supplierVerificationLevel && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <CheckCircle className="w-3.5 h-3.5 text-primary-600" />
                    <span className="text-xs text-primary-600 capitalize font-medium">{item.supplierVerificationLevel} verified</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Booking panel */}
        <div className="mt-10 lg:mt-0">
          <div className="sticky top-24 bg-white border border-neutral-200 rounded-2xl p-6 shadow-elevated">
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-3xl font-display font-bold text-primary-700">${item.dailyRate.toFixed(0)}</span>
              <span className="text-neutral-400">/day</span>
            </div>

            {/* Date inputs */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-xs font-medium text-neutral-500 uppercase tracking-wide block mb-1.5">Check-in</label>
                <input
                  type="date"
                  value={startDate}
                  min={format(addDays(new Date(), 1), "yyyy-MM-dd")}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full h-11 px-3 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-500 uppercase tracking-wide block mb-1.5">Check-out</label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || format(addDays(new Date(), 2), "yyyy-MM-dd")}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full h-11 px-3 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                />
              </div>
            </div>

            {/* Price breakdown */}
            {days > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 space-y-2.5 py-4 border-t border-b border-neutral-100"
              >
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-600">${item.dailyRate.toFixed(0)} × {days} day{days !== 1 ? "s" : ""}</span>
                  <span className="font-medium">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-600">Refundable deposit</span>
                  <span className="font-medium">${item.depositAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-600">Service fee</span>
                  <span className="font-medium">${platformFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-display font-bold text-neutral-900 pt-2 border-t border-neutral-100">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </motion.div>
            )}

            <Button
              onClick={handleReserve}
              className="w-full h-12 bg-accent-600 hover:bg-accent-700 text-white font-semibold rounded-xl text-base transition-all"
            >
              {days > 0 ? `Reserve for $${total.toFixed(2)}` : "Select dates to reserve"}
            </Button>

            <p className="mt-3 text-center text-xs text-neutral-400">
              You won&apos;t be charged yet. Payment at checkout.
            </p>
          </div>
        </div>
      </div>

      {/* Mobile sticky bottom bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-neutral-200 px-4 py-4 flex items-center justify-between z-40 safe-area-inset-bottom">
        <div>
          <span className="text-xl font-display font-bold text-primary-700">${item.dailyRate.toFixed(0)}</span>
          <span className="text-neutral-400 text-sm">/day</span>
          {days > 0 && <p className="text-xs text-neutral-500">${total.toFixed(2)} total</p>}
        </div>
        <Button
          onClick={handleReserve}
          className="bg-accent-600 hover:bg-accent-700 text-white px-8 h-11 rounded-xl font-semibold"
        >
          Reserve
        </Button>
      </div>
    </div>
  );
}
