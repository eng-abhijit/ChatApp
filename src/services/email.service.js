import { sendEmail } from "../utils/sendEmail.js";

export const sendOtpEmail = async (email, otp) => {
  await sendEmail({
    to: email,
    subject: "Your ChatApp verification code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Verify your email</h2>
        <p>Your one-time verification code is:</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px;">${otp}</p>
        <p>This code expires in 5 minutes. If you didn't request this, you can ignore this email.</p>
      </div>
    `,
  });
};
