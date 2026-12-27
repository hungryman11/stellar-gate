import { NextResponse } from "next/server";
import { approveParty, refund, release, runScreening } from "@/lib/store";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  let result: Record<string, unknown> & { status?: number };
  switch (body.action) {
    case "screen":
      result = runScreening(id);
      break;
    case "approve_payer":
      result = approveParty(id, "payer");
      break;
    case "approve_payee":
      result = approveParty(id, "payee");
      break;
    case "release":
      result = await release(id);
      break;
    case "refund":
      result = await refund(id);
      break;
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  const status = typeof result.status === "number" ? result.status : 200;
  const { status: _s, ...rest } = result;
  return NextResponse.json(rest, { status });
}
