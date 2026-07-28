import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { callLovableAI } from "./ai-gateway.server";

const AnswersSchema = z.object({
  age: z.string().max(20),
  gender: z.string().max(30).optional().default(""),
  skinType: z.string().max(40),
  concerns: z.array(z.string().max(60)).max(15),
  sensitivity: z.string().max(40),
  allergies: z.string().max(500).optional().default(""),
  medicalConditions: z.string().max(500).optional().default(""),
  currentProducts: z.string().max(1000).optional().default(""),
  pastProducts: z.string().max(1000).optional().default(""),
  medicatedCare: z.string().max(500).optional().default(""),
  sunExposure: z.string().max(40),
  waterIntake: z.string().max(40),
  sleep: z.string().max(40),
  diet: z.string().max(300).optional().default(""),
  climate: z.string().max(40),
  routineFrequency: z.string().max(40),
  makeupUse: z.string().max(40),
  goals: z.string().max(500).optional().default(""),
});

export type Answers = z.infer<typeof AnswersSchema>;

export interface SkinReport {
  summary: string;
  skinProfile: string;
  strengths: string[];
  concerns: string[];
  avoidIngredients: Array<{ name: string; reason: string }>;
  beneficialIngredients: Array<{ name: string; reason: string }>;
  routine: {
    morning: string[];
    evening: string[];
    weekly: string[];
  };
  productRecommendations: Array<{
    category: string;
    suggestion: string;
    howToUse: string;
    keyIngredients: string[];
  }>;
  lifestyleTips: string[];
  cautions: string[];
}

const SYSTEM_PROMPT = `You are an expert board-certified dermatologist and cosmetic chemist.
You will receive a detailed intake about a user's skin. Produce a personalized, evidence-based skin report.
Be specific, practical and gentle. Do NOT diagnose diseases. Recommend seeing a real dermatologist for medical concerns.
Return STRICT JSON matching this TypeScript type (no markdown, no commentary):

{
  "summary": string, // 2-3 sentence overview
  "skinProfile": string, // e.g. "Combination, dehydrated, moderately sensitive"
  "strengths": string[], // 2-4 items
  "concerns": string[], // 2-6 items
  "avoidIngredients": [{ "name": string, "reason": string }], // 4-8 items
  "beneficialIngredients": [{ "name": string, "reason": string }], // 5-10 items
  "routine": {
    "morning": string[], // ordered steps
    "evening": string[],
    "weekly": string[]
  },
  "productRecommendations": [
    { "category": string, "suggestion": string, "howToUse": string, "keyIngredients": string[] }
  ], // 5-8 items across cleanser, toner/essence, serum, moisturizer, SPF, treatment, mask
  "lifestyleTips": string[], // 3-6 items
  "cautions": string[] // things unique to this user to watch out for
}`;

export const generateSkinReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => AnswersSchema.parse(input))
  .handler(async ({ data, context }) => {
    const userPrompt = `Patient intake:\n${JSON.stringify(data, null, 2)}\n\nGenerate the JSON skin report now.`;
    const raw = await callLovableAI({
      model: "google/gemini-3.5-flash",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });
    let report: SkinReport;
    try {
      report = JSON.parse(raw) as SkinReport;
    } catch {
      // Try to extract JSON block
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("AI returned invalid JSON");
      report = JSON.parse(match[0]) as SkinReport;
    }

    const { data: inserted, error } = await context.supabase
      .from("skin_reports")
      .insert({
        user_id: context.userId,
        answers: data as never,
        report: report as never,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: inserted.id as string, report };
  });

export const listMyReports = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("skin_reports")
      .select("id, created_at, report")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data as unknown as Array<{ id: string; created_at: string; report: SkinReport }>;
  });

export const getReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("skin_reports")
      .select("id, created_at, answers, report")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);
    return row as unknown as { id: string; created_at: string; answers: Answers; report: SkinReport };
  });