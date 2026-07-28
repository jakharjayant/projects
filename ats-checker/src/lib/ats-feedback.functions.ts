import { createServerFn } from "@tanstack/react-start";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const FeedbackInput = z.object({
  resumeText: z.string().min(20).max(30000),
  jobDescription: z.string().min(20).max(15000),
  matchedSkills: z.array(z.string()).max(200),
  missingSkills: z.array(z.string()).max(200),
  overallScore: z.number().min(0).max(100),
});

export const generateAtsFeedback = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => FeedbackInput.parse(input))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-3.6-flash");

    const prompt = `You are an expert career coach and ATS specialist. Review this resume against the job description and provide structured, actionable feedback.

## Job Description
${data.jobDescription}

## Resume
${data.resumeText}

## Analysis So Far
- Overall ATS score: ${data.overallScore}/100
- Matched skills: ${data.matchedSkills.join(", ") || "(none)"}
- Missing / underrepresented skills from JD: ${data.missingSkills.join(", ") || "(none)"}

Return your feedback in the following markdown structure. Be specific, concrete, and quote the resume where useful. Do NOT invent experience the candidate does not have.

## Overall Assessment
2–3 sentences on hiring potential for this specific role.

## Strengths
- Bullet list of the strongest alignments with the JD.

## Gaps to Address
- Bullet list of missing qualifications and how to address them (learning, framing, or rewording).

## Rewritten Bullets
Rewrite 3–5 of the candidate's experience/project bullets to be stronger — using action verbs and quantifiable results — while staying truthful.
Format each as:
> Before: "<original bullet>"
> After: "<improved bullet>"

## Keywords to Add
- Comma-separated list of JD keywords the candidate should organically incorporate.

## Estimated Hiring Potential
One line: Low / Moderate / Strong, with a one-sentence justification.`;

    const { text } = await generateText({
      model,
      prompt,
    });

    return { feedback: text };
  });
