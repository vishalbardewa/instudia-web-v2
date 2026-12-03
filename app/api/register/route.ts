import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { BUILDER_CAMP_EVENT } from "@/app/data/builderCampEvent";
import {
  buildEventRegistrationAdminEmailHtml,
  buildEventRegistrationPassEmailHtml,
} from "@/app/_utils/emailTemplates";

interface IncomingAttendee {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  role?: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

function getResendClient() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function generatePassId(): string {
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `INS-AI-${randomPart}`;
}

function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-()+]/g, "").slice(-10);
}

function formatRoleLabel(role: string): string {
  return role === "professional" ? "Working Professional" : "Student";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      attendees: rawAttendees,
      bringingLaptop = true,
      notes = "",
      website = "",
    } = body ?? {};

    // Silent discard for bots triggering the hidden honeypot
    if (typeof website === "string" && website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        passId: generatePassId(),
        seats: 1,
        pricePerSeat: BUILDER_CAMP_EVENT.soloFee,
        totalFee: BUILDER_CAMP_EVENT.soloFee,
        savings: 0,
        attendees: [],
      });
    }

    if (!Array.isArray(rawAttendees) || rawAttendees.length === 0) {
      return NextResponse.json(
        { ok: false, message: "Please add at least one attendee." },
        { status: 400 }
      );
    }

    if (rawAttendees.length > BUILDER_CAMP_EVENT.maxSeatsPerRegistration) {
      return NextResponse.json(
        {
          ok: false,
          message: `You can reserve up to ${BUILDER_CAMP_EVENT.maxSeatsPerRegistration} seats per registration.`,
        },
        { status: 400 }
      );
    }

    const sanitizedAttendees: {
      name: string;
      email: string;
      phone: string;
      role: string;
    }[] = [];

    const seenEmails = new Set<string>();
    const seenPhones = new Set<string>();

    for (let i = 0; i < rawAttendees.length; i++) {
      const item = rawAttendees[i] as IncomingAttendee;
      const label = i === 0 ? "Lead registrant" : `Squad member #${i + 1}`;

      const name = typeof item?.name === "string" ? item.name.trim() : "";
      const email = typeof item?.email === "string" ? item.email.trim().toLowerCase() : "";
      const rawPhone = typeof item?.phone === "string" ? item.phone : "";
      const cleanPhone = normalizePhone(rawPhone);
      const rawRole = typeof item?.role === "string" ? item.role.trim().toLowerCase() : "";

      if (name.length < 2) {
        return NextResponse.json(
          { ok: false, message: `Please enter the full name for ${label}.` },
          { status: 400 }
        );
      }

      if (!EMAIL_REGEX.test(email)) {
        return NextResponse.json(
          { ok: false, message: `Please enter a valid email address for ${name}.` },
          { status: 400 }
        );
      }

      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        return NextResponse.json(
          { ok: false, message: `Please enter a valid 10-digit mobile number for ${name}.` },
          { status: 400 }
        );
      }

      if (rawRole !== "student" && rawRole !== "professional") {
        return NextResponse.json(
          { ok: false, message: `Please select Student or Working Professional for ${name}.` },
          { status: 400 }
        );
      }

      if (seenEmails.has(email)) {
        return NextResponse.json(
          { ok: false, message: `Duplicate email (${email}) in the same squad. Please use each member's email.` },
          { status: 400 }
        );
      }

      if (seenPhones.has(cleanPhone)) {
        return NextResponse.json(
          { ok: false, message: `Duplicate phone number (${cleanPhone}) in the same squad. Please use each member's number.` },
          { status: 400 }
        );
      }

      seenEmails.add(email);
      seenPhones.add(cleanPhone);

      sanitizedAttendees.push({
        name,
        email,
        phone: cleanPhone,
        role: formatRoleLabel(rawRole),
      });
    }

    const seats = sanitizedAttendees.length;
    const isSquad = seats >= BUILDER_CAMP_EVENT.minSquadSize;
    const pricePerSeat = isSquad
      ? BUILDER_CAMP_EVENT.squadFeePerSeat
      : BUILDER_CAMP_EVENT.soloFee;
    const totalFee = seats * pricePerSeat;
    const savings = isSquad ? seats * BUILDER_CAMP_EVENT.squadDiscountPerSeat : 0;
    const passId = generatePassId();
    const cleanNotes = typeof notes === "string" ? notes.trim().slice(0, 500) : "";
    const laptopFlag = Boolean(bringingLaptop);
    const lead = sanitizedAttendees[0];

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      console.error("[register] Supabase environment variables are missing.");
      return NextResponse.json(
        { ok: false, message: "Registration service is temporarily unavailable. Please message us on WhatsApp." },
        { status: 500 }
      );
    }

    // Store one row per attendee in existing `enquiries` table (no DB migration required)
    const rowsToInsert = sanitizedAttendees.map((attendee, idx) => {
      const seatTag = isSquad
        ? `Squad Seat ${idx + 1}/${seats} (Lead: ${lead.name})`
        : "Solo Seat (1/1)";
      const messageParts = [
        `Pass ID: ${passId}`,
        `Booking: ${seatTag}`,
        `Role: ${attendee.role}`,
        `Fee Payable at Venue: ₹${pricePerSeat} (Order Total: ₹${totalFee})`,
        `Bringing Laptop: ${laptopFlag ? "Yes" : "No / Needs Guidance"}`,
      ];
      if (cleanNotes && idx === 0) {
        messageParts.push(`Notes: ${cleanNotes}`);
      }

      return {
        name: attendee.name,
        phone: attendee.phone,
        email: attendee.email,
        course_name: BUILDER_CAMP_EVENT.courseName,
        message: messageParts.join(" | "),
      };
    });

    const { error: dbError } = await supabaseAdmin.from("enquiries").insert(rowsToInsert);

    if (dbError) {
      console.error("[register] Supabase insert error:", dbError);
      return NextResponse.json(
        { ok: false, message: "Could not save your reservation. Please try again." },
        { status: 500 }
      );
    }

    // Best-effort emails via Resend (non-blocking if email fails after DB write)
    const resend = getResendClient();
    if (resend) {
      const fromEmail = process.env.RESEND_FROM_EMAIL || "notifications@instudianagaland.com";
      const submittedAt = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

      try {
        const adminHtml = buildEventRegistrationAdminEmailHtml({
          passId,
          eventTitle: `${BUILDER_CAMP_EVENT.eyebrow}: ${BUILDER_CAMP_EVENT.title}`,
          eventDate: `${BUILDER_CAMP_EVENT.dayOfWeek}, ${BUILDER_CAMP_EVENT.dateDisplay}`,
          eventTime: BUILDER_CAMP_EVENT.timeDisplay,
          venue: BUILDER_CAMP_EVENT.venue,
          attendees: sanitizedAttendees,
          pricePerSeat,
          totalFee,
          savings,
          bringingLaptop: laptopFlag,
          notes: cleanNotes || undefined,
          submittedAt,
        });

        await resend.emails.send({
          from: fromEmail,
          to: "instudia.nagaland@gmail.com",
          subject: `${isSquad ? `Squad (${seats})` : "Solo"} Camp Registration: ${lead.name} [${passId}]`,
          html: adminHtml,
        });
      } catch (adminEmailErr) {
        console.error("[register] Admin email notification failed:", adminEmailErr);
      }

      try {
        const passHtml = buildEventRegistrationPassEmailHtml({
          passId,
          eventTitle: `${BUILDER_CAMP_EVENT.eyebrow}: ${BUILDER_CAMP_EVENT.title}`,
          eventDate: `${BUILDER_CAMP_EVENT.dayOfWeek}, ${BUILDER_CAMP_EVENT.dateDisplay}`,
          eventTime: BUILDER_CAMP_EVENT.timeDisplay,
          venue: BUILDER_CAMP_EVENT.venue,
          attendees: sanitizedAttendees,
          pricePerSeat,
          totalFee,
          savings,
        });

        const squadEmails = sanitizedAttendees.slice(1).map((a) => a.email);
        await resend.emails.send({
          from: fromEmail,
          to: lead.email,
          ...(squadEmails.length > 0 ? { cc: squadEmails } : {}),
          subject: `Your Seat Pass (${passId}) — Beyond Vibecoding: Develop AI Agents`,
          html: passHtml,
        });
      } catch (passEmailErr) {
        console.error("[register] Confirmation pass email failed:", passEmailErr);
      }
    }

    return NextResponse.json({
      ok: true,
      passId,
      seats,
      pricePerSeat,
      totalFee,
      savings,
      attendees: sanitizedAttendees,
      message: "Your seat reservation is confirmed!",
    });
  } catch (err) {
    console.error("[register] Unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
