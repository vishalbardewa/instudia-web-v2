import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { auth as googleAuth, sheets as googleSheets } from "googleapis/build/src/apis/sheets";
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
const SPREADSHEET_ID =
  process.env.GOOGLE_SHEET_ID || "1CGcvOhNduvkwOYAtcG5v3lzJUnxUu8XbtGULdylDhiI";
const REGISTRATION_SHEET_TAB = "EventRegistrations";
const REGISTRATION_SHEET_HEADERS = [
  "Submitted At",
  "Pass ID",
  "Booking Type",
  "Seats",
  "Fee / Seat (INR)",
  "Total Payable (INR)",
  "Attendee Name",
  "Role",
  "Phone",
  "Email",
  "Bringing Laptop",
];

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: init?.signal ?? AbortSignal.timeout(4500),
        }),
    },
  });
}

function getResendClient() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function getGoogleSheetsClient() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;
  if (clientEmail && privateKey) {
    try {
      const auth = new googleAuth.GoogleAuth({
        credentials: {
          client_email: clientEmail,
          private_key: privateKey.replace(/\\n/g, "\n"),
        },
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
      });
      return googleSheets({ version: "v4", auth });
    } catch (err) {
      console.error("[register] Failed to init Google Sheets client:", err);
    }
  }

  const credJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (credJson) {
    try {
      const credentials = JSON.parse(credJson);
      const auth = new googleAuth.GoogleAuth({
        credentials,
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
      });
      return googleSheets({ version: "v4", auth });
    } catch (err) {
      console.error("[register] Failed to parse GOOGLE_SERVICE_ACCOUNT_JSON:", err);
    }
  }

  return null;
}

async function appendRegistrationsToSheet(
  rows: (string | number)[][]
): Promise<boolean> {
  const client = getGoogleSheetsClient();
  if (!client) return false;

  try {
    const meta = await client.spreadsheets.get({
      spreadsheetId: SPREADSHEET_ID,
      fields: "sheets.properties.title",
    });

    const hasTab = meta.data.sheets?.some(
      (s) => s.properties?.title === REGISTRATION_SHEET_TAB
    );

    if (!hasTab) {
      await client.spreadsheets.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        requestBody: {
          requests: [{ addSheet: { properties: { title: REGISTRATION_SHEET_TAB } } }],
        },
      });
    }

    const headerCheck = await client.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${REGISTRATION_SHEET_TAB}!A1:K1`,
    });

    const firstRow = headerCheck.data.values?.[0];
    if (!firstRow || firstRow.length === 0) {
      await client.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `${REGISTRATION_SHEET_TAB}!A1:K1`,
        valueInputOption: "RAW",
        requestBody: { values: [REGISTRATION_SHEET_HEADERS] },
      });
    }

    await client.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: `${REGISTRATION_SHEET_TAB}!A:K`,
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: rows },
    });

    return true;
  } catch (err) {
    console.error("[register] Google Sheets sync error:", err);
    return false;
  }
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
          {
            ok: false,
            message: `Duplicate email (${email}) in the same squad. Please use each member's email.`,
          },
          { status: 400 }
        );
      }

      if (seenPhones.has(cleanPhone)) {
        return NextResponse.json(
          {
            ok: false,
            message: `Duplicate phone number (${cleanPhone}) in the same squad. Please use each member's number.`,
          },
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
    const submittedAt = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    // Prepare Supabase rows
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

    // Prepare Google Sheets rows
    const sheetRows = sanitizedAttendees.map((attendee, idx) => [
      submittedAt,
      passId,
      isSquad ? `Squad (${idx + 1}/${seats})` : "Solo",
      seats,
      pricePerSeat,
      totalFee,
      attendee.name,
      attendee.role,
      attendee.phone,
      attendee.email,
      laptopFlag ? "Yes" : "No",
    ]);

    // Execute all storage & email sinks in parallel so a dead Supabase host never blocks Resend/Sheets
    const supabaseAdmin = getSupabaseAdmin();
    const resend = getResendClient();
    const fromEmail = process.env.RESEND_FROM_EMAIL || "notifications@instudianagaland.com";
    const adminEmail = process.env.ADMIN_EMAIL || "instudia.nagaland@gmail.com";

    const supabasePromise = (async (): Promise<boolean> => {
      if (!supabaseAdmin) return false;
      try {
        const { error: dbError } = await supabaseAdmin.from("enquiries").insert(rowsToInsert);
        if (dbError) {
          console.error("[register] Supabase insert error:", dbError);
          return false;
        }
        return true;
      } catch (err) {
        console.error("[register] Supabase unexpected error:", err);
        return false;
      }
    })();

    const sheetsPromise = appendRegistrationsToSheet(sheetRows);

    const adminEmailPromise = (async (): Promise<boolean> => {
      if (!resend) return false;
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

        const result = await resend.emails.send({
          from: fromEmail,
          to: adminEmail,
          subject: `${isSquad ? `Squad (${seats})` : "Solo"} Camp Registration: ${lead.name} [${passId}]`,
          html: adminHtml,
        });

        if (result.error) {
          console.error("[register] Admin Resend error:", result.error);
          return false;
        }
        return true;
      } catch (err) {
        console.error("[register] Admin email notification failed:", err);
        return false;
      }
    })();

    const passEmailPromise = (async (): Promise<boolean> => {
      if (!resend) return false;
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
        const result = await resend.emails.send({
          from: fromEmail,
          to: lead.email,
          ...(squadEmails.length > 0 ? { cc: squadEmails } : {}),
          subject: `Your Seat Pass (${passId}) — Beyond Vibecoding: Develop AI Agents`,
          html: passHtml,
        });

        if (result.error) {
          console.error("[register] Pass Resend error:", result.error);
          return false;
        }
        return true;
      } catch (err) {
        console.error("[register] Confirmation pass email failed:", err);
        return false;
      }
    })();

    const [supabaseOk, sheetsOk, adminEmailOk, passEmailOk] = await Promise.all([
      supabasePromise,
      sheetsPromise,
      adminEmailPromise,
      passEmailPromise,
    ]);

    // Succeed as long as at least one durable/notification channel recorded the reservation
    const anyRecorded = supabaseOk || sheetsOk || adminEmailOk;
    if (!anyRecorded) {
      console.error("[register] All storage and notification sinks failed.", {
        supabaseOk,
        sheetsOk,
        adminEmailOk,
        passEmailOk,
      });
      return NextResponse.json(
        {
          ok: false,
          message:
            "Could not record your reservation right now. Please tap WhatsApp below to lock your seat directly.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      passId,
      seats,
      pricePerSeat,
      totalFee,
      savings,
      attendees: sanitizedAttendees,
      synced: {
        supabase: supabaseOk,
        sheets: sheetsOk,
        adminEmail: adminEmailOk,
        passEmail: passEmailOk,
      },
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
