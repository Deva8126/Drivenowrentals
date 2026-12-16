import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const amountInRupees = Number(body.amount);
    const carName = String(body.carName || "DriveNow Car Rental");
    const carId = String(body.carId || "");
    const bookingCode = String(body.bookingCode || `DN-${Date.now()}`);

    if (!amountInRupees || amountInRupees <= 0) {
      return NextResponse.json(
        { error: "Invalid payment amount" },
        { status: 400 }
      );
    }

    const stripeSecret = process.env.STRIPE_SECRET_KEY;
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    if (
      stripeSecret &&
      !stripeSecret.includes("your_stripe_secret") &&
      stripeSecret.startsWith("sk_")
    ) {
      const params = new URLSearchParams();
      params.append("mode", "payment");
      params.append(
        "success_url",
        `${appUrl}/book/${carId}?stripe_status=success&session_id={CHECKOUT_SESSION_ID}`
      );
      params.append("cancel_url", `${appUrl}/book/${carId}?stripe_status=cancelled`);
      params.append("line_items[0][price_data][currency]", "inr");
      params.append("line_items[0][price_data][product_data][name]", carName);
      params.append(
        "line_items[0][price_data][product_data][description]",
        `Booking Reference ${bookingCode}`
      );
      params.append(
        "line_items[0][price_data][unit_amount]",
        String(Math.round(amountInRupees * 100))
      );
      params.append("line_items[0][quantity]", "1");

      const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeSecret}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      });

      const session = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: session.error?.message || "Stripe session creation failed" },
          { status: 400 }
        );
      }

      return NextResponse.json({
        mode: "live",
        sessionId: session.id,
        checkoutUrl: session.url,
      });
    }

    // Sandbox Stripe simulation when keys are not configured
    return NextResponse.json({
      mode: "sandbox",
      sessionId: `cs_test_DN_${Date.now()}`,
      paymentIntentId: `pi_test_DN_${Date.now()}`,
    });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { error: "Unable to initialize Stripe checkout" },
      { status: 500 }
    );
  }
}
