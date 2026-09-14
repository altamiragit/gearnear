"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CityDto } from "@/lib/api/catalog";

export function HeroSearch({ cities }: { cities: CityDto[] }) {
  const router = useRouter();
  const [selectedCity, setSelectedCity] = useState("");

  return (
    <div className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
      <div className="relative flex-1">
        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
        <select
          value={selectedCity}
          onChange={e => setSelectedCity(e.target.value)}
          className="w-full h-14 pl-10 pr-4 bg-white rounded-xl border-0 text-neutral-800 font-medium shadow-xl text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">Where do you need it?</option>
          {cities.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}, {c.countryCode}
            </option>
          ))}
        </select>
      </div>
      <Button
        onClick={() => router.push(`/browse${selectedCity ? `?cityId=${selectedCity}` : ""}`)}
        size="lg"
        className="h-14 px-8 bg-accent-600 hover:bg-accent-700 text-white font-semibold rounded-xl shadow-xl whitespace-nowrap"
      >
        <Search className="w-4 h-4 mr-2" />
        Find equipment
      </Button>
    </div>
  );
}
