import type { Metadata } from "next";
import { Anton } from "next/font/google";
import { buildMetadata } from "@/lib/metadata";
import { canonicalFor } from "@/lib/site";
import { BUILDER_CAMP_EVENT } from "@/app/data/builderCampEvent";
import EventRegistrationClient from "./EventRegistrationClient";

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = buildMetadata({
  title: "Beyond Vibecoding: Develop AI Agents — Builder Camp Registration",
  description:
    "Reserve your seat for instudia's one-day hands-on AI Agents Builder Camp in Dimapur on 12th December 2026 (10 AM – 4 PM). Limited to 15 seats. ₹550 solo or ₹450 each with squad discount.",
  path: "/register",
  image: "/assets/images/beyond-vibecoding-poster.jpg",
  imageAlt: "Beyond Vibecoding: Develop AI Agents — One-Day Builder Camp by instudia",
  keywords: [
    "AI Agents Workshop Dimapur",
    "Beyond Vibecoding instudia",
    "AI Builder Camp Nagaland",
    "Autonomous AI Workflows Training Dimapur",
  ],
});

const eventJsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationEvent",
  name: `${BUILDER_CAMP_EVENT.eyebrow}: ${BUILDER_CAMP_EVENT.title}`,
  description: BUILDER_CAMP_EVENT.subtitle,
  startDate: "2026-12-12T10:00:00+05:30",
  endDate: "2026-12-12T16:00:00+05:30",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  eventStatus: "https://schema.org/EventScheduled",
  maximumAttendeeCapacity: 15,
  image: [canonicalFor("/assets/images/beyond-vibecoding-poster.jpg")],
  url: canonicalFor("/register"),
  location: {
    "@type": "Place",
    name: "instudia",
    address: {
      "@type": "PostalAddress",
      streetAddress: "First Floor Vikiye Center, Fellowship Colony",
      addressLocality: "Dimapur",
      addressRegion: "Nagaland",
      addressCountry: "IN",
    },
  },
  organizer: {
    "@type": "Organization",
    name: "instudia",
    url: canonicalFor("/"),
    telephone: "+91-8798-587-779",
  },
  offers: [
    {
      "@type": "Offer",
      name: "Solo Seat",
      price: BUILDER_CAMP_EVENT.soloFee,
      priceCurrency: "INR",
      availability: "https://schema.org/LimitedAvailability",
      url: canonicalFor("/register"),
    },
    {
      "@type": "Offer",
      name: "Squad Seat (2+ people)",
      price: BUILDER_CAMP_EVENT.squadFeePerSeat,
      priceCurrency: "INR",
      availability: "https://schema.org/LimitedAvailability",
      url: canonicalFor("/register"),
    },
  ],
};

export default function RegisterPage() {
  return (
    <div className={anton.variable}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd) }}
      />
      <EventRegistrationClient />
    </div>
  );
}
