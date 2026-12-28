import nodemailer from "nodemailer"

const smtpHost = process.env.SMTP_HOST
const smtpConfigured =
  Boolean(smtpHost) &&
  Boolean(process.env.SMTP_USER) &&
  Boolean(process.env.SMTP_PASS)

const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null

export async function sendVerificationEmail(
  to: string,
  code: string,
  nickname: string,
): Promise<void> {
  const subject = "Your Life Tracker sign-in code"
  const text = `Hi ${nickname},

Your verification code is: ${code}

It expires in 15 minutes. If you did not request this, you can ignore this email.

— Life Tracker`

  if (!transporter) {
    console.info(
      `[auth] SMTP not configured — verification code for ${to}: ${code}`,
    )
    return
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
    to,
    subject,
    text,
  })
}