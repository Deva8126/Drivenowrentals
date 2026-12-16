import { NextResponse } from "next/server";
import Razorpay from "razorpay";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const amountInRupees = Number(body.amount);
    const receipt = String(body.receipt || `rcpt_${Date.now()}`);

    if (!amountInRupees || amountInRupees <= 0) {
      return NextResponse.json(
        { error: "Invalid payment amount" },
        { status: 400 }
      );
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (
      keyId &&
      keySecret &&
      !keyId.includes("your_key_id") &&
      !keySecret.includes("your_razorpay_key_secret")
    ) {
      const razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });

      const order = await razorpay.orders.create({
        amount: Math.round(amountInRupees * 100),
        currency: "INR",
        receipt,
      });

      return NextResponse.json({
        mode: "live",
        keyId,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
      });
    }

    // Fallback test order when Razorpay environment keys are not yet configured
    return NextResponse.json({
      mode: "sandbox",
      keyId: "rzp_test_drivenow_demo",
      orderId: `order_DN_${Date.now()}`,
      amount: Math.round(amountInRupees * 100),
      currency: "INR",
    });
  } catch (err) {
    console.error("Razorpay create-order error:", err);
    return NextResponse.json(
      { error: "Unable to create Razorpay order" },
      { status: 500 }
    );
  }
}
