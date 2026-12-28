import nodemailer, { type Transporter } from "nodemailer"

const isProduction = process.env.NODE_ENV === "production"

function createTransporter(): Transporter | null {
  if (process.env.SMTP_TRANSPORT === "sendmail") {
    return nodemailer.createTransport({
      sendmail: true,
      newline: "unix",
    })
  }

  const smtpHost = process.env.SMTP_HOST?.trim()
  if (!smtpHost) return null

  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS
  const auth = user && pass ? { user, pass } : undefined

  return nodemailer.createTransport({
    host: smtpHost,
    port: Number(process.env.SMTP_PORT ?? (auth ? 587 : 25)),
    secure: process.env.SMTP_SECURE === "true",
    auth,
    tls:
      process.env.SMTP_TLS_REJECT_UNAUTHORIZED === "false"
        ? { rejectUnauthorized: false }
        : undefined,
  })
}

const transporter = createTransporter()

export function isEmailDeliveryConfigured(): boolean {
  return transporter != null
}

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
    if (isProduction) {
      throw new Error(
        "Email is not configured. Set SMTP_HOST or SMTP_TRANSPORT=sendmail on the server.",
      )
    }
    console.info(
      `[auth] SMTP not configured — verification code for ${to}: ${code}`,
    )
    return
  }

  const from =
    process.env.SMTP_FROM?.trim() ??
    process.env.SMTP_USER?.trim() ??
    "noreply@pellegri.no"

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
  })
}