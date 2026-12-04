import { Resend } from "resend";
import {
    RESEND_API_KEY,
    CONTACT_TO_EMAIL,
    RESEND_FROM_EMAIL,
} from "astro:env/server";

export const prerender = false;

const escapeHtml = (value) =>
    value.replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character]);

const createContactEmailHtml = ({ name, email, message }) => `
<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background-color:#eff6ff;font-family:Arial,Helvetica,sans-serif;color:#17324d;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#ffffff;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:28px 32px;background-color:#1e3a8a;color:#ffffff;">
          <div style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#fde047;">Minu Computer Cafe</div>
          <h1 style="margin:10px 0 0;font-size:24px;line-height:1.3;">New website message</h1>
        </td>
      </tr>
      <tr>
        <td style="height:5px;background-color:#22c55e;font-size:0;line-height:0;">&nbsp;</td>
      </tr>
      <tr>
        <td style="padding:28px 32px;">
          <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">You received a new message through your contact form.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
            <tr>
              <td style="padding:0 0 12px;font-size:14px;"><strong style="color:#1e3a8a;">From</strong><br>${escapeHtml(name)}</td>
            </tr>
            <tr>
              <td style="font-size:14px;"><strong style="color:#1e3a8a;">Email</strong><br><a href="mailto:${escapeHtml(email)}" style="color:#2563eb;">${escapeHtml(email)}</a></td>
            </tr>
          </table>
          <div style="padding:18px 20px;background-color:#f0fdf4;border-left:4px solid #22c55e;border-radius:8px;font-size:15px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;">${escapeHtml(message)}</div>
          <p style="margin:24px 0 0;font-size:13px;color:#64748b;">You can reply directly to this email to respond to ${escapeHtml(name)}.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

export async function POST({ request, redirect }) {
    const formData = await request.formData();

    if (formData.get("website")) {
        return redirect("/thanks", 303);
    }

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (
        !name ||
        !emailLooksValid ||
        !message ||
        name.length > 100 ||
        message.length > 2000
    ) {
        return redirect("/error", 303);
    }

    if (!RESEND_API_KEY || !CONTACT_TO_EMAIL) {
        console.error("Missing RESEND_API_KEY or CONTACT_TO_EMAIL");
        return redirect("/error", 303);
    }

    try {
        const resend = new Resend(RESEND_API_KEY);
        const { error } = await resend.emails.send({
            from: RESEND_FROM_EMAIL || "Website Contact <onboarding@resend.dev>",
            to: CONTACT_TO_EMAIL,
            replyTo: email,
            subject: "New website contact message",
            text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
            html: createContactEmailHtml({ name, email, message }),
        });

        if (error) {
            console.error("Resend error:", error);
            return redirect("/error", 303);
        }
    } catch (error) {
        console.error("Contact email request failed:", error);
        return redirect("/error", 303);
    }

    return redirect("/thanks", 303);
}