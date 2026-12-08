"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Boxes, CheckCircle2, Clock3, LockKeyhole, Save, Send } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { DiagramBlock, DiagramDocument } from "@/lib/diagram-activities";
import DiagramEditor from "@/components/activities/DiagramEditor";

interface DiagramActivity {
  id: string;
  title: string;
  description: string;
  day_number: number;
  status: "draft" | "open" | "closed";
  allow_resubmission: boolean;
  topic: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  instructions: string;
  blocks: DiagramBlock[];
  referenceImageUrl: string | null;
  timeLimitMinutes: number | null;
  submissionDeadline: string | null;
}

interface DiagramSubmission {
  id: string;
  diagram: DiagramDocument;
  status: "draft" | "submitted" | "evaluated";
  startedAt: string;
  submittedAt: string | null;
  evaluationStatus: "correct" | "partially_correct" | "incorrect" | null;
  score: number | null;
  feedback: string;
  evaluatedAt: string | null;
}

export default function DiagramChallengeClient({ activityId }: { activityId: string }) {
  const [activity, setActivity] = useState<DiagramActivity | null>(null);
  const [submission, setSubmission] = useState<DiagramSubmission | null>(null);
  const [diagram, setDiagram] = useState<DiagramDocument>({ nodes: [], edges: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<"save" | "submit" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(Date.now());

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/diagram-activities/${activityId}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load this diagram activity.");
      setActivity(result.activity);
      setSubmission(result.submission);
      setDiagram(result.submission?.diagram || { nodes: [], edges: [] });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load this activity.");
    } finally {
      setLoading(false);
    }
  }, [activityId]);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const deadlinePassed =
    Boolean(activity?.submissionDeadline) &&
    new Date(activity?.submissionDeadline || "").getTime() < now;
  const elapsedMs =
    activity?.timeLimitMinutes && submission?.status === "draft"
      ? now - new Date(submission.startedAt).getTime()
      : 0;
  const timeExpired =
    Boolean(activity?.timeLimitMinutes) &&
    submission?.status === "draft" &&
    elapsedMs >= (activity?.timeLimitMinutes || 0) * 60_000;
  const isLockedBySubmission =
    Boolean(submission && submission.status !== "draft" && !activity?.allow_resubmission);
  const canEdit =
    activity?.status === "open" &&
    !deadlinePassed &&
    !timeExpired &&
    !isLockedBySubmission;

  async function saveDiagram(action: "save" | "submit") {
    if (!activity || !canEdit) return;
    if (action === "submit" && !window.confirm("Submit this block diagram for evaluation? You cannot edit it after submission unless resubmissions are enabled.")) {
      return;
    }

    setSaving(action);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/diagram-activities/${activity.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, diagram }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your diagram.");
      setNotice(action === "submit" ? "Diagram submitted for evaluation." : "Progress saved.");
      await loadActivity();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your diagram.");
    } finally {
      setSaving(null);
    }
  }

  if (loading) {
    return (
      <main className="min-h-[70vh] bg-[#f5f9ff] py-10">
        <div className="wrap max-w-5xl rounded-2xl border border-[#dde8f5] bg-white p-8 text-center text-sm text-[#5b6e86]">
          Loading diagram challenge...
        </div>
      </main>
    );
  }

  if (!activity) {
    return (
      <main className="min-h-[70vh] bg-[#f5f9ff] py-10">
        <div className="wrap max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error || "This activity could not be found."}
          <Link href="/activities" className="ml-2 font-semibold underline">Back to activities</Link>
        </div>
      </main>
    );
  }

  const remainingMinutes =
    activity.timeLimitMinutes && submission?.status === "draft"
      ? Math.max(0, Math.ceil((activity.timeLimitMinutes * 60_000 - elapsedMs) / 60_000))
      : null;

  return (
    <main className="min-h-[70vh] bg-[#f5f9ff] py-8 sm:py-12">
      <div className="wrap max-w-[1440px]">
        <Link href="/activities" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0e6fd0] hover:underline">
          <ArrowLeft size={16} /> Back to activities
        </Link>

        <header className="mb-5 rounded-[24px] bg-[#071a33] p-5 text-white shadow-sm sm:p-7">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#9fe8ff]">
              <Boxes size={13} /> Interactive block diagram
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold capitalize text-white/80">
              {activity.difficulty}
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/80">
              {activity.topic}
            </span>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#9fe8ff]">Day {activity.day_number}</p>
              <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">{activity.title}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/75">{activity.description}</p>
            </div>
            <span className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${canEdit ? "bg-emerald-400/15 text-emerald-200" : "bg-white/10 text-white/75"}`}>
              {canEdit ? <CheckCircle2 size={13} /> : <LockKeyhole size={13} />}
              {submission?.status === "evaluated"
                ? "Evaluated"
                : submission?.status === "submitted"
                  ? "Under evaluation"
                  : canEdit
                    ? "Open"
                    : "Read only"}
            </span>
          </div>
        </header>

        {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

        {submission?.status === "evaluated" && (
          <section className="mb-5 rounded-2xl border border-emerald-200 bg-white p-5">
            <h2 className="font-bold capitalize text-[#0b1f45]">{submission.evaluationStatus?.replace("_", " ")}</h2>
            <p className="mt-1 text-2xl font-bold text-[#0e6fd0]">{submission.score}/100</p>
            {submission.feedback && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#5b6e86]">{submission.feedback}</p>}
            {submission.evaluatedAt && <p className="mt-2 text-[11px] text-[#8292a5]">Evaluated {new Date(submission.evaluatedAt).toLocaleString("en-IN")}</p>}
          </section>
        )}

        {submission?.status === "submitted" && (
          <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Your diagram has been submitted and is waiting for administrator evaluation.
          </p>
        )}

        {(deadlinePassed || timeExpired) && (
          <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {deadlinePassed ? "The submission deadline has passed." : "Your activity time limit has expired."}
          </p>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-[#0b1f45]">Diagram workspace</h2>
                <p className="mt-1 text-xs text-[#71839a]">
                  {canEdit
                    ? "Arrange blocks, then connect outputs to inputs to show signal flow."
                    : "Your saved diagram is read-only."}
                </p>
              </div>
              {remainingMinutes !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#425873]">
                  <Clock3 size={13} /> {remainingMinutes} min left
                </span>
              )}
            </div>
            <DiagramEditor
              blocks={activity.blocks}
              value={diagram}
              onChange={canEdit ? setDiagram : undefined}
              readOnly={!canEdit}
            />
            {canEdit && (
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#71839a]">
                  {activity.timeLimitMinutes && !submission
                    ? `The ${activity.timeLimitMinutes}-minute timer begins when you first save.`
                    : "Save progress to continue later. Submitted diagrams are locked unless resubmissions are enabled."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={saving !== null} onClick={() => void saveDiagram("save")} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#ccd9e8] bg-white px-4 py-2.5 text-sm font-semibold text-[#27415e] hover:bg-[#f8fbfe] disabled:opacity-50">
                    <Save size={15} /> {saving === "save" ? "Saving..." : "Save progress"}
                  </button>
                  <button type="button" disabled={saving !== null || diagram.nodes.length === 0} onClick={() => void saveDiagram("submit")} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0e6fd0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0a58a8] disabled:cursor-not-allowed disabled:opacity-50">
                    <Send size={15} /> {saving === "submit" ? "Submitting..." : "Submit diagram"}
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-[#dde8f5] bg-white p-5">
              <h2 className="font-bold text-[#0b1f45]">Instructions</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#5b6e86]">{activity.instructions}</p>
              <p className="mt-3 border-t border-[#edf2f8] pt-3 text-xs leading-relaxed text-[#71839a]">
                Use the block panel to add components. Connect a block&apos;s output port to another block&apos;s input port. Drag blocks to arrange the diagram; position does not affect evaluation.
              </p>
            </section>
            {activity.referenceImageUrl && (
              <section className="rounded-2xl border border-[#dde8f5] bg-white p-4">
                <h2 className="mb-3 text-sm font-bold text-[#0b1f45]">Reference image</h2>
                <Image
                  src={activity.referenceImageUrl}
                  alt={`${activity.title} reference`}
                  width={1200}
                  height={800}
                  unoptimized
                  className="h-auto max-h-80 w-full rounded-lg object-contain"
                />
              </section>
            )}
            {activity.timeLimitMinutes && (
              <p className="rounded-xl border border-[#dde8f5] bg-white p-4 text-xs text-[#71839a]">
                Time limit: {activity.timeLimitMinutes} minutes
              </p>
            )}
            {activity.submissionDeadline && (
              <p className="rounded-xl border border-[#dde8f5] bg-white p-4 text-xs text-[#71839a]">
                Deadline: {new Date(activity.submissionDeadline).toLocaleString("en-IN")}
              </p>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
