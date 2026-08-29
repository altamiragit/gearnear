"use client";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Star, Zap, MapPin } from "lucide-react";
import type { ItemSummaryDto } from "@/lib/api/catalog";

interface ItemCardProps {
  item: ItemSummaryDto;
  cityName?: string;
}

export function ItemCard({ item, cityName }: ItemCardProps) {
  return (
    <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
      <Link href={`/items/${item.id}`} className="block group">
        <div className="bg-white rounded-xl overflow-hidden shadow-[0_4px_6px_-1px_rgb(0_0_0/0.07)] hover:shadow-[0_10px_15px_-3px_rgb(0_0_0/0.1)] transition-shadow duration-200">
          {/* Photo */}
          <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
            {item.primaryPhotoUrl ? (
              <Image
                src={item.primaryPhotoUrl}
                alt={item.title}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100">
                <span className="text-4xl">📦</span>
              </div>
            )}
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
            {/* Instant badge */}
            {item.bookingType === "instant" && (
              <div className="absolute top-3 right-3 flex items-center gap-1 bg-amber-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                <Zap className="w-3 h-3" />
                Instant
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-4">
            <h3 className="font-display font-semibold text-neutral-900 truncate text-sm">{item.title}</h3>

            <div className="mt-1 flex items-center gap-1 text-neutral-400 text-xs">
              <MapPin className="w-3 h-3" />
              <span>{cityName ?? "—"}</span>
            </div>

            <div className="mt-3 flex items-end justify-between">
              <div>
                <span className="text-lg font-display font-bold text-primary-700">
                  ${item.dailyRate.toFixed(0)}
                </span>
                <span className="text-neutral-400 text-xs ml-1">/day</span>
              </div>
              {item.avgRating && (
                <div className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-xs font-medium text-neutral-700">{item.avgRating.toFixed(1)}</span>
                  <span className="text-xs text-neutral-400">({item.reviewCount})</span>
                </div>
              )}
            </div>

            {item.depositAmount > 0 && (
              <p className="mt-1 text-xs text-neutral-400">${item.depositAmount} deposit</p>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
