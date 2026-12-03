export function buildEnquiryEmailHtml({
  name,
  phone,
  email,
  courseName,
  message,
  submittedAt,
}: {
  name: string;
  phone: string;
  email: string;
  courseName: string;
  message: string;
  submittedAt: string;
}): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>New Course Enquiry</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:2px solid #000;box-shadow:6px 6px 0 #000;max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:#1B1C1E;padding:32px 40px;">
              <p style="margin:0;color:#C21BFF;font-size:10px;font-weight:900;letter-spacing:0.3em;text-transform:uppercase;margin-bottom:8px;">instudia × Enquiry Alert</p>
              <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:900;letter-spacing:-0.03em;text-transform:uppercase;line-height:1.1;">New Course Enquiry</h1>
            </td>
          </tr>

          <!-- Badge -->
          <tr>
            <td style="padding:0 40px;">
              <table cellpadding="0" cellspacing="0" style="margin-top:-1px;">
                <tr>
                  <td style="background:#C21BFF;padding:6px 16px;">
                    <span style="color:#fff;font-size:10px;font-weight:900;letter-spacing:0.2em;text-transform:uppercase;">Action Required</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 40px 0;">
              <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">
                A new enquiry was submitted on <strong style="color:#1B1C1E;">${submittedAt}</strong>. Here are the details:
              </p>
            </td>
          </tr>

          <!-- Fields -->
          <tr>
            <td style="padding:0 40px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;">
                ${[
                  ["Full Name", name],
                  ["Phone Number", phone],
                  ["Email Address", `<a href="mailto:${email}" style="color:#C21BFF;text-decoration:none;">${email}</a>`],
                  ["Course Interested In", `<strong>${courseName}</strong>`],
                ].map(([label, value], i) => `
                <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f9fafb'};">
                  <td style="padding:14px 20px;border-bottom:1px solid #e5e7eb;width:40%;">
                    <span style="font-size:10px;font-weight:900;color:#9ca3af;text-transform:uppercase;letter-spacing:0.15em;">${label}</span>
                  </td>
                  <td style="padding:14px 20px;border-bottom:1px solid #e5e7eb;">
                    <span style="font-size:14px;font-weight:600;color:#1B1C1E;">${value}</span>
                  </td>
                </tr>`).join("")}
                ${message ? `
                <tr style="background:#ffffff;">
                  <td colspan="2" style="padding:14px 20px;">
                    <span style="display:block;font-size:10px;font-weight:900;color:#9ca3af;text-transform:uppercase;letter-spacing:0.15em;margin-bottom:8px;">Message</span>
                    <span style="font-size:14px;color:#374151;line-height:1.6;white-space:pre-wrap;">${message}</span>
                  </td>
                </tr>` : ""}
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:0 40px 40px;">
              <a href="https://supabase.com/dashboard" style="display:inline-block;background:#1B1C1E;color:#ffffff;text-decoration:none;font-size:12px;font-weight:900;letter-spacing:0.1em;text-transform:uppercase;padding:14px 28px;border:2px solid #000;box-shadow:4px 4px 0 #C21BFF;">
                View in Supabase →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;padding:20px 40px;border-top:2px solid #e5e7eb;">
              <p style="margin:0;font-size:11px;color:#9ca3af;">
                This is an automated notification from instudia. Do not reply to this email.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export function buildHostSeminarEmailHtml({
  institutionName,
  contactPerson,
  designation,
  email,
  phone,
  institutionType,
  preferredTrack,
  deliveryFormat,
  estimatedAudience,
  preferredDate,
  message,
  submittedAt,
}: {
  institutionName: string;
  contactPerson: string;
  designation?: string;
  email: string;
  phone: string;
  institutionType: string;
  preferredTrack: string;
  deliveryFormat: string;
  estimatedAudience: string;
  preferredDate?: string;
  message?: string;
  submittedAt: string;
}): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>New Seminar Booking Request</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:2px solid #000;box-shadow:6px 6px 0 #000;max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:#1B1C1E;padding:32px 40px;">
              <p style="margin:0;color:#C21BFF;font-size:10px;font-weight:900;letter-spacing:0.3em;text-transform:uppercase;margin-bottom:8px;">instudia × Institutional Partnership</p>
              <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:900;letter-spacing:-0.03em;text-transform:uppercase;line-height:1.1;">Seminar Host Request</h1>
            </td>
          </tr>

          <!-- Badge -->
          <tr>
            <td style="padding:0 40px;">
              <table cellpadding="0" cellspacing="0" style="margin-top:-1px;">
                <tr>
                  <td style="background:#FFE01B;padding:6px 16px;border:1px solid #000;">
                    <span style="color:#000;font-size:10px;font-weight:900;letter-spacing:0.2em;text-transform:uppercase;">Priority Institutional Lead</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 40px 0;">
              <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">
                An institution submitted a request to host instudia for a seminar/workshop on <strong style="color:#1B1C1E;">${submittedAt}</strong>.
              </p>
            </td>
          </tr>

          <!-- Fields -->
          <tr>
            <td style="padding:0 40px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;">
                ${[
                  ["Institution / Organization", `<strong>${institutionName}</strong>`],
                  ["Institution Type", institutionType],
                  ["Contact Person", designation ? `${contactPerson} (${designation})` : contactPerson],
                  ["Phone Number", `<a href="tel:${phone}" style="color:#1B1C1E;text-decoration:none;font-weight:700;">${phone}</a>`],
                  ["Email Address", `<a href="mailto:${email}" style="color:#C21BFF;text-decoration:none;">${email}</a>`],
                  ["Selected Track", `<strong>${preferredTrack}</strong>`],
                  ["Delivery Format", deliveryFormat],
                  ["Estimated Audience", estimatedAudience],
                  ["Preferred Timeline/Date", preferredDate || "Flexible"],
                ].map(([label, value], i) => `
                <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f9fafb'};">
                  <td style="padding:12px 18px;border-bottom:1px solid #e5e7eb;width:40%;">
                    <span style="font-size:10px;font-weight:900;color:#9ca3af;text-transform:uppercase;letter-spacing:0.15em;">${label}</span>
                  </td>
                  <td style="padding:12px 18px;border-bottom:1px solid #e5e7eb;">
                    <span style="font-size:14px;font-weight:600;color:#1B1C1E;">${value}</span>
                  </td>
                </tr>`).join("")}
                ${message ? `
                <tr style="background:#ffffff;">
                  <td colspan="2" style="padding:14px 18px;">
                    <span style="display:block;font-size:10px;font-weight:900;color:#9ca3af;text-transform:uppercase;letter-spacing:0.15em;margin-bottom:8px;">Special Requirements / Message</span>
                    <span style="font-size:14px;color:#374151;line-height:1.6;white-space:pre-wrap;">${message}</span>
                  </td>
                </tr>` : ""}
              </table>
            </td>
          </tr>

          <!-- CTA Buttons -->
          <tr>
            <td style="padding:0 40px 40px;">
              <a href="https://wa.me/91${phone.replace(/\D/g, '').slice(-10)}" style="display:inline-block;background:#25D366;color:#ffffff;text-decoration:none;font-size:12px;font-weight:900;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;border:2px solid #000;box-shadow:4px 4px 0 #000;margin-right:12px;">
                Chat on WhatsApp →
              </a>
              <a href="mailto:${email}?subject=instudia%20Seminar%20at%20${encodeURIComponent(institutionName)}" style="display:inline-block;background:#1B1C1E;color:#ffffff;text-decoration:none;font-size:12px;font-weight:900;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;border:2px solid #000;box-shadow:4px 4px 0 #C21BFF;">
                Reply via Email →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;padding:20px 40px;border-top:2px solid #e5e7eb;">
              <p style="margin:0;font-size:11px;color:#9ca3af;">
                Automated institutional dispatch from instudia host portal.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export function buildReviewEmailHtml({
  type,
  name,
  role,
  course,
  rating,
  smartTags = [],
  feedback,
  phone,
  email,
  submittedAt,
}: {
  type: "positive_review" | "private_feedback";
  name: string;
  role: "student" | "parent";
  course: string;
  rating: number;
  smartTags?: string[];
  feedback: string;
  phone?: string;
  email?: string;
  submittedAt: string;
}): string {
  const isPositive = type === "positive_review";
  const starsDisplay = "★".repeat(rating) + "☆".repeat(5 - rating);
  const roleLabel = role === "parent" ? "Parent" : "Student";
  const cleanPhone = phone ? phone.replace(/\D/g, "").slice(-10) : "";

  const rows: [string, string][] = [
    ["Full Name", `<strong>${name}</strong>`],
    ["Role", `<strong>${roleLabel}</strong>`],
    ["Course / Program", `<strong>${course}</strong>`],
    ["Star Rating", `<span style="font-size:18px;color:#F59E0B;letter-spacing:2px;">${starsDisplay}</span> (${rating}/5)`],
  ];
  if (phone) {
    rows.push(["Phone Number", `<a href="tel:${phone}" style="color:#1B1C1E;text-decoration:none;font-weight:700;">${phone}</a>`]);
  }
  if (email) {
    rows.push(["Email Address", `<a href="mailto:${email}" style="color:#C21BFF;text-decoration:none;">${email}</a>`]);
  }

  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${isPositive ? "New Google Review Drafted" : "Urgent: Private Feedback Received"}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:2px solid #000;box-shadow:6px 6px 0 #000;max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:#1B1C1E;padding:32px 40px;">
              <p style="margin:0;color:#C21BFF;font-size:10px;font-weight:900;letter-spacing:0.3em;text-transform:uppercase;margin-bottom:8px;">
                instudia × ${isPositive ? "Google Review Funnel" : "Direct Quality Feedback"}
              </p>
              <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:900;letter-spacing:-0.03em;text-transform:uppercase;line-height:1.1;">
                ${isPositive ? `New Review (${starsDisplay})` : `Private Feedback (${starsDisplay})`}
              </h1>
            </td>
          </tr>

          <!-- Badge -->
          <tr>
            <td style="padding:0 40px;">
              <table cellpadding="0" cellspacing="0" style="margin-top:-1px;">
                <tr>
                  <td style="background:${isPositive ? "#FFE01B" : "#EF4444"};padding:6px 16px;border:1px solid #000;">
                    <span style="color:${isPositive ? "#000" : "#fff"};font-size:10px;font-weight:900;letter-spacing:0.2em;text-transform:uppercase;">
                      ${isPositive ? "Google Review Prompted" : "Action Required • Contact Follow-Up"}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body introduction -->
          <tr>
            <td style="padding:32px 40px 0;">
              <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">
                ${
                  isPositive
                    ? `A <strong>${roleLabel}</strong> completed the review flow on <strong style="color:#1B1C1E;">${submittedAt}</strong> and was directed to Google Reviews.`
                    : `A <strong>${roleLabel}</strong> submitted constructive private feedback on <strong style="color:#1B1C1E;">${submittedAt}</strong>.`
                }
              </p>
            </td>
          </tr>

          <!-- Fields -->
          <tr>
            <td style="padding:0 40px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;">
                ${rows
                  .map(([label, value], i) => `
                <tr style="background:${i % 2 === 0 ? "#ffffff" : "#f9fafb"};">
                  <td style="padding:12px 18px;border-bottom:1px solid #e5e7eb;width:38%;">
                    <span style="font-size:10px;font-weight:900;color:#9ca3af;text-transform:uppercase;letter-spacing:0.15em;">${label}</span>
                  </td>
                  <td style="padding:12px 18px;border-bottom:1px solid #e5e7eb;">
                    <span style="font-size:14px;font-weight:600;color:#1B1C1E;">${value}</span>
                  </td>
                </tr>`).join("")}

                ${smartTags && smartTags.length > 0 ? `
                <tr style="background:#ffffff;">
                  <td style="padding:12px 18px;border-bottom:1px solid #e5e7eb;vertical-align:top;">
                    <span style="font-size:10px;font-weight:900;color:#9ca3af;text-transform:uppercase;letter-spacing:0.15em;">Highlights / Tags</span>
                  </td>
                  <td style="padding:12px 18px;border-bottom:1px solid #e5e7eb;">
                    ${smartTags
                      .map(
                        (tag) =>
                          `<span style="display:inline-block;background:#F3E8FF;color:#7E22CE;font-size:11px;font-weight:700;padding:4px 10px;border-radius:12px;margin:2px 4px 2px 0;">${tag}</span>`
                      )
                      .join("")}
                  </td>
                </tr>` : ""}

                ${feedback ? `
                <tr style="background:#ffffff;">
                  <td colspan="2" style="padding:16px 18px;">
                    <span style="display:block;font-size:10px;font-weight:900;color:#9ca3af;text-transform:uppercase;letter-spacing:0.15em;margin-bottom:8px;">
                      ${isPositive ? "Drafted Review Text" : "Constructive Feedback Details"}
                    </span>
                    <div style="background:#F9FAFB;border-left:4px solid ${isPositive ? "#C21BFF" : "#EF4444"};padding:12px 16px;font-size:14px;color:#1F2937;line-height:1.6;white-space:pre-wrap;">
                      "${feedback}"
                    </div>
                  </td>
                </tr>` : ""}
              </table>
            </td>
          </tr>

          <!-- Action Buttons -->
          ${cleanPhone ? `
          <tr>
            <td style="padding:0 40px 40px;">
              <a href="https://wa.me/91${cleanPhone}" style="display:inline-block;background:#25D366;color:#ffffff;text-decoration:none;font-size:12px;font-weight:900;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;border:2px solid #000;box-shadow:4px 4px 0 #000;margin-right:12px;">
                Chat on WhatsApp →
              </a>
              ${email ? `
              <a href="mailto:${email}?subject=instudia%20Feedback%20Follow-up" style="display:inline-block;background:#1B1C1E;color:#ffffff;text-decoration:none;font-size:12px;font-weight:900;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;border:2px solid #000;box-shadow:4px 4px 0 #C21BFF;">
                Reply via Email →
              </a>` : ""}
            </td>
          </tr>` : ""}

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;padding:20px 40px;border-top:2px solid #e5e7eb;">
              <p style="margin:0;font-size:11px;color:#9ca3af;">
                Automated notification from instudia Google Review Portal.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface EventAttendeeEmailItem {
  name: string;
  email: string;
  phone: string;
  role: string;
}

export function buildEventRegistrationAdminEmailHtml({
  passId,
  eventTitle,
  eventDate,
  eventTime,
  venue,
  attendees,
  pricePerSeat,
  totalFee,
  savings,
  bringingLaptop,
  notes,
  submittedAt,
}: {
  passId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  attendees: EventAttendeeEmailItem[];
  pricePerSeat: number;
  totalFee: number;
  savings: number;
  bringingLaptop: boolean;
  notes?: string;
  submittedAt: string;
}): string {
  const isSquad = attendees.length > 1;
  const lead = attendees[0];
  const cleanLeadPhone = lead.phone.replace(/\D/g, "").slice(-10);

  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>New Event Registration: ${escapeHtml(passId)}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="620" cellpadding="0" cellspacing="0" style="background:#ffffff;border:2px solid #000;box-shadow:6px 6px 0 #000;max-width:620px;width:100%;">
          <tr>
            <td style="background:#1B1C1E;padding:28px 36px;">
              <p style="margin:0;color:#58FF1B;font-size:10px;font-weight:900;letter-spacing:0.25em;text-transform:uppercase;margin-bottom:8px;">instudia × Builder Camp Registration</p>
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:900;letter-spacing:-0.02em;line-height:1.2;">${escapeHtml(eventTitle)}</h1>
              <p style="margin:8px 0 0;color:#d1d5db;font-size:13px;">${escapeHtml(eventDate)} • ${escapeHtml(eventTime)}</p>
            </td>
          </tr>

          <tr>
            <td style="padding:0 36px;">
              <table cellpadding="0" cellspacing="0" style="margin-top:-1px;">
                <tr>
                  <td style="background:${isSquad ? "#C21BFF" : "#FFE01B"};padding:6px 14px;border:1px solid #000;">
                    <span style="color:${isSquad ? "#ffffff" : "#000000"};font-size:10px;font-weight:900;letter-spacing:0.15em;text-transform:uppercase;">
                      ${isSquad ? `SQUAD (${attendees.length} SEATS)` : "SOLO (1 SEAT)"} • PASS ${escapeHtml(passId)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 36px 16px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;">
                <tr style="background:#f9fafb;">
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;width:38%;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;">Total Payable at Venue</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:15px;font-weight:900;color:#1B1C1E;">
                    ₹${totalFee.toLocaleString("en-IN")} (${attendees.length} × ₹${pricePerSeat})${savings > 0 ? ` — Saved ₹${savings}` : ""}
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;">Bringing Laptop</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;font-weight:700;color:#1B1C1E;">${bringingLaptop ? "Yes" : "Needs guidance / No"}</td>
                </tr>
                <tr style="background:#f9fafb;">
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;">Submitted At</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#374151;">${escapeHtml(submittedAt)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 16px;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;">Venue</td>
                  <td style="padding:10px 16px;font-size:13px;color:#374151;">${escapeHtml(venue)}</td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:8px 36px 24px;">
              <p style="margin:0 0 10px;font-size:11px;font-weight:900;color:#1B1C1E;text-transform:uppercase;letter-spacing:0.12em;">Registered Attendees (${attendees.length})</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-collapse:collapse;">
                <tr style="background:#1B1C1E;color:#ffffff;">
                  <th align="left" style="padding:9px 12px;font-size:10px;text-transform:uppercase;">#</th>
                  <th align="left" style="padding:9px 12px;font-size:10px;text-transform:uppercase;">Name</th>
                  <th align="left" style="padding:9px 12px;font-size:10px;text-transform:uppercase;">Role</th>
                  <th align="left" style="padding:9px 12px;font-size:10px;text-transform:uppercase;">Phone</th>
                  <th align="left" style="padding:9px 12px;font-size:10px;text-transform:uppercase;">Email</th>
                </tr>
                ${attendees
                  .map(
                    (a, idx) => `
                <tr style="background:${idx % 2 === 0 ? "#ffffff" : "#f9fafb"};">
                  <td style="padding:9px 12px;border-top:1px solid #e5e7eb;font-size:12px;font-weight:700;">${idx + 1}</td>
                  <td style="padding:9px 12px;border-top:1px solid #e5e7eb;font-size:13px;font-weight:700;color:#1B1C1E;">${escapeHtml(a.name)}${idx === 0 && isSquad ? " (Lead)" : ""}</td>
                  <td style="padding:9px 12px;border-top:1px solid #e5e7eb;font-size:12px;color:#4b5563;">${escapeHtml(a.role)}</td>
                  <td style="padding:9px 12px;border-top:1px solid #e5e7eb;font-size:12px;color:#1B1C1E;">${escapeHtml(a.phone)}</td>
                  <td style="padding:9px 12px;border-top:1px solid #e5e7eb;font-size:12px;"><a href="mailto:${escapeHtml(a.email)}" style="color:#C21BFF;text-decoration:none;">${escapeHtml(a.email)}</a></td>
                </tr>`
                  )
                  .join("")}
              </table>
              ${notes ? `
              <div style="margin-top:14px;background:#f9fafb;border-left:4px solid #FFE01B;padding:10px 14px;">
                <span style="display:block;font-size:10px;font-weight:900;color:#6b7280;text-transform:uppercase;margin-bottom:4px;">Attendee Note</span>
                <span style="font-size:13px;color:#1B1C1E;white-space:pre-wrap;">${escapeHtml(notes)}</span>
              </div>` : ""}
            </td>
          </tr>

          <tr>
            <td style="padding:0 36px 32px;">
              <a href="https://wa.me/91${cleanLeadPhone}" style="display:inline-block;background:#25D366;color:#ffffff;text-decoration:none;font-size:12px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;padding:12px 22px;border:2px solid #000;box-shadow:4px 4px 0 #000;">
                Message ${escapeHtml(lead.name)} on WhatsApp →
              </a>
            </td>
          </tr>

          <tr>
            <td style="background:#f9fafb;padding:16px 36px;border-top:2px solid #e5e7eb;">
              <p style="margin:0;font-size:11px;color:#9ca3af;">Automated event alert from instudia (/register).</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export function buildEventRegistrationPassEmailHtml({
  passId,
  eventTitle,
  eventDate,
  eventTime,
  venue,
  attendees,
  pricePerSeat,
  totalFee,
  savings,
}: {
  passId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  attendees: EventAttendeeEmailItem[];
  pricePerSeat: number;
  totalFee: number;
  savings: number;
}): string {
  const lead = attendees[0];
  const isSquad = attendees.length > 1;
  const waConfirmText = encodeURIComponent(
    `Hi instudia! I've reserved ${attendees.length} seat(s) for Beyond Vibecoding: Develop AI Agents (Dec 12). Pass ID: ${passId} | Name: ${lead.name}`
  );

  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Your Seat Pass — ${escapeHtml(eventTitle)}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:2px solid #000;box-shadow:6px 6px 0 #000;max-width:600px;width:100%;">
          <tr>
            <td style="height:6px;background:linear-gradient(90deg,#58FF1B 0%,#FF1B58 33%,#C21BFF 66%,#FFE01B 100%);"></td>
          </tr>
          <tr>
            <td style="background:#101116;padding:28px 36px;">
              <p style="margin:0;color:#FFE01B;font-size:10px;font-weight:900;letter-spacing:0.25em;text-transform:uppercase;margin-bottom:8px;">SEAT RESERVED • DIGITAL PASS</p>
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:900;line-height:1.2;">${escapeHtml(eventTitle)}</h1>
              <p style="margin:8px 0 0;color:#d1d5db;font-size:13px;">One-day exclusive hands-on Builder camp by <strong style="color:#ffffff;">instudia</strong></p>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 36px 8px;">
              <p style="margin:0 0 16px;color:#1B1C1E;font-size:15px;line-height:1.6;">
                Hi <strong>${escapeHtml(lead.name)}</strong>, your ${isSquad ? `squad's (${attendees.length} seats)` : "seat"} reservation is confirmed! Show this Pass ID at the check-in desk on event day.
              </p>

              <table width="100%" cellpadding="0" cellspacing="0" style="background:#101116;border:2px solid #000;margin-bottom:20px;">
                <tr>
                  <td style="padding:18px 22px;">
                    <span style="display:block;font-size:10px;font-weight:800;letter-spacing:0.2em;color:#58FF1B;text-transform:uppercase;">Pass ID</span>
                    <span style="display:block;font-size:22px;font-weight:900;color:#ffffff;letter-spacing:0.06em;margin-top:4px;">${escapeHtml(passId)}</span>
                  </td>
                  <td align="right" style="padding:18px 22px;">
                    <span style="display:block;font-size:10px;font-weight:800;letter-spacing:0.15em;color:#9ca3af;text-transform:uppercase;">Pay at Venue</span>
                    <span style="display:block;font-size:20px;font-weight:900;color:#FFE01B;margin-top:4px;">₹${totalFee.toLocaleString("en-IN")}</span>
                    <span style="display:block;font-size:11px;color:#d1d5db;">${attendees.length} × ₹${pricePerSeat}${savings > 0 ? ` (Squad discount applied)` : ""}</span>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;margin-bottom:20px;">
                <tr style="background:#f9fafb;">
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;width:30%;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;">Date</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;font-weight:700;color:#1B1C1E;">${escapeHtml(eventDate)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;">Time</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;font-weight:700;color:#1B1C1E;">${escapeHtml(eventTime)}</td>
                </tr>
                <tr style="background:#f9fafb;">
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;">Venue</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#1B1C1E;">${escapeHtml(venue)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 16px;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;">What to Bring</td>
                  <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#1B1C1E;">Your laptop + charger (hands-on builder session)</td>
                </tr>
              </table>

              <p style="margin:0 0 8px;font-size:11px;font-weight:900;color:#6b7280;text-transform:uppercase;letter-spacing:0.12em;">Attendee Roster</p>
              <ul style="margin:0 0 22px;padding-left:18px;color:#1B1C1E;font-size:13px;line-height:1.7;">
                ${attendees.map((a) => `<li><strong>${escapeHtml(a.name)}</strong> (${escapeHtml(a.role)})</li>`).join("")}
              </ul>
            </td>
          </tr>

          <tr>
            <td style="padding:0 36px 30px;">
              <a href="https://wa.me/918798587779?text=${waConfirmText}" style="display:inline-block;background:#25D366;color:#ffffff;text-decoration:none;font-size:12px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;padding:12px 22px;border:2px solid #000;box-shadow:4px 4px 0 #000;">
                Questions? Chat on WhatsApp →
              </a>
            </td>
          </tr>

          <tr>
            <td style="background:#f9fafb;padding:16px 36px;border-top:2px solid #e5e7eb;">
              <p style="margin:0;font-size:11px;color:#6b7280;">
                instudia, First Floor Vikiye Center, Fellowship Colony, Dimapur, Nagaland • +91 8798 587 779 • www.instudianagaland.com
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}
