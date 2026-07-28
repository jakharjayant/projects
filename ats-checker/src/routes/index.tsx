import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, useMemo, useCallback } from "react";
import { Upload, FileText, Sparkles, CheckCircle2, XCircle, AlertTriangle, Loader2, Target, Award, TrendingUp } from "lucide-react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { toast, Toaster } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import { extractTextFromFile, analyzeResume, type AnalysisResult } from "@/lib/resume-analyzer";
import { generateAtsFeedback } from "@/lib/ats-feedback.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ATS Resume Checker — Score your resume against any job" },
      {
        name: "description",
        content:
          "Upload your resume and paste a job description to get an instant ATS score, keyword & skill match analysis, formatting checks, and AI-powered recommendations.",
      },
      { property: "og:title", content: "ATS Resume Checker — Score your resume in seconds" },
      {
        property: "og:description",
        content: "Instant ATS scoring, skill matching, and AI feedback for any job description.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [jd, setJd] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const feedbackFn = useServerFn(generateAtsFeedback);

  const onFile = useCallback(async (file: File) => {
    setResumeFile(file);
    setExtracting(true);
    try {
      const text = await extractTextFromFile(file);
      setResumeText(text);
      toast.success(`Extracted ${text.trim().split(/\s+/).length} words from ${file.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to read file";
      toast.error(msg);
      setResumeFile(null);
    } finally {
      setExtracting(false);
    }
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) void onFile(file);
  };

  const runAnalysis = async () => {
    if (!resumeText.trim()) {
      toast.error("Please upload a resume first");
      return;
    }
    if (jd.trim().length < 30) {
      toast.error("Paste a job description (at least 30 characters)");
      return;
    }
    const analysis = analyzeResume(resumeText, jd);
    setResult(analysis);
    setFeedback(null);

    setAiLoading(true);
    try {
      const res = await feedbackFn({
        data: {
          resumeText: resumeText.slice(0, 30000),
          jobDescription: jd.slice(0, 15000),
          matchedSkills: analysis.skills.matched,
          missingSkills: analysis.skills.missing,
          overallScore: analysis.score.overall,
        },
      });
      setFeedback(res.feedback);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "AI feedback failed";
      toast.error(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const scoreTier = useMemo(() => {
    if (!result) return null;
    const s = result.score.overall;
    if (s >= 80) return { label: "Strong match", tone: "success" as const };
    if (s >= 60) return { label: "Moderate match", tone: "warning" as const };
    return { label: "Needs work", tone: "destructive" as const };
  }, [result]);

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-right" richColors />
      {/* Header */}
      <header className="border-b bg-white/70 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="h-9 w-9 rounded-lg grid place-items-center text-primary-foreground"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-semibold tracking-tight">ATS Resume Checker</h1>
              <p className="text-xs text-muted-foreground">Instant scoring & AI feedback</p>
            </div>
          </div>
          <a
            href="#analyze"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            How it works
          </a>
        </div>
      </header>

      {/* Hero */}
      <section
        className="border-b"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="mx-auto max-w-6xl px-6 py-14 text-center">
          <Badge variant="secondary" className="mb-4">
            <Sparkles className="h-3 w-3 mr-1" /> Powered by Lovable AI
          </Badge>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
            Score your resume against any job description
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
            Upload your resume, paste the job description, and get an ATS-style score
            with matched skills, missing keywords, formatting checks, and personalized AI feedback.
          </p>
        </div>
      </section>

      {/* Inputs */}
      <section id="analyze" className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Resume upload */}
          <Card className="shadow-[var(--shadow-soft)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" />
                Step 1 — Upload resume
              </CardTitle>
            </CardHeader>
            <CardContent>
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 cursor-pointer transition-colors",
                  "border-border hover:border-primary/50 hover:bg-accent/40",
                  resumeFile && "border-primary/60 bg-accent/30",
                )}
              >
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onFile(f);
                  }}
                />
                {extracting ? (
                  <Loader2 className="h-8 w-8 text-primary animate-spin" />
                ) : (
                  <Upload className="h-8 w-8 text-muted-foreground" />
                )}
                <p className="text-sm font-medium">
                  {resumeFile ? resumeFile.name : "Drop your resume here or click to browse"}
                </p>
                <p className="text-xs text-muted-foreground">PDF, DOCX, or TXT · up to a few MB</p>
                {resumeText && !extracting && (
                  <Badge variant="secondary" className="mt-1">
                    {resumeText.trim().split(/\s+/).length} words extracted
                  </Badge>
                )}
              </label>
            </CardContent>
          </Card>

          {/* JD */}
          <Card className="shadow-[var(--shadow-soft)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-primary" />
                Step 2 — Paste job description
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder="Paste the full job description here — responsibilities, requirements, tech stack, everything."
                className="min-h-[180px] resize-none"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {jd.length} characters · richer JDs give better analysis
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 flex justify-center">
          <Button
            size="lg"
            onClick={runAnalysis}
            disabled={extracting || aiLoading || !resumeText || jd.length < 30}
            className="min-w-[220px]"
            style={{ background: "var(--gradient-primary)" }}
          >
            {aiLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analyzing…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Analyze resume
              </>
            )}
          </Button>
        </div>
      </section>

      {/* Results */}
      {result && (
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <ScoreOverview result={result} tier={scoreTier!} />
          <div className="grid lg:grid-cols-3 gap-6 mt-6">
            <div className="lg:col-span-2 space-y-6">
              <SkillsCard result={result} />
              <FormattingCard result={result} />
              <FeedbackCard feedback={feedback} loading={aiLoading} />
            </div>
            <div className="space-y-6">
              <BreakdownCard result={result} />
              <ContactCard result={result} />
              <SectionsCard result={result} />
            </div>
          </div>
        </section>
      )}

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        Your files never leave your browser — parsing runs locally. Only the extracted text is sent for AI feedback.
      </footer>
    </div>
  );
}

function ScoreOverview({
  result,
  tier,
}: {
  result: AnalysisResult;
  tier: { label: string; tone: "success" | "warning" | "destructive" };
}) {
  const toneClass = {
    success: "text-[color:var(--success)]",
    warning: "text-[color:var(--warning)]",
    destructive: "text-destructive",
  }[tier.tone];

  const chartData = [
    { metric: "Skills", value: result.score.skillMatch },
    { metric: "Keywords", value: result.score.keywordMatch },
    { metric: "Format", value: result.score.formatting },
    { metric: "Sections", value: result.score.sectionCompleteness },
    { metric: "Contact", value: result.score.contact },
  ];

  return (
    <Card className="overflow-hidden shadow-[var(--shadow-elegant)]">
      <div className="grid md:grid-cols-2 gap-0">
        <div
          className="p-8 flex flex-col items-center justify-center text-primary-foreground"
          style={{ background: "var(--gradient-primary)" }}
        >
          <p className="text-sm opacity-80 uppercase tracking-wider">ATS Score</p>
          <div className="mt-2 text-7xl font-bold tabular-nums">
            {result.score.overall}
            <span className="text-2xl opacity-70">/100</span>
          </div>
          <Badge className="mt-3 bg-white/20 hover:bg-white/25 text-white border-0">
            <Award className="h-3 w-3 mr-1" />
            {tier.label}
          </Badge>
          <p className={cn("mt-4 text-sm text-center opacity-90 max-w-xs", toneClass && "")}>
            {result.score.overall >= 80
              ? "Your resume is well aligned. A few tweaks can push it further."
              : result.score.overall >= 60
                ? "Solid foundation — focus on missing keywords and formatting."
                : "Significant gaps detected. Review the recommendations below."}
          </p>
        </div>
        <div className="p-6 h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chartData}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
              <Radar
                dataKey="value"
                stroke="var(--primary)"
                fill="var(--primary)"
                fillOpacity={0.3}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}

function BreakdownCard({ result }: { result: AnalysisResult }) {
  const rows = [
    { label: "Skill match", value: result.score.skillMatch, weight: "35%" },
    { label: "Keyword overlap", value: result.score.keywordMatch, weight: "25%" },
    { label: "Formatting", value: result.score.formatting, weight: "15%" },
    { label: "Section completeness", value: result.score.sectionCompleteness, weight: "15%" },
    { label: "Contact info", value: result.score.contact, weight: "10%" },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" /> Score breakdown
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex justify-between text-sm mb-1">
              <span>{r.label}</span>
              <span className="text-muted-foreground">
                {r.value}% <span className="text-xs">· {r.weight}</span>
              </span>
            </div>
            <Progress value={r.value} className="h-2" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SkillsCard({ result }: { result: AnalysisResult }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Skills analysis</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="matched">
          <TabsList>
            <TabsTrigger value="matched">
              Matched · {result.skills.matched.length}
            </TabsTrigger>
            <TabsTrigger value="missing">
              Missing · {result.skills.missing.length}
            </TabsTrigger>
            <TabsTrigger value="all">
              JD skills · {result.skills.jdSkills.length}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="matched" className="pt-4">
            {result.skills.matched.length === 0 ? (
              <p className="text-sm text-muted-foreground">No overlapping skills detected.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {result.skills.matched.map((s) => (
                  <Badge
                    key={s}
                    className="bg-[color:var(--success)]/10 text-[color:var(--success)] border-[color:var(--success)]/20 hover:bg-[color:var(--success)]/15"
                    variant="outline"
                  >
                    <CheckCircle2 className="h-3 w-3 mr-1" /> {s}
                  </Badge>
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="missing" className="pt-4">
            {result.skills.missing.length === 0 ? (
              <p className="text-sm text-muted-foreground">Great — you cover every detected JD skill.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {result.skills.missing.map((s) => (
                  <Badge key={s} variant="outline" className="border-destructive/40 text-destructive">
                    <XCircle className="h-3 w-3 mr-1" /> {s}
                  </Badge>
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="all" className="pt-4">
            <div className="flex flex-wrap gap-2">
              {result.skills.jdSkills.map((s) => (
                <Badge key={s} variant="secondary">
                  {s}
                </Badge>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function FormattingCard({ result }: { result: AnalysisResult }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Formatting & structure</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {result.formatting.passes.map((p, i) => (
          <div key={`p-${i}`} className="flex gap-2 text-sm">
            <CheckCircle2 className="h-4 w-4 text-[color:var(--success)] shrink-0 mt-0.5" />
            <span className="text-foreground/80">{p}</span>
          </div>
        ))}
        {result.formatting.issues.length > 0 && <Separator />}
        {result.formatting.issues.map((issue, i) => (
          <div key={`i-${i}`} className="flex gap-2 text-sm">
            <AlertTriangle className="h-4 w-4 text-[color:var(--warning)] shrink-0 mt-0.5" />
            <span className="text-foreground/80">{issue}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ContactCard({ result }: { result: AnalysisResult }) {
  const items: Array<[string, string | undefined]> = [
    ["Email", result.contact.email],
    ["Phone", result.contact.phone],
    ["LinkedIn", result.contact.linkedin],
    ["GitHub", result.contact.github],
    ["Portfolio", result.contact.portfolio],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Contact info</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {items.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <span className="text-muted-foreground">{k}</span>
            <span className="truncate max-w-[60%] text-right">
              {v ? v : <span className="text-destructive/70">Not found</span>}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SectionsCard({ result }: { result: AnalysisResult }) {
  const labels: Record<string, string> = {
    summary: "Summary",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    projects: "Projects",
    certifications: "Certifications",
    achievements: "Achievements",
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Sections detected</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {Object.entries(labels).map(([k, label]) => (
          <div key={k} className="flex justify-between">
            <span>{label}</span>
            {result.sections[k] ? (
              <CheckCircle2 className="h-4 w-4 text-[color:var(--success)]" />
            ) : (
              <XCircle className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function FeedbackCard({ feedback, loading }: { feedback: string | null; loading: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" /> AI recommendations
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Generating personalized feedback…
          </div>
        ) : feedback ? (
          <FeedbackRenderer text={feedback} />
        ) : (
          <p className="text-sm text-muted-foreground">Feedback will appear here after analysis.</p>
        )}
      </CardContent>
    </Card>
  );
}

// Minimal markdown renderer (headings, bullets, blockquotes, paragraphs).
function FeedbackRenderer({ text }: { text: string }) {
  const lines = text.split("\n");
  const nodes: React.ReactNode[] = [];
  let listBuf: string[] = [];

  const flushList = () => {
    if (listBuf.length) {
      nodes.push(
        <ul key={nodes.length} className="list-disc pl-5 space-y-1 text-sm my-2">
          {listBuf.map((l, i) => (
            <li key={i}>{inline(l)}</li>
          ))}
        </ul>,
      );
      listBuf = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (/^##\s+/.test(line)) {
      flushList();
      nodes.push(
        <h3 key={nodes.length} className="mt-5 mb-2 font-semibold text-foreground">
          {line.replace(/^##\s+/, "")}
        </h3>,
      );
    } else if (/^[-*]\s+/.test(line)) {
      listBuf.push(line.replace(/^[-*]\s+/, ""));
    } else if (/^>\s?/.test(line)) {
      flushList();
      nodes.push(
        <blockquote
          key={nodes.length}
          className="border-l-2 border-primary/40 pl-3 py-1 my-1 text-sm text-muted-foreground"
        >
          {inline(line.replace(/^>\s?/, ""))}
        </blockquote>,
      );
    } else if (line.trim() === "") {
      flushList();
    } else {
      flushList();
      nodes.push(
        <p key={nodes.length} className="text-sm my-2 leading-relaxed">
          {inline(line)}
        </p>,
      );
    }
  }
  flushList();
  return <div>{nodes}</div>;
}

function inline(text: string): React.ReactNode {
  // bold **x**
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    /^\*\*[^*]+\*\*$/.test(p) ? (
      <strong key={i}>{p.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}
