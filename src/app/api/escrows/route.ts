import { NextResponse } from "next/server";
import { createEscrow, listEscrows } from "@/lib/store";

export async function GET() {
  return NextResponse.json(listEscrows());
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const amountXlm = Number(body.amountXlm);
  if (!body.payerName || !body.payeeName || !(amountXlm > 0)) {
    return NextResponse.json({ error: "payerName, payeeName and positive amountXlm required" }, { status: 400 });
  }
  const escrow = createEscrow({
    payerName: String(body.payerName).slice(0, 60),
    payerCountry: String(body.payerCountry || "Nigeria").slice(0, 40),
    payeeName: String(body.payeeName).slice(0, 60),
    payeeCountry: String(body.payeeCountry || "Ghana").slice(0, 40),
    amountXlm,
    purpose: String(body.purpose || "Cross-border payment").slice(0, 120),
  });
  return NextResponse.json({ escrow }, { status: 201 });
}
