import { NextResponse } from "next/server";
import { z } from "zod";
import { AiConfigSchema, analyzeRuleWithOptionalAI } from "@/lib/ai/rule-interpreter";
import { getDomain } from "@/lib/engine/domains";

const RequestSchema = z.object({
  domainId: z.enum(["scaling", "linear", "kinematics", "circuits", "bayes"]),
  text: z.string().trim().min(1).max(500),
  confidence: z.number().min(0).max(100).optional(),
  aiConfig: AiConfigSchema.optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const domain = getDomain(parsed.data.domainId);
    const response = await analyzeRuleWithOptionalAI({
      domain,
      text: parsed.data.text,
      confidence: parsed.data.confidence,
      aiConfig: parsed.data.aiConfig,
    });

    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to analyze rule";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
