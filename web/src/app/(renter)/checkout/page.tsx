"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { CheckCircle, ArrowLeft, ArrowRight, MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/stores/cart-store";
import { createBookingDraft, confirmBooking, createPaymentIntent } from "@/lib/api/booking";
import { toast } from "sonner";
import type { BookingDraft } from "@/lib/api/booking";
import Image from "next/image";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

type Step = "review" | "payment" | "confirmation";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, rentalStart, rentalEnd, rentalDays, subtotal, clear } = useCartStore();
  const [step, setStep] = useState<Step>("review");
  const [booking, setBooking] = useState<BookingDraft | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [hotelName, setHotelName] = useState("");
  const [hotelAddress, setHotelAddress] = useState("");

  useEffect(() => {
    if (items.length === 0) router.replace("/browse");
  }, [items, router]);

  const days = rentalDays();
  const deposit = items.reduce((s, i) => s + i.depositAmount, 0);
  const fee = Math.round(subtotal() * 0.15 * 100) / 100;
  const total = subtotal() + deposit + fee;

  async function handleProceedToPayment() {
    if (!hotelName || !hotelAddress) {
      toast.error("Please enter your hotel details");
      return;
    }
    setIsCreating(true);
    try {
      const meRes = await fetch("/api/auth/me");
      const me = await meRes.json();
      if (!me.user) { router.push("/sign-in"); return; }

      const draft = await createBookingDraft({
        renterId: me.user.userId,
        supplierId: items[0].supplierId,
        cityId: items[0].cityId,
        rentalStart: rentalStart!,
        rentalEnd: rentalEnd!,
        items: items.map(i => ({ itemId: i.itemId, quantity: 1 })),
        deliveryHotelName: hotelName,
        deliveryAddress: hotelAddress,
      }, me.user.accessToken);

      // Confirm the draft before creating payment intent (required by payments service)
      await confirmBooking(draft.bookingId, me.user.accessToken);
      setBooking(draft);

      const intent = await createPaymentIntent(draft.bookingId, me.user.accessToken);
      setClientSecret(intent.clientSecret);
      setStep("payment");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setIsCreating(false);
    }
  }

  const steps: Step[] = ["review", "payment", "confirmation"];
  const stepLabels = ["Review order", "Payment", "Confirmed!"];

  if (items.length === 0) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      {/* Step indicator */}
      <div className="flex items-center justify-center gap-3 mb-10">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-3">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all ${
              step === s ? "bg-primary-700 text-white" :
              steps.indexOf(step) > i ? "bg-primary-100 text-primary-700" :
              "bg-neutral-100 text-neutral-400"
            }`}>{i + 1}</div>
            <span className={`text-sm font-medium hidden sm:block ${step === s ? "text-neutral-900" : "text-neutral-400"}`}>
              {stepLabels[i]}
            </span>
            {i < steps.length - 1 && <div className={`w-8 h-0.5 ${steps.indexOf(step) > i ? "bg-primary-300" : "bg-neutral-200"}`} />}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Review */}
        {step === "review" && (
          <motion.div key="review" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h1 className="text-2xl font-display font-bold text-neutral-900 mb-8">Review your order</h1>

            {/* Items */}
            <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden mb-6">
              {items.map((item, i) => (
                <div key={item.itemId} className={`flex items-center gap-4 p-5 ${i > 0 ? "border-t border-neutral-100" : ""}`}>
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-neutral-100 flex-shrink-0">
                    {item.primaryPhotoUrl ? (
                      <Image src={item.primaryPhotoUrl} alt={item.title} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-neutral-900 truncate">{item.title}</p>
                    <p className="text-sm text-neutral-500 mt-0.5">${item.dailyRate}/day × {days} days</p>
                  </div>
                  <p className="font-semibold text-neutral-900">${(item.dailyRate * days).toFixed(2)}</p>
                </div>
              ))}
            </div>

            {/* Rental dates */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 mb-6">
              <h3 className="font-display font-semibold text-neutral-900 mb-3">Rental period</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-neutral-400">Check-in</p><p className="font-semibold mt-1">{rentalStart}</p></div>
                <div><p className="text-neutral-400">Check-out</p><p className="font-semibold mt-1">{rentalEnd}</p></div>
              </div>
            </div>

            {/* Delivery details. The state and wire fields are still named hotel*
                because that is what the API and DB call them; only the labels moved
                to office equipment. Renaming the contract is a separate change. */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 mb-6">
              <h3 className="font-display font-semibold text-neutral-900 mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary-600" /> Delivery address
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-neutral-500 uppercase tracking-wide block mb-1.5">Company or building</label>
                  <input
                    type="text"
                    placeholder="e.g. Meridian Works, 3rd floor"
                    value={hotelName}
                    onChange={e => setHotelName(e.target.value)}
                    className="w-full h-11 px-4 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-neutral-500 uppercase tracking-wide block mb-1.5">Street address</label>
                  <input
                    type="text"
                    placeholder="e.g. 18 Finsbury Square, London EC2A 1AH"
                    value={hotelAddress}
                    onChange={e => setHotelAddress(e.target.value)}
                    className="w-full h-11 px-4 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
              </div>
            </div>

            {/* Price summary */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 mb-8 space-y-3">
              <div className="flex justify-between text-sm"><span className="text-neutral-500">Subtotal ({days} days)</span><span>${subtotal().toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-neutral-500">Refundable deposit</span><span>${deposit.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-neutral-500">Service fee (15%)</span><span>${fee.toFixed(2)}</span></div>
              <div className="flex justify-between font-display font-bold text-neutral-900 pt-3 border-t border-neutral-100 text-base">
                <span>Total due today</span><span>${total.toFixed(2)}</span>
              </div>
            </div>

            <Button
              onClick={handleProceedToPayment}
              disabled={isCreating}
              className="w-full h-13 bg-accent-600 hover:bg-accent-700 text-white font-semibold rounded-xl text-base"
            >
              {isCreating ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Continue to payment <ArrowRight className="ml-2 w-4 h-4" /></>}
            </Button>
          </motion.div>
        )}

        {/* Step 2: Payment */}
        {step === "payment" && clientSecret && (
          <motion.div key="payment" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <button onClick={() => setStep("review")} className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 mb-6 transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back to review
            </button>
            <h1 className="text-2xl font-display font-bold text-neutral-900 mb-2">Complete payment</h1>
            <p className="text-neutral-500 text-sm mb-8">Booking #{booking?.bookingRef} · Total ${total.toFixed(2)}</p>

            <Elements
              stripe={stripePromise}
              options={{
                clientSecret,
                appearance: {
                  theme: "stripe",
                  variables: {
                    colorPrimary: "#0f766e",
                    colorBackground: "#ffffff",
                    colorText: "#0f172a",
                    colorDanger: "#dc2626",
                    fontFamily: "Inter, system-ui, sans-serif",
                    borderRadius: "10px",
                    spacingUnit: "4px",
                  },
                },
              }}
            >
              <PaymentForm
                total={total}
                bookingId={booking?.bookingId ?? ""}
                onSuccess={() => { clear(); setStep("confirmation"); }}
              />
            </Elements>
          </motion.div>
        )}

        {/* Step 3: Confirmation */}
        {step === "confirmation" && (
          <motion.div
            key="confirmation"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6"
            >
              <CheckCircle className="w-10 h-10 text-primary-700" />
            </motion.div>
            <h1 className="text-3xl font-display font-bold text-neutral-900 mb-3">You&apos;re all set! 🎉</h1>
            <p className="text-neutral-500 text-lg mb-2">Booking confirmed</p>
            <p className="text-neutral-400 text-sm mb-10">Your gear will be waiting at your hotel. We&apos;ll send delivery details via email.</p>
            <div className="flex gap-4 justify-center">
              <Button onClick={() => router.push("/dashboard")} className="bg-primary-700 hover:bg-primary-800 text-white px-8">
                View my bookings
              </Button>
              <Button variant="outline" onClick={() => router.push("/browse")} className="px-8">
                Browse more gear
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Stripe Payment Form sub-component
function PaymentForm({ total, bookingId, onSuccess }: { total: number; bookingId: string; onSuccess: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setIsProcessing(true);
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/checkout?confirmed=true` },
      redirect: "if_required",
    });
    if (error) {
      toast.error(error.message ?? "Payment failed");
      setIsProcessing(false);
    } else {
      onSuccess();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white rounded-2xl border border-neutral-200 p-6">
        <PaymentElement options={{ layout: "tabs" }} />
      </div>
      <Button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full h-13 bg-accent-600 hover:bg-accent-700 text-white font-semibold rounded-xl text-base"
      >
        {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : `Pay $${total.toFixed(2)}`}
      </Button>
      <p className="text-center text-xs text-neutral-400 flex items-center justify-center gap-1.5">
        <CheckCircle className="w-3.5 h-3.5 text-green-500" />
        Secured by Stripe. Your card details never touch our servers.
      </p>
    </form>
  );
}
