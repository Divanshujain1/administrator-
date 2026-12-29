import Razorpay from "razorpay";
import dotenv from "dotenv";

dotenv.config();

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;
const mode = process.env.RAZORPAY_MODE?.trim().toLowerCase();

const razorpay = keyId && keySecret ? new Razorpay({ key_id: keyId, key_secret: keySecret }) : null;

export const getRazorpayClient = () => {
  if (!razorpay) {
    throw new Error("Razorpay is not configured");
  }
  if (mode === "test" && !keyId.startsWith("rzp_test_")) {
    throw new Error("RAZORPAY_MODE=test requires a Razorpay test key ID (rzp_test_...)");
  }
  return razorpay;
};
