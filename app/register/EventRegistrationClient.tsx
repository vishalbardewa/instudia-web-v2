"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDaysIcon,
  MapPinIcon,
  UserGroupIcon,
  UserIcon,
  ComputerDesktopIcon,
  ExclamationCircleIcon,
  PhoneIcon,
  ArrowTopRightOnSquareIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  PlusIcon,
  MinusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CheckBadgeIcon,
} from "@heroicons/react/24/outline";
import { BUILDER_CAMP_EVENT } from "@/app/data/builderCampEvent";

type AttendeeRole = "student" | "professional";

interface AttendeeFormItem {
  name: string;
  email: string;
  phone: string;
  role: AttendeeRole;
}

type AttendeeField = "name" | "email" | "phone";

interface ConfirmedReservation {
  passId: string;
  seats: number;
  pricePerSeat: number;
  totalFee: number;
  savings: number;
  passEmailSent: boolean;
  attendees: {
    name: string;
    email: string;
    phone: string;
    role: string;
  }[];
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_ATTENDEE = (): AttendeeFormItem => ({
  name: "",
  email: "",
  phone: "",
  role: "student",
});

function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-()+]/g, "").slice(-10);
}

function validateSingleField(
  field: AttendeeField,
  value: string,
  allAttendees: AttendeeFormItem[],
  index: number
): string | null {
  if (field === "name") {
    return value.trim().length < 2 ? "Enter full name (at least 2 characters)." : null;
  }
  if (field === "email") {
    const cleanEmail = value.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return "Enter a valid email address.";
    }
    const isDuplicate = allAttendees.some(
      (other, idx) => idx !== index && other.email.trim().toLowerCase() === cleanEmail
    );
    return isDuplicate ? "Each squad member needs a unique email." : null;
  }
  const cleanPhone = normalizePhone(value);
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return "Enter a valid 10-digit Indian mobile number.";
  }
  const isDuplicate = allAttendees.some(
    (other, idx) => idx !== index && normalizePhone(other.phone) === cleanPhone
  );
  return isDuplicate ? "Each squad member needs a unique phone number." : null;
}

function fireRegistrationPixels(totalFee: number, seats: number) {
  if (typeof window === "undefined") return;
  const w = window as Window & {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  };
  if (typeof w.fbq === "function") {
    w.fbq("track", "CompleteRegistration", {
      content_name: BUILDER_CAMP_EVENT.courseName,
      value: totalFee,
      currency: "INR",
      num_items: seats,
    });
  }
  if (typeof w.gtag === "function") {
    w.gtag("event", "generate_lead", {
      event_category: "event_registration",
      event_label: BUILDER_CAMP_EVENT.slug,
      value: totalFee,
      currency: "INR",
      seats,
    });
  }
}

export default function EventRegistrationClient() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stampRef = useRef<HTMLDivElement>(null);
  const confirmationHeadingRef = useRef<HTMLHeadingElement>(null);

  const [mounted, setMounted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  // Interactive UI states
  const [activeScheduleIdx, setActiveScheduleIdx] = useState(0);
  const [activeMentorIdx, setActiveMentorIdx] = useState(0);
  const [activeCampIdx, setActiveCampIdx] = useState(0);
  const [isDeckPaused, setIsDeckPaused] = useState(false);
  const prevCampIdxRef = useRef(0);

  useEffect(() => {
    setMounted(true);
    setPrefersReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const updateViewport = () => setIsMobileViewport(window.innerWidth < 640);
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  useEffect(() => {
    prevCampIdxRef.current = activeCampIdx;
  }, [activeCampIdx]);

  // Form states
  const [attendees, setAttendees] = useState<AttendeeFormItem[]>([EMPTY_ATTENDEE()]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bringingLaptop, setBringingLaptop] = useState(true);
  const [website, setWebsite] = useState(""); // honeypot

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isServerError, setIsServerError] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedReservation | null>(null);
  const [copiedPassId, setCopiedPassId] = useState(false);

  const seats = attendees.length;
  const isSquad = seats >= BUILDER_CAMP_EVENT.minSquadSize;
  const pricePerSeat = isSquad
    ? BUILDER_CAMP_EVENT.squadFeePerSeat
    : BUILDER_CAMP_EVENT.soloFee;
  const totalFee = seats * pricePerSeat;
  const savings = isSquad ? seats * BUILDER_CAMP_EVENT.squadDiscountPerSeat : 0;

  // GSAP Editorial Choreography
  useEffect(() => {
    if (prefersReducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 26,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
      });

      if (stampRef.current) {
        gsap.to(stampRef.current, {
          rotation: 360,
          duration: 28,
          repeat: -1,
          ease: "none",
        });
      }

      gsap.utils.toArray<HTMLElement>(".band-reveal").forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handleModeChange = (nextMode: "solo" | "squad") => {
    setErrorMsg(null);
    setIsServerError(false);
    setFieldErrors({});
    if (nextMode === "solo") {
      setAttendees((prev) => [prev[0] || EMPTY_ATTENDEE()]);
    } else {
      setAttendees((prev) => {
        if (prev.length >= BUILDER_CAMP_EVENT.minSquadSize) return prev;
        return [prev[0] || EMPTY_ATTENDEE(), EMPTY_ATTENDEE()];
      });
    }
  };

  const handleSeatCountChange = (delta: number) => {
    setErrorMsg(null);
    setIsServerError(false);
    const target = Math.min(
      BUILDER_CAMP_EVENT.maxSeatsPerRegistration,
      Math.max(BUILDER_CAMP_EVENT.minSquadSize, attendees.length + delta)
    );
    if (target === attendees.length) return;
    if (target > attendees.length) {
      const additions = Array.from({ length: target - attendees.length }, () => EMPTY_ATTENDEE());
      setAttendees((prev) => [...prev, ...additions]);
    } else {
      setAttendees((prev) => prev.slice(0, target));
      setFieldErrors((prev) => {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev)) {
          const idx = Number(k.split("-")[1]);
          if (idx < target) next[k] = v;
        }
        return next;
      });
    }
  };

  const removeAttendee = (removeIndex: number) => {
    if (removeIndex === 0 || attendees.length <= 1) return;
    setErrorMsg(null);
    setIsServerError(false);
    setAttendees((prev) => prev.filter((_, idx) => idx !== removeIndex));
    setFieldErrors((prev) => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        const [field, rawIdx] = k.split("-");
        const idx = Number(rawIdx);
        if (idx < removeIndex) next[k] = v;
        else if (idx > removeIndex) next[`${field}-${idx - 1}`] = v;
      }
      return next;
    });
  };

  const updateAttendee = (index: number, field: keyof AttendeeFormItem, value: string) => {
    setAttendees((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
    if (field === "name" || field === "email" || field === "phone") {
      const key = `${field}-${index}`;
      if (fieldErrors[key]) {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    }
  };

  const handleFieldBlur = (index: number, field: AttendeeField) => {
    const key = `${field}-${index}`;
    const err = validateSingleField(field, attendees[index]?.[field] ?? "", attendees, index);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err) {
        next[key] = err;
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const validateAllFields = (): string | null => {
    const nextErrors: Record<string, string> = {};
    let firstSummary: string | null = null;
    let firstInvalidId: string | null = null;

    for (let i = 0; i < attendees.length; i++) {
      const label = i === 0 ? "Lead registrant" : `Squad member #${i + 1}`;
      for (const field of ["name", "phone", "email"] as const) {
        const err = validateSingleField(field, attendees[i][field], attendees, i);
        if (err) {
          const key = `${field}-${i}`;
          nextErrors[key] = err;
          if (!firstSummary) {
            firstSummary = `${label}: ${err}`;
            firstInvalidId = key;
          }
        }
      }
    }

    setFieldErrors(nextErrors);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
    }
    return firstSummary;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsServerError(false);

    const validationError = validateAllFields();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendees,
          bringingLaptop,
          website,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setIsServerError(res.status >= 500);
        setErrorMsg(data.message || "Unable to complete registration. Please try again.");
        setIsSubmitting(false);
        return;
      }

      fireRegistrationPixels(data.totalFee, data.seats);
      setConfirmed({
        passId: data.passId,
        seats: data.seats,
        pricePerSeat: data.pricePerSeat,
        totalFee: data.totalFee,
        savings: data.savings,
        passEmailSent: Boolean(data.synced?.passEmail),
        attendees: data.attendees,
      });
      document.getElementById("reserve-form")?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => {
        confirmationHeadingRef.current?.focus({ preventScroll: true });
      }, 120);
    } catch {
      setIsServerError(true);
      setErrorMsg(
        "We couldn't reach our server right now. Check your connection and retry, or lock your seat directly via WhatsApp."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyPassId = async () => {
    if (!confirmed?.passId) return;
    try {
      await navigator.clipboard.writeText(confirmed.passId);
      setCopiedPassId(true);
      setTimeout(() => setCopiedPassId(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleReset = () => {
    setConfirmed(null);
    setAttendees([EMPTY_ATTENDEE()]);
    setFieldErrors({});
    setBringingLaptop(true);
    setErrorMsg(null);
    setIsServerError(false);
  };

  const waConfirmHref = confirmed
    ? `https://wa.me/${BUILDER_CAMP_EVENT.whatsappNumber}?text=${encodeURIComponent(
      `Hi instudia! I just reserved ${confirmed.seats} seat(s) for Beyond Vibecoding: Develop AI Agents (Dec 12). Pass ID: ${confirmed.passId} | Lead: ${confirmed.attendees[0]?.name} | Payable at venue: ₹${confirmed.totalFee}`
    )}`
    : `https://wa.me/${BUILDER_CAMP_EVENT.whatsappNumber}?text=${encodeURIComponent(
      "Hi instudia! I have a question about the Beyond Vibecoding: Develop AI Agents Builder Camp on 12th Dec 2026."
    )}`;

  const activeSlot = BUILDER_CAMP_EVENT.agenda[activeScheduleIdx];
  const activeMentor = BUILDER_CAMP_EVENT.mentors[activeMentorIdx];
  const campCount = BUILDER_CAMP_EVENT.pastCamps.length;

  useEffect(() => {
    if (prefersReducedMotion || isDeckPaused) return;
    const timer = setInterval(() => {
      setActiveCampIdx((prev) => (prev + 1) % campCount);
    }, 4200);
    return () => clearInterval(timer);
  }, [prefersReducedMotion, isDeckPaused, campCount]);

  return (
    <div ref={rootRef} className="min-h-screen bg-[#1B1C1E] text-[#1B1C1E] overflow-x-clip">
      {/* Fixed Top 4-Color Ribbon + Micro-Nav Strip */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#FAFAFA] backdrop-blur-md border-b border-[#1B1C1E]">
        <div className="grid grid-cols-4 h-1.5 w-full" aria-hidden="true">
          <div className="bg-[#58FF1B]" />
          <div className="bg-[#FF1B58]" />
          <div className="bg-[#C21BFF]" />
          <div className="bg-[#FFE01B]" />
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF] rounded"
            aria-label="instudia home"
          >
            <Image
              src="/assets/images/logo-with-tagline.webp"
              alt="instudia"
              width={150}
              height={40}
              priority
              unoptimized
              className="h-7 sm:h-8 w-auto object-contain"
            />
          </Link>

          <nav
            aria-label="Event sections"
            className="hidden md:flex items-center gap-1 text-xs font-bold text-[#1B1C1E]"
          >
            <a
              href="#schedule"
              className="inline-flex items-center min-h-[44px] px-3 hover:text-[#C21BFF] transition-colors"
            >
              Schedule
            </a>
            <a
              href="#reserve-form"
              className="inline-flex items-center min-h-[44px] px-3 hover:text-[#C21BFF] transition-colors"
            >
              Pricing &amp; Register
            </a>
            <a
              href="#mentors"
              className="inline-flex items-center min-h-[44px] px-3 hover:text-[#C21BFF] transition-colors"
            >
              Mentors
            </a>
            <a
              href="#past-camps"
              className="inline-flex items-center min-h-[44px] px-3 hover:text-[#C21BFF] transition-colors"
            >
              Past Camps
            </a>
          </nav>

          <a
            href="#reserve-form"
            className="inline-flex items-center justify-center min-h-[40px] rounded-full bg-[#C21BFF] hover:bg-[#a612de] text-white text-xs font-extrabold uppercase tracking-wider px-4 sm:px-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1C1E]"
          >
            Reserve Your Seat
          </a>
        </div>
      </header>
      <div className="h-[62px]" aria-hidden="true" />

      {/* ================================================================= */}
      {/* BAND 1: MATTE BLACK HERO (#1B1C1E) + GIANT WORDMARK + PURPLE SLAB */}
      {/* ================================================================= */}
      <section data-no-reveal className="bg-[#1B1C1E] pt-5 sm:pt-10 pb-8 sm:pb-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          {/* Meta Strip */}
          <div className="hero-stagger flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] sm:text-xs font-extrabold uppercase tracking-widest text-[#58FF1B] mb-2 sm:mb-3">
            <span>{BUILDER_CAMP_EVENT.dayOfWeek}, {BUILDER_CAMP_EVENT.dateDisplay}</span>
            <span>{BUILDER_CAMP_EVENT.timeDisplay} • DIMAPUR</span>
          </div>

          {/* Giant Display Wordmark + Overlapping Bright Yellow Scalloped Stamp */}
          <div className="hero-stagger relative select-none">
            <h1
              className="w-full text-center text-white uppercase leading-[0.88] tracking-[-0.02em]"
              style={{
                fontFamily: "var(--font-display), sans-serif",
                fontSize: "clamp(3.35rem, 17.5vw, 14.5rem)",
              }}
            >
              AI AGENTS
            </h1>

            {/* Scalloped 16-Point Bright Yellow Sticker Stamp */}
            <div
              className="absolute -bottom-4 right-0 sm:-bottom-5 sm:right-6 md:right-10 z-20 w-16 h-16 sm:w-28 sm:h-28 md:w-32 md:h-32 flex items-center justify-center pointer-events-none"
              aria-label="Limited to 15 seats only"
            >
              <div ref={stampRef} className="absolute inset-0">
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
                  <path
                    fill="#FFE01B"
                    d="M50 0 L57 10 L69 4 L72 16 L85 15 L83 27 L96 31 L89 42 L99 50 L89 58 L96 69 L83 73 L85 85 L72 84 L69 96 L57 90 L50 100 L43 90 L31 96 L28 84 L15 85 L17 73 L4 69 L11 58 L1 50 L11 42 L4 31 L17 27 L15 15 L28 16 L31 4 L43 10 Z"
                  />
                </svg>
              </div>
              <div className="relative z-10 text-center leading-none -rotate-6">
                <span
                  className="block text-xl sm:text-3xl md:text-4xl text-[#1B1C1E]"
                  style={{ fontFamily: "var(--font-display), sans-serif" }}
                >
                  15
                </span>
                <span className="block text-[7.5px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-[#1B1C1E]">
                  SEATS ONLY
                </span>
              </div>
            </div>
          </div>

          {/* Brand Purple Slab */}
          <div className="hero-stagger mt-6 sm:mt-5 bg-[#C21BFF] px-4 sm:px-8 py-5 sm:py-8 text-center shadow-sm">
            <p
              className="text-white uppercase leading-[0.98] tracking-tight"
              style={{
                fontFamily: "var(--font-display), sans-serif",
                fontSize: "clamp(1.6rem, 5.2vw, 4.1rem)",
              }}
            >
              BEYOND VIBECODING
              <span className="hidden sm:inline"> • </span>
              <br className="sm:hidden" />
              BUILD AUTONOMOUS WORKFLOWS
            </p>
            <p className="mt-2.5 text-xs sm:text-sm md:text-base font-semibold text-white/95 max-w-2xl mx-auto">
              {BUILDER_CAMP_EVENT.subtitle}
            </p>
            <div className="mt-4 lg:hidden">
              <a
                href="#reserve-form"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-[#FFE01B] hover:bg-[#f2d208] text-[#1B1C1E] font-black text-xs uppercase tracking-wider px-6 py-2.5 shadow-md transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Reserve Your Seat</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 2: IVORY (#FAFAFA) TICKET CUTOUT + BOT MASCOT + PHOTO        */}
      {/* ================================================================= */}
      <section data-no-reveal className="bg-[#FAFAFA] py-8 sm:py-14 px-3 sm:px-6 border-b border-[#1B1C1E]/10">
        <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8">
          {/* Ticket-Cutout Card (Matte Black on Ivory) */}
          <div className="band-reveal relative bg-[#1B1C1E] text-white p-5 sm:p-8 md:p-10 shadow-xl">
            {/* Semicircular Ticket Notches */}
            <span
              aria-hidden="true"
              className="hidden sm:block absolute -left-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#FAFAFA]"
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute -right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#FAFAFA]"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              {/* Left Ticket Copy */}
              <div className="lg:col-span-7 space-y-4">
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-gray-300">
                  One-Day Builder Camp • Pay at Venue
                </p>

                <h2
                  className="text-[#FFE01B] uppercase leading-[0.95] tracking-tight"
                  style={{
                    fontFamily: "var(--font-display), sans-serif",
                    fontSize: "clamp(1.85rem, 4.8vw, 3.35rem)",
                  }}
                >
                  DEC 12, 2026 — DIMAPUR
                </h2>

                <p className="text-sm sm:text-base text-gray-200 leading-relaxed max-w-xl">
                  10:00 AM – 4:00 PM IST at{" "}
                  <strong className="text-white">
                    instudia, First Floor Vikiye Center, Fellowship Colony
                  </strong>
                  . Bring your own laptop and build real autonomous AI agent workflows in person.
                </p>

                {/* Pricing Pills */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2.5 sm:gap-3 pt-1">
                  <div className="rounded-lg bg-white text-[#1B1C1E] px-3.5 sm:px-4 py-2.5">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-gray-600">
                      Solo Fee
                    </span>
                    <span className="text-lg sm:text-xl font-black">₹{BUILDER_CAMP_EVENT.soloFee}/-</span>
                  </div>
                  <div className="rounded-lg bg-white/10 border border-white/20 px-3.5 sm:px-4 py-2.5">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#FFE01B]">
                      Squad (2+ Seats)
                    </span>
                    <span className="text-lg sm:text-xl font-black text-white">
                      ₹{BUILDER_CAMP_EVENT.squadFeePerSeat}{" "}
                      <span className="block sm:inline text-[11px] sm:text-xs font-semibold text-gray-300">
                        (₹{BUILDER_CAMP_EVENT.squadDiscountPerSeat} OFF each)
                      </span>
                    </span>
                  </div>
                </div>

                <div className="pt-1 sm:pt-2">
                  <a
                    href="#reserve-form"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-[#FFE01B] hover:bg-[#f2d208] text-[#1B1C1E] font-black text-xs sm:text-sm uppercase tracking-wider px-6 py-3 transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span>Reserve Your Seat</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
              </div>

              {/* Right Enlarged Builder Bot Mascot Frame */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <motion.div
                  whileHover={prefersReducedMotion ? undefined : { y: -6, scale: 1.02 }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                  className="relative w-full max-w-[240px] sm:max-w-[340px] lg:max-w-[400px] rounded-xl bg-[#141517] border border-white/15 p-3 sm:p-4 flex items-center justify-center overflow-hidden"
                >
                  <Image
                    src="/assets/images/ai-builder-bot.png"
                    alt="AI Builder Camp Mascot"
                    width={900}
                    height={900}
                    priority
                    unoptimized
                    className="w-full h-auto object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)]"
                  />
                </motion.div>
              </div>
            </div>
          </div>

          {/* Wide Real Instudia Workshop Photo */}
          <div className="band-reveal relative overflow-hidden bg-[#1B1C1E]/10 border border-[#1B1C1E]/15 shadow-lg">
            <div className="relative aspect-[16/10] sm:aspect-[21/9] w-full bg-[#1B1C1E]/10">
              <Image
                src={BUILDER_CAMP_EVENT.heroWidePhoto.src}
                alt={BUILDER_CAMP_EVENT.heroWidePhoto.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 1024px"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 sm:p-6">
                <span className="inline-block rounded-full bg-[#1B1C1E] text-[#FFE01B] border border-white/15 text-[10px] font-black uppercase tracking-wider px-3.5 py-1.5">
                  {BUILDER_CAMP_EVENT.heroWidePhoto.caption}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 3: BRAND PURPLE GRID (#C21BFF) — STAGGERED SCHEDULE          */}
      {/* ================================================================= */}
      <section
        id="schedule"
        data-no-reveal
        className="relative bg-[#C21BFF] py-10 sm:py-16 px-3 sm:px-6"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      >
        <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8">
          {/* Staggered Bright Yellow Highlight Headline */}
          <div className="band-reveal flex flex-col items-center text-center">
            <div className="inline-block bg-[#FFE01B] px-4 py-1.5 sm:-rotate-1 shadow-sm">
              <span
                className="text-[#1B1C1E] uppercase text-2xl sm:text-4xl leading-none"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                WHAT&apos;S ON THE
              </span>
            </div>
            <div className="inline-block bg-[#FFE01B] px-5 py-1.5 mt-1 sm:rotate-1 sm:translate-x-8 shadow-sm">
              <span
                className="text-[#1B1C1E] uppercase text-2xl sm:text-4xl leading-none"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                ONE-DAY SCHEDULE
              </span>
            </div>
            <p className="mt-4 max-w-xl text-xs sm:text-sm font-bold text-[#FFE01B] bg-[#1B1C1E] px-3.5 py-1.5">
              Saturday, 12th December 2026 • 10:00 AM – 4:00 PM IST • Hands-On Format
            </p>
          </div>

          {/* White Editorial Tabbed Schedule Card */}
          <div className="band-reveal bg-white p-4 sm:p-8 shadow-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch">
              {/* Left Interactive Session Selector */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
                <div role="tablist" aria-label="Camp schedule" className="space-y-2.5">
                  {BUILDER_CAMP_EVENT.agenda.map((slot, idx) => {
                    const isActive = idx === activeScheduleIdx;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveScheduleIdx(idx)}
                        className={`w-full min-h-[52px] text-left px-3.5 sm:px-4 py-3 border transition-all flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF] ${isActive
                          ? "border-[#1B1C1E] bg-[#FFE01B]/20 shadow-sm"
                          : "border-gray-200 bg-white hover:border-gray-400"
                          }`}
                      >
                        <div>
                          <span className="block text-[10px] font-black uppercase tracking-widest text-[#C21BFF]">
                            {slot.time}
                          </span>
                          <span className="block text-sm font-extrabold text-[#1B1C1E]">
                            {slot.title}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-black px-2 py-0.5 rounded-full shrink-0 ${isActive
                            ? "bg-[#1B1C1E] text-[#58FF1B]"
                            : "bg-gray-100 text-gray-600"
                            }`}
                        >
                          0{idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-gray-100">
                  <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <ComputerDesktopIcon className="w-4 h-4 text-[#FF1B58] shrink-0" />
                    Bring your own laptop &amp; charger
                  </span>
                  <a
                    href="#reserve-form"
                    className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] rounded-full bg-[#1B1C1E] hover:bg-black text-[#FFE01B] text-xs font-extrabold uppercase tracking-wider px-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
                  >
                    Reserve Your Seat →
                  </a>
                </div>
              </div>

              {/* Right Animated Detail Panel (Bright Yellow Card) */}
              <div className="lg:col-span-6 bg-[#FFE01B] p-4 sm:p-7 flex flex-col justify-between min-h-[200px] sm:min-h-[260px] relative overflow-hidden">
                <AnimatePresence initial={false} mode="wait">
                  <motion.div
                    key={activeSlot.time}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    className="space-y-4 relative z-10"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block rounded-full bg-[#1B1C1E] text-[#58FF1B] text-[10px] font-black uppercase tracking-widest px-3 py-1">
                        {activeSlot.focusTag}
                      </span>
                      <span className="text-xs font-black font-mono text-[#1B1C1E] bg-white px-2.5 py-1 rounded">
                        {activeSlot.time}
                      </span>
                    </div>

                    <h3
                      className="text-[#1B1C1E] uppercase leading-[0.98]"
                      style={{
                        fontFamily: "var(--font-display), sans-serif",
                        fontSize: "clamp(1.75rem, 3.2vw, 2.35rem)",
                      }}
                    >
                      {activeSlot.title}
                    </h3>

                    <p className="text-sm sm:text-base font-semibold text-[#1B1C1E]/90 leading-relaxed">
                      {activeSlot.detail}
                    </p>
                  </motion.div>
                </AnimatePresence>

                {/* Workflow Node Strip */}
                <div className="mt-6 pt-4 border-t border-[#1B1C1E]/15 flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wider">
                  <span className="bg-white text-[#1B1C1E] px-2.5 py-1 rounded">Prompt</span>
                  <span className="text-[#1B1C1E]" aria-hidden="true">→</span>
                  <span className="bg-[#FF1B58] text-white px-2.5 py-1 rounded">Tools</span>
                  <span className="text-[#1B1C1E]" aria-hidden="true">→</span>
                  <span className="bg-[#1B1C1E] text-[#58FF1B] px-2.5 py-1 rounded">
                    Agent Loop
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 4: BRIGHT YELLOW (#FFE01B) — PRICING & REGISTRATION FORM     */}
      {/* ================================================================= */}
      <section id="reserve-form" data-no-reveal className="bg-[#FFE01B] py-10 sm:py-16 px-3 sm:px-6">
        <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
          {/* Header Row */}
          <div className="band-reveal flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2
                className="text-[#1B1C1E] uppercase leading-[0.94] tracking-tight"
                style={{
                  fontFamily: "var(--font-display), sans-serif",
                  fontSize: "clamp(2rem, 5.5vw, 3.75rem)",
                }}
              >
                RESERVE YOUR SEAT
              </h2>
              <p className="mt-2 text-xs sm:text-sm font-bold text-[#1B1C1E]">
                Limited to 15 seats • Pay ₹{pricePerSeat}/seat at the venue on 12th December
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 text-xs font-black uppercase">
              <span className="bg-white text-[#1B1C1E] px-3 py-1.5 border border-[#1B1C1E] text-center">
                Solo: ₹{BUILDER_CAMP_EVENT.soloFee}
              </span>
              <span className="bg-[#1B1C1E] text-[#58FF1B] px-3 py-1.5 text-center">
                Squad (2+): ₹{BUILDER_CAMP_EVENT.squadFeePerSeat}/each
              </span>
            </div>
          </div>

          {/* Registration Sheet OR Confirmed Digital Pass */}
          {confirmed ? (
            <div className="bg-white border-2 border-[#1B1C1E] shadow-xl overflow-hidden">
              <div className="bg-[#1B1C1E] text-white px-4 sm:px-8 py-5 sm:py-6 border-b border-white/15">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#58FF1B] text-[#1B1C1E] text-xs font-black uppercase tracking-wider">
                    <CheckBadgeIcon className="w-4 h-4" />
                    <span>Seat Reserved</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyPassId}
                    className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-bold text-white bg-white/15 hover:bg-white/25 px-4 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE01B]"
                  >
                    {copiedPassId ? (
                      <>
                        <ClipboardDocumentCheckIcon className="w-4 h-4 text-[#58FF1B]" />
                        <span>Copied Pass ID</span>
                      </>
                    ) : (
                      <>
                        <ClipboardDocumentIcon className="w-4 h-4" />
                        <span>Copy {confirmed.passId}</span>
                      </>
                    )}
                  </button>
                </div>
                <span className="sr-only" aria-live="polite">
                  {copiedPassId ? `Copied Pass ID ${confirmed.passId} to clipboard.` : ""}
                </span>

                <h3
                  ref={confirmationHeadingRef}
                  tabIndex={-1}
                  className="mt-4 text-3xl sm:text-4xl text-[#FFE01B] uppercase leading-none focus:outline-none"
                  style={{ fontFamily: "var(--font-display), sans-serif" }}
                >
                  YOU&apos;RE IN, {confirmed.attendees[0]?.name.split(" ")[0]}!
                </h3>
                <p className="mt-2 text-sm text-white/90">
                  {confirmed.passEmailSent
                    ? "We've emailed your confirmation pass. Show your Pass ID at check-in on "
                    : "Screenshot or copy your Pass ID below and show it at check-in on "}
                  <strong className="text-white">12th December 2026</strong>.
                </p>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#1B1C1E] text-white p-5">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#58FF1B]">
                      Digital Pass ID
                    </span>
                    <p className="mt-1 text-2xl font-black font-mono tracking-wider">
                      {confirmed.passId}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-300">
                      Payable at Venue
                    </span>
                    <p className="mt-1 text-2xl font-black text-[#FFE01B]">
                      ₹{confirmed.totalFee.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-gray-200">
                      {confirmed.seats} {confirmed.seats === 1 ? "seat" : "seats"} × ₹
                      {confirmed.pricePerSeat}
                      {confirmed.savings > 0 ? ` (Saved ₹${confirmed.savings})` : ""}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-2.5">
                    Confirmed Roster ({confirmed.attendees.length})
                  </h4>
                  <div className="divide-y divide-gray-200 border border-gray-200">
                    {confirmed.attendees.map((person, idx) => (
                      <div
                        key={`${person.email}-${idx}`}
                        className="px-4 py-3 bg-white flex items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-bold text-[#1B1C1E]">
                            {person.name}
                            {idx === 0 && confirmed.seats > 1 ? (
                              <span className="ml-2 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#C21BFF] text-white">
                                Squad Lead
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-gray-600">
                            {person.email} • {person.phone}
                          </p>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FAFAFA] border border-gray-200 text-[#1B1C1E] shrink-0">
                          {person.role}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#FAFAFA] border border-[#1B1C1E]/20 p-4 flex items-start gap-3">
                  <ComputerDesktopIcon className="w-5 h-5 text-[#1B1C1E] shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-[#1B1C1E] leading-relaxed">
                    <strong>Reminder:</strong> {BUILDER_CAMP_EVENT.prerequisiteNote}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={waConfirmHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] rounded-full bg-[#58FF1B] hover:bg-[#4ae612] text-[#1B1C1E] font-black text-sm uppercase tracking-wider px-5 py-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1C1E]"
                  >
                    <span>Confirm on WhatsApp</span>
                    <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                  </a>
                  <a
                    href={BUILDER_CAMP_EVENT.calendarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-full border-2 border-[#1B1C1E] bg-white hover:bg-[#FAFAFA] text-[#1B1C1E] font-black text-sm uppercase tracking-wider px-5 py-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
                  >
                    <CalendarDaysIcon className="w-4 h-4" />
                    <span>Add to Calendar</span>
                  </a>
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center min-h-[44px] px-4 text-xs font-bold text-gray-600 hover:text-[#1B1C1E] underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
                  >
                    Reserve another seat
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="band-reveal bg-white border-2 border-[#1B1C1E] p-4 sm:p-8 shadow-xl space-y-5 sm:space-y-6"
            >
              {/* Honeypot */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="sr-only"
              />

              {/* Step 1: Solo vs Squad */}
              <fieldset className="space-y-3">
                <legend className="text-xs font-black uppercase tracking-wider text-[#1B1C1E]">
                  1. Choose Solo or Squad Pass
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={!isSquad}
                    onClick={() => handleModeChange("solo")}
                    className={`min-h-[56px] relative text-left border-2 p-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF] ${!isSquad
                      ? "border-[#1B1C1E] bg-[#58FF1B]/20"
                      : "border-gray-200 bg-white hover:border-gray-400"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-black text-sm text-[#1B1C1E]">
                        <UserIcon className="w-4 h-4" />
                        Solo Builder
                      </span>
                      <span className="text-base font-black text-[#1B1C1E]">
                        ₹{BUILDER_CAMP_EVENT.soloFee}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-700">1 seat • Standard registration</p>
                  </button>

                  <button
                    type="button"
                    aria-pressed={isSquad}
                    onClick={() => handleModeChange("squad")}
                    className={`min-h-[56px] relative text-left border-2 p-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF] ${isSquad
                      ? "border-[#C21BFF] bg-[#C21BFF]/10"
                      : "border-gray-200 bg-white hover:border-gray-400"
                      }`}
                  >
                    <span className="absolute -top-2.5 right-3 bg-[#C21BFF] text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5">
                      Save ₹100 each
                    </span>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-black text-sm text-[#1B1C1E]">
                        <UserGroupIcon className="w-4 h-4 text-[#C21BFF]" />
                        Bring Your Squad
                      </span>
                      <span className="text-base font-black text-[#C21BFF]">
                        ₹{BUILDER_CAMP_EVENT.squadFeePerSeat}
                        <span className="text-[11px] font-bold text-gray-600">/seat</span>
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-700">
                      2–{BUILDER_CAMP_EVENT.maxSeatsPerRegistration} seats • ₹100 off per person
                    </p>
                  </button>
                </div>

                {isSquad && (
                  <div
                    aria-live="polite"
                    className="bg-[#FAFAFA] border border-[#C21BFF]/40 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#1B1C1E]">
                        Number of squad seats
                      </p>
                      <p className="text-xs font-semibold text-[#1B1C1E]">
                        Saving <strong className="text-[#C21BFF]">₹{savings}</strong> total • Squad
                        members can pay ₹450 each together or individually at check-in.
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1 bg-white rounded-full border border-[#1B1C1E]/25 p-1">
                      <button
                        type="button"
                        onClick={() => handleSeatCountChange(-1)}
                        disabled={seats <= BUILDER_CAMP_EVENT.minSquadSize}
                        aria-label="Decrease squad size"
                        className="w-11 h-11 rounded-full flex items-center justify-center text-[#1B1C1E] hover:bg-gray-100 disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
                      >
                        <MinusIcon className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-black text-sm">{seats}</span>
                      <button
                        type="button"
                        onClick={() => handleSeatCountChange(1)}
                        disabled={seats >= BUILDER_CAMP_EVENT.maxSeatsPerRegistration}
                        aria-label="Increase squad size"
                        className="w-11 h-11 rounded-full flex items-center justify-center text-[#1B1C1E] hover:bg-gray-100 disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
                      >
                        <PlusIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </fieldset>

              {/* Step 2: Attendee Details */}
              <fieldset className="space-y-4">
                <legend className="text-xs font-black uppercase tracking-wider text-[#1B1C1E]">
                  2. Attendee Details {isSquad ? `(${seats} Members)` : ""}
                </legend>

                <div className="space-y-4">
                  {attendees.map((attendee, idx) => {
                    const nameErr = fieldErrors[`name-${idx}`];
                    const phoneErr = fieldErrors[`phone-${idx}`];
                    const emailErr = fieldErrors[`email-${idx}`];

                    return (
                      <div
                        key={idx}
                        className="border border-gray-200 bg-[#FAFAFA] p-3.5 sm:p-5 space-y-3.5 sm:space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black uppercase tracking-wider text-[#1B1C1E]">
                            {idx === 0
                              ? isSquad
                                ? `Attendee 1 of ${seats} — Squad Lead`
                                : "Your Details"
                              : `Attendee ${idx + 1} of ${seats} — Squad Member`}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-gray-600">
                              ₹{pricePerSeat} at venue
                            </span>
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => removeAttendee(idx)}
                                aria-label={`Remove squad member ${idx + 1}`}
                                className="inline-flex items-center min-h-[36px] px-2.5 text-[11px] font-bold text-[#FF1B58] hover:bg-[#FF1B58]/10 border border-[#FF1B58]/30 rounded transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1B58]"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                          <div>
                            <label
                              htmlFor={`name-${idx}`}
                              className="block text-xs font-bold text-gray-800 mb-1.5"
                            >
                              Full Name *
                            </label>
                            <input
                              id={`name-${idx}`}
                              type="text"
                              required
                              autoComplete={idx === 0 ? "name" : "off"}
                              aria-invalid={Boolean(nameErr)}
                              aria-describedby={nameErr ? `name-${idx}-error` : undefined}
                              value={attendee.name}
                              onChange={(e) => updateAttendee(idx, "name", e.target.value)}
                              onBlur={() => handleFieldBlur(idx, "name")}
                              placeholder="Full name"
                              className={`w-full min-h-[44px] border bg-white px-3.5 py-2.5 text-sm text-[#1B1C1E] placeholder:text-gray-400 focus:outline-none focus-visible:ring-2 ${nameErr
                                ? "border-[#FF1B58] focus-visible:ring-[#FF1B58]"
                                : "border-gray-300 focus-visible:ring-[#C21BFF]"
                                }`}
                            />
                            {nameErr && (
                              <p
                                id={`name-${idx}-error`}
                                className="mt-1 text-xs text-[#FF1B58] font-semibold"
                              >
                                {nameErr}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor={`phone-${idx}`}
                              className="block text-xs font-bold text-gray-800 mb-1.5"
                            >
                              WhatsApp / Mobile *
                            </label>
                            <input
                              id={`phone-${idx}`}
                              type="tel"
                              required
                              inputMode="numeric"
                              autoComplete={idx === 0 ? "tel" : "off"}
                              aria-invalid={Boolean(phoneErr)}
                              aria-describedby={
                                phoneErr ? `phone-${idx}-error` : `phone-${idx}-hint`
                              }
                              value={attendee.phone}
                              onChange={(e) => updateAttendee(idx, "phone", e.target.value)}
                              onBlur={() => handleFieldBlur(idx, "phone")}
                              placeholder="10-digit WhatsApp number"
                              className={`w-full min-h-[44px] border bg-white px-3.5 py-2.5 text-sm text-[#1B1C1E] placeholder:text-gray-400 focus:outline-none focus-visible:ring-2 ${phoneErr
                                ? "border-[#FF1B58] focus-visible:ring-[#FF1B58]"
                                : "border-gray-300 focus-visible:ring-[#C21BFF]"
                                }`}
                            />
                            {phoneErr ? (
                              <p
                                id={`phone-${idx}-error`}
                                className="mt-1 text-xs text-[#FF1B58] font-semibold"
                              >
                                {phoneErr}
                              </p>
                            ) : (
                              <p id={`phone-${idx}-hint`} className="mt-1 text-[11px] text-gray-500">
                                Used only for check-in coordination and schedule updates.
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor={`email-${idx}`}
                              className="block text-xs font-bold text-gray-800 mb-1.5"
                            >
                              Email Address *
                            </label>
                            <input
                              id={`email-${idx}`}
                              type="email"
                              required
                              autoComplete={idx === 0 ? "email" : "off"}
                              aria-invalid={Boolean(emailErr)}
                              aria-describedby={
                                emailErr ? `email-${idx}-error` : `email-${idx}-hint`
                              }
                              value={attendee.email}
                              onChange={(e) => updateAttendee(idx, "email", e.target.value)}
                              onBlur={() => handleFieldBlur(idx, "email")}
                              placeholder="you@example.com"
                              className={`w-full min-h-[44px] border bg-white px-3.5 py-2.5 text-sm text-[#1B1C1E] placeholder:text-gray-400 focus:outline-none focus-visible:ring-2 ${emailErr
                                ? "border-[#FF1B58] focus-visible:ring-[#FF1B58]"
                                : "border-gray-300 focus-visible:ring-[#C21BFF]"
                                }`}
                            />
                            {emailErr ? (
                              <p
                                id={`email-${idx}-error`}
                                className="mt-1 text-xs text-[#FF1B58] font-semibold"
                              >
                                {emailErr}
                              </p>
                            ) : (
                              <p id={`email-${idx}-hint`} className="mt-1 text-[11px] text-gray-500">
                                Your Digital Pass ID will be sent here immediately.
                              </p>
                            )}
                          </div>

                          <div>
                            <span className="block text-xs font-bold text-gray-800 mb-1.5">
                              Profile *
                            </span>
                            <div
                              role="group"
                              aria-label={`Profile for attendee ${idx + 1}`}
                              className="grid grid-cols-2 gap-2"
                            >
                              {(["student", "professional"] as const).map((roleOption) => (
                                <button
                                  key={roleOption}
                                  type="button"
                                  aria-pressed={attendee.role === roleOption}
                                  onClick={() => updateAttendee(idx, "role", roleOption)}
                                  className={`min-h-[44px] border px-3 py-2 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF] ${attendee.role === roleOption
                                    ? "bg-[#1B1C1E] text-[#FFE01B] border-[#1B1C1E]"
                                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                                    }`}
                                >
                                  {roleOption === "student" ? "Student" : "Professional"}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </fieldset>

              {/* Step 3: Laptop Readiness */}
              <label className="flex items-start gap-3 min-h-[44px] border border-gray-200 bg-[#FAFAFA] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bringingLaptop}
                  onChange={(e) => setBringingLaptop(e.target.checked)}
                  className="mt-0.5 h-5 w-5 rounded border-gray-300 text-[#1B1C1E] focus:ring-[#1B1C1E]"
                />
                <span className="text-xs sm:text-sm text-gray-800 leading-snug">
                  <strong className="text-[#1B1C1E] block">
                    We&apos;ll bring our laptop &amp; charger for the hands-on AI agent build session.
                  </strong>
                  <span className="block text-[11px] text-gray-600 mt-0.5">
                    Uncheck if you need us to check shared lab laptop availability via WhatsApp.
                  </span>
                </span>
              </label>

              {errorMsg && (
                <div
                  role="alert"
                  className="bg-[#FF1B58]/10 border border-[#FF1B58] px-4 py-3 space-y-2.5 text-sm text-[#FF1B58] font-semibold"
                >
                  <div className="flex items-start gap-2.5">
                    <ExclamationCircleIcon className="w-5 h-5 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                  {isServerError && (
                    <div>
                      <a
                        href={`https://wa.me/${BUILDER_CAMP_EVENT.whatsappNumber}?text=${encodeURIComponent(
                          `Hi instudia! I'd like to reserve ${seats} seat(s) for Beyond Vibecoding: Develop AI Agents (Dec 12). Name: ${attendees[0]?.name || "Attendee"}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[40px] rounded-full bg-[#1B1C1E] text-[#FFE01B] text-xs font-extrabold uppercase tracking-wider px-4 py-2 hover:bg-black transition-colors"
                      >
                        <span>Reserve via WhatsApp ({BUILDER_CAMP_EVENT.phoneDisplay})</span>
                        <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Order Summary + Submit */}
              <div aria-live="polite" className="bg-[#1B1C1E] text-white p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-xs text-white/80 font-semibold">
                      {seats} {seats === 1 ? "Seat" : "Seats"} × ₹{pricePerSeat}
                      {savings > 0 && (
                        <span className="ml-2 text-[#58FF1B] font-bold">
                          (Squad savings: ₹{savings})
                        </span>
                      )}
                    </p>
                    <p className="text-2xl font-black text-[#FFE01B]">
                      ₹{totalFee.toLocaleString("en-IN")}{" "}
                      <span className="text-xs font-semibold text-white/90">
                        payable at venue
                      </span>
                    </p>
                  </div>
                  <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/15 text-white">
                    ₹0 Due Online
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  className="w-full min-h-[48px] rounded-full bg-[#58FF1B] hover:bg-[#4ae612] disabled:opacity-75 text-[#1B1C1E] font-black text-xs sm:text-base uppercase tracking-wider py-3.5 px-5 shadow-lg transition-transform active:scale-[0.99] cursor-pointer inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE01B]"
                >
                  {isSubmitting ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="w-4 h-4 rounded-full border-2 border-[#1B1C1E] border-t-transparent animate-spin"
                      />
                      <span>Locking your seat &amp; emailing pass...</span>
                    </>
                  ) : isSquad ? (
                    `Confirm ${seats} Squad Seats • Pay ₹${totalFee.toLocaleString("en-IN")} at Venue →`
                  ) : (
                    `Confirm Seat • Pay ₹${totalFee.toLocaleString("en-IN")} at Venue →`
                  )}
                </button>

                <p className="text-[11px] text-gray-300 text-center leading-relaxed">
                  ₹0 due today — settle at the instudia check-in desk on 12th December. By
                  confirming, you agree to our{" "}
                  <Link href="/terms" className="underline text-white hover:text-[#FFE01B]">
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy-policy"
                    className="underline text-white hover:text-[#FFE01B]"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 5: MATTE BLACK (#1B1C1E) — MENTORS & VENUE SPOTLIGHT         */}
      {/* ================================================================= */}
      <section id="mentors" data-no-reveal className="bg-[#1B1C1E] py-10 sm:py-16 px-3 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8">
          {/* Staggered Fluorescent Green Highlight Heading */}
          <div className="band-reveal flex flex-col items-center text-center">
            <div className="inline-block bg-[#58FF1B] px-4 py-1.5 translate-x-0 sm:-translate-x-10 shadow-sm">
              <span
                className="text-[#1B1C1E] uppercase text-2xl sm:text-4xl leading-none"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                GUIDED BY
              </span>
            </div>
            <div className="inline-block bg-[#58FF1B] px-5 py-1.5 mt-1 translate-x-0 sm:translate-x-10 shadow-sm">
              <span
                className="text-[#1B1C1E] uppercase text-2xl sm:text-4xl leading-none"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                INSTUDIA MENTORS
              </span>
            </div>
          </div>

          {/* Mentor & Venue Editorial Card */}
          <div className="band-reveal relative">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-stretch">
              {/* Photo Frame */}
              <div className="md:col-span-4 bg-white p-2 sm:p-2.5 shadow-lg">
                <div className="relative aspect-[4/3] md:aspect-square w-full overflow-hidden bg-[#1B1C1E]/10">
                  <Image
                    src={activeMentor.photo}
                    alt={activeMentor.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 320px"
                    className="object-cover"
                  />
                </div>
              </div>

              {/* Quote & Venue Info */}
              <div className="md:col-span-8 bg-white p-5 sm:p-8 shadow-lg flex flex-col justify-between">
                <AnimatePresence initial={false} mode="wait">
                  <motion.div
                    key={activeMentor.name}
                    initial={prefersReducedMotion ? false : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: -10 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-3 sm:space-y-4"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block text-3xl leading-none font-black text-[#C21BFF]"
                    >
                      &ldquo;
                    </span>
                    <p className="text-base sm:text-xl font-bold text-[#1B1C1E] leading-snug">
                      {activeMentor.quote}
                    </p>
                    <div>
                      <p className="text-sm font-black text-[#1B1C1E]">{activeMentor.name}</p>
                      <p className="text-xs font-semibold text-gray-600">{activeMentor.role}</p>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-5 sm:mt-6 pt-4 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 text-xs">
                  <div className="flex items-start sm:items-center gap-2 text-gray-700 font-semibold">
                    <MapPinIcon className="w-4 h-4 text-[#FF1B58] shrink-0 mt-0.5 sm:mt-0" />
                    <span>{BUILDER_CAMP_EVENT.venueShort}</span>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2">
                    <a
                      href="tel:+918798587779"
                      className="inline-flex items-center gap-1 min-h-[44px] px-2.5 sm:px-3 font-extrabold text-[#1B1C1E] hover:underline"
                    >
                      <PhoneIcon className="w-3.5 h-3.5" />
                      <span>{BUILDER_CAMP_EVENT.phoneDisplay}</span>
                    </a>
                    <a
                      href="https://maps.google.com/?q=instudia+Vikiye+Center+Fellowship+Colony+Dimapur+Nagaland"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 min-h-[44px] px-2.5 sm:px-3 font-extrabold text-[#C21BFF] hover:underline"
                    >
                      <span>Maps</span>
                      <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Carousel Controls */}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                aria-label="Previous mentor"
                onClick={() =>
                  setActiveMentorIdx(
                    (prev) =>
                      (prev - 1 + BUILDER_CAMP_EVENT.mentors.length) %
                      BUILDER_CAMP_EVENT.mentors.length
                  )
                }
                className="w-11 h-11 rounded-full bg-white text-[#1B1C1E] hover:bg-[#FFE01B] flex items-center justify-center shadow transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE01B]"
              >
                <ChevronLeftIcon className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next mentor"
                onClick={() =>
                  setActiveMentorIdx((prev) => (prev + 1) % BUILDER_CAMP_EVENT.mentors.length)
                }
                className="w-11 h-11 rounded-full bg-white text-[#1B1C1E] hover:bg-[#FFE01B] flex items-center justify-center shadow transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE01B]"
              >
                <ChevronRightIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 6: IVORY (#FAFAFA) — PREVIOUSLY AT INSTUDIA (3-PHOTO DECK)   */}
      {/* ================================================================= */}
      <section id="past-camps" data-no-reveal className="bg-[#FAFAFA] py-10 sm:py-16 px-4 sm:px-6 overflow-hidden">
        <div className="max-w-5xl mx-auto text-center space-y-6 sm:space-y-8">
          <h2
            className="band-reveal text-[#1B1C1E] uppercase leading-none"
            style={{
              fontFamily: "var(--font-display), sans-serif",
              fontSize: "clamp(1.9rem, 5vw, 3.25rem)",
            }}
          >
            PREVIOUSLY AT INSTUDIA
          </h2>

          {/* Smooth Rotational 3-Card Arc Deck */}
          <div
            className="band-reveal relative flex items-center justify-center py-2 sm:py-4"
            onMouseEnter={() => setIsDeckPaused(true)}
            onMouseLeave={() => setIsDeckPaused(false)}
            onFocusCapture={() => setIsDeckPaused(true)}
            onBlurCapture={() => setIsDeckPaused(false)}
          >
            <button
              type="button"
              aria-label="Previous workshop photo"
              onClick={() => setActiveCampIdx((prev) => (prev - 1 + campCount) % campCount)}
              className="hidden sm:flex z-40 w-11 h-11 rounded-full bg-[#1B1C1E] hover:bg-[#C21BFF] text-[#FFE01B] hover:text-white items-center justify-center shadow-md shrink-0 mr-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
            >
              <ChevronLeftIcon className="w-5 h-5" />
            </button>

            <motion.div
              onPanEnd={(_e, info) => {
                if (info.offset.x < -40) {
                  setActiveCampIdx((prev) => (prev + 1) % campCount);
                } else if (info.offset.x > 40) {
                  setActiveCampIdx((prev) => (prev - 1 + campCount) % campCount);
                }
              }}
              className="relative flex items-center justify-center w-full max-w-2xl h-[270px] sm:h-[340px] touch-pan-y select-none"
            >
              {BUILDER_CAMP_EVENT.pastCamps.map((camp, idx) => {
                let offset = (idx - activeCampIdx + campCount) % campCount;
                if (offset > campCount / 2) offset -= campCount;

                let prevOffset = (idx - prevCampIdxRef.current + campCount) % campCount;
                if (prevOffset > campCount / 2) prevOffset -= campCount;

                const isCenter = offset === 0;
                const isSide = Math.abs(offset) === 1;
                const isSeamWrap =
                  Math.abs(offset) === 2 && Math.abs(prevOffset) === 2 && offset !== prevOffset;

                const sideX = isMobileViewport ? 96 : 72;
                const offX = isMobileViewport ? 155 : 135;

                const targetX =
                  offset === 0
                    ? "0%"
                    : offset === -1
                      ? `-${sideX}%`
                      : offset === 1
                        ? `${sideX}%`
                        : offset < 0
                          ? `-${offX}%`
                          : `${offX}%`;

                const targetY = isCenter ? 0 : isSide ? (isMobileViewport ? 14 : 20) : 44;
                const targetRotate =
                  offset === 0
                    ? 0
                    : offset === -1
                      ? -8
                      : offset === 1
                        ? 8
                        : offset < 0
                          ? -16
                          : 16;
                const targetScale = isCenter ? 1 : isSide ? 0.85 : 0.72;
                const targetOpacity = isCenter
                  ? 1
                  : isSide
                    ? isMobileViewport
                      ? 0.45
                      : 0.95
                    : 0;

                if (!mounted) {
                  const staticPosClass = isCenter
                    ? "z-30 translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100 bg-[#FFE01B] shadow-2xl"
                    : offset === -1
                      ? "hidden sm:block z-20 -translate-x-[72%] translate-y-[20px] -rotate-[8deg] scale-[0.85] opacity-95 bg-white shadow-lg cursor-pointer"
                      : offset === 1
                        ? "hidden sm:block z-20 translate-x-[72%] translate-y-[20px] rotate-[8deg] scale-[0.85] opacity-95 bg-white shadow-lg cursor-pointer"
                        : "hidden opacity-0 pointer-events-none";

                  return (
                    <div
                      key={camp.src}
                      className={`absolute w-[256px] sm:w-72 md:w-80 p-2.5 sm:p-3 ${staticPosClass}`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1B1C1E]">
                        <Image
                          src={camp.src}
                          alt={camp.alt}
                          fill
                          sizes="320px"
                          className="object-cover"
                        />
                      </div>
                      <div
                        className={`pt-2.5 pb-1 text-center ${
                          isCenter ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <p
                          className="text-lg sm:text-xl text-[#1B1C1E] uppercase leading-tight"
                          style={{ fontFamily: "var(--font-display), sans-serif" }}
                        >
                          {camp.title}
                        </p>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#1B1C1E]/80">
                          {camp.year}
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <motion.div
                    key={camp.src}
                    initial={false}
                    animate={{
                      x: targetX,
                      y: targetY,
                      rotate: targetRotate,
                      scale: targetScale,
                      opacity: targetOpacity,
                    }}
                    transition={
                      isSeamWrap
                        ? { duration: 0 }
                        : prefersReducedMotion
                          ? { duration: 0.15 }
                          : {
                              type: "spring",
                              stiffness: 170,
                              damping: 24,
                              mass: 0.9,
                            }
                    }
                    onClick={() => {
                      if (isSide) setActiveCampIdx(idx);
                    }}
                    className={`absolute w-[256px] sm:w-72 md:w-80 p-2.5 sm:p-3 transition-colors duration-300 ${
                      isCenter
                        ? "z-30 bg-[#FFE01B] shadow-2xl"
                        : isSide
                          ? "z-20 bg-white shadow-lg cursor-pointer hover:brightness-95"
                          : "z-0 bg-white pointer-events-none"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1B1C1E]">
                      <Image
                        src={camp.src}
                        alt={camp.alt}
                        fill
                        sizes="320px"
                        className="object-cover"
                      />
                    </div>
                    <div
                      className={`pt-2.5 pb-1 text-center transition-opacity duration-300 ${
                        isCenter ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <p
                        className="text-lg sm:text-xl text-[#1B1C1E] uppercase leading-tight"
                        style={{ fontFamily: "var(--font-display), sans-serif" }}
                      >
                        {camp.title}
                      </p>
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#1B1C1E]/80">
                        {camp.year}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            <button
              type="button"
              aria-label="Next workshop photo"
              onClick={() => setActiveCampIdx((prev) => (prev + 1) % campCount)}
              className="hidden sm:flex z-40 w-11 h-11 rounded-full bg-[#1B1C1E] hover:bg-[#C21BFF] text-[#FFE01B] hover:text-white items-center justify-center shadow-md shrink-0 ml-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
            >
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile Controls + Deck Pagination Dots */}
          <div className="flex items-center justify-center gap-2 sm:gap-1.5">
            <button
              type="button"
              aria-label="Previous workshop photo"
              onClick={() => setActiveCampIdx((prev) => (prev - 1 + campCount) % campCount)}
              className="flex sm:hidden w-11 h-11 rounded-full bg-[#1B1C1E] text-[#FFE01B] items-center justify-center shadow-sm shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
            >
              <ChevronLeftIcon className="w-5 h-5" />
            </button>

            <div className="flex items-center justify-center gap-1" role="tablist" aria-label="Choose workshop photo">
              {BUILDER_CAMP_EVENT.pastCamps.map((camp, idx) => {
                const active = idx === activeCampIdx;
                return (
                  <button
                    key={camp.src}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`View ${camp.title}`}
                    onClick={() => setActiveCampIdx(idx)}
                    className="p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF] rounded-full"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-300 ${active ? "w-7 bg-[#1B1C1E]" : "w-2 bg-[#1B1C1E]/25 hover:bg-[#1B1C1E]/50"
                        }`}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Next workshop photo"
              onClick={() => setActiveCampIdx((prev) => (prev + 1) % campCount)}
              className="flex sm:hidden w-11 h-11 rounded-full bg-[#1B1C1E] text-[#FFE01B] items-center justify-center shadow-sm shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C21BFF]"
            >
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 7: BRAND PURPLE (#C21BFF) + PERFORATED MATTE BLACK CTA       */}
      {/* ================================================================= */}
      <section data-no-reveal className="bg-[#C21BFF] py-10 sm:py-14 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <div
            className="band-reveal relative bg-[#1B1C1E] px-6 sm:px-10 py-10 sm:py-12 text-center shadow-xl"
            style={{
              backgroundImage:
                "radial-gradient(circle at 10px 0px, #C21BFF 5px, transparent 5.5px), radial-gradient(circle at 10px 100%, #C21BFF 5px, transparent 5.5px)",
              backgroundSize: "20px 100%",
              backgroundRepeat: "repeat-x",
            }}
          >
            <h2
              className="text-[#58FF1B] uppercase leading-[0.95]"
              style={{
                fontFamily: "var(--font-display), sans-serif",
                fontSize: "clamp(2rem, 5.5vw, 3.6rem)",
              }}
            >
              LIMITED SEATS — 15 ONLY
              <br />
              DEC 12 AT INSTUDIA DIMAPUR
            </h2>
            <p className="mt-3 text-xs sm:text-sm font-semibold text-white/90">
              ₹550 Solo • ₹450 each when you bring your squad (2+ seats)
            </p>
            <div className="mt-6">
              <a
                href="#reserve-form"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-[#FFE01B] hover:bg-[#f2d208] text-[#1B1C1E] font-black text-xs sm:text-sm uppercase tracking-wider px-7 py-3 transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#58FF1B]"
              >
                <span>Reserve Your Seat ↑</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 8: MATTE BLACK FOOTER (#141517) + GIANT BRIGHT YELLOW LOGO   */}
      {/* ================================================================= */}
      <footer className="bg-[#141517] text-white pt-10 sm:pt-14 pb-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-8 sm:space-y-10">
          {/* Giant Full-Width Bright Yellow Wordmark */}
          <p
            aria-hidden="true"
            className="w-full text-center text-[#FFE01B] uppercase leading-[0.85] tracking-[-0.02em] select-none"
            style={{
              fontFamily: "var(--font-display), sans-serif",
              fontSize: "clamp(3.25rem, 18vw, 13.5rem)",
            }}
          >
            INSTUDIA
          </p>

          {/* 4-Column Minimal Footer Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs border-t border-white/15 pt-8">
            <div className="space-y-2">
              <p className="font-black uppercase tracking-widest text-[#58FF1B]">Camp</p>
              <ul className="space-y-1.5 text-gray-300">
                <li>
                  <a href="#schedule" className="hover:text-[#FFE01B]">
                    One-Day Schedule
                  </a>
                </li>
                <li>
                  <a href="#reserve-form" className="hover:text-[#FFE01B]">
                    Reserve Your Seat
                  </a>
                </li>
                <li>
                  <a href="#mentors" className="hover:text-[#FFE01B]">
                    Mentors
                  </a>
                </li>
                <li>
                  <a href="#past-camps" className="hover:text-[#FFE01B]">
                    Past Camps
                  </a>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2 order-last sm:order-none">
              <p className="font-black uppercase tracking-widest text-[#FF1B58]">Venue</p>
              <p className="text-gray-300 leading-relaxed">{BUILDER_CAMP_EVENT.venue}</p>
            </div>

            <div className="space-y-2">
              <p className="font-black uppercase tracking-widest text-[#C21BFF]">Explore</p>
              <ul className="space-y-1.5 text-gray-300">
                <li>
                  <Link href="/courses" className="hover:text-[#FFE01B]">
                    All Courses
                  </Link>
                </li>
                <li>
                  <Link href="/workshops" className="hover:text-[#FFE01B]">
                    Workshops
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-[#FFE01B]">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-black uppercase tracking-widest text-[#FFE01B]">Support</p>
              <ul className="space-y-1.5 text-gray-300">
                <li>
                  <a href="tel:+918798587779" className="hover:text-[#FFE01B]">
                    {BUILDER_CAMP_EVENT.phoneDisplay}
                  </a>
                </li>
                <li>
                  <a
                    href={waConfirmHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FFE01B]"
                  >
                    WhatsApp Support
                  </a>
                </li>
                <li>
                  <Link href="/" className="hover:text-[#FFE01B]">
                    {BUILDER_CAMP_EVENT.website}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-gray-400">
            <p>© 2026 instudia</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
