"use client";

import { ArrowRight, Boxes, CheckCircle2, Clock3, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

interface DiagramActivityCard {
  id: string;
  title: string;
  description: string;
  day_number: number;
  status: "open" | "closed";
  courses: string[];
  topic: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  allow_resubmission: boolean;
  timeLimitMinutes: number | null;
  submissionDeadline: string | null;
  submission: {
    status: "not_started" | "in_progress" | "submitted" | "evaluated";
    submittedAt: string | null;
    evaluationStatus: "correct" | "partially_correct" | "incorrect" | null;
    score: number | null;
    feedback: string;
    evaluatedAt: string | null;
  } | null;
}

const submissionLabels: Record<NonNullable<DiagramActivityCard["submission"]>["status"], string> = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "Under evaluation",
  evaluated: "Evaluated",
};

export default function DiagramActivitiesSection() {
  const [activities, setActivities] = useState<DiagramActivityCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/diagram-activities");
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load interactive activities.");
        if (active) setActivities(result.activities);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load interactive activities.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mb-6 rounded-[24px] border border-[#dde8f5] bg-white p-5 shadow-sm sm:p-7">
      <header className="mb-5 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8f4fd] text-[#0e6fd0]">
          <Boxes size={20} />
        </span>
        <div>
          <h2 className="text-xl font-bold text-[#0b1f45]">Interactive Activities</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#5b6e86]">
            Construct and connect engineering blocks in an interactive diagram workspace.
          </p>
        </div>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="rounded-xl bg-[#f8fbfe] p-5 text-sm text-[#71839a]">Loading interactive activities...</p>
      ) : activities.length === 0 ? (
        <p className="rounded-xl bg-[#f8fbfe] p-5 text-sm text-[#71839a]">No diagram challenges are available for your courses yet.</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {activities.map((activity) => {
            const isOpen = activity.status === "open";
            const deadlinePassed =
              activity.submissionDeadline !== null &&
              new Date(activity.submissionDeadline).getTime() < Date.now();
            const canContinue =
              isOpen &&
              !deadlinePassed &&
              (!activity.submission ||
                activity.submission.status === "in_progress" ||
                activity.allow_resubmission);
            const state = activity.submission?.status || "not_started";
            return (
              <article key={activity.id} className="rounded-2xl border border-[#e1e9f1] p-4 sm:p-5">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#e8f4fd] px-2.5 py-1 text-[10px] font-bold uppercase text-[#0e6fd0]">Day {activity.day_number}</span>
                  <span className="rounded-full bg-[#f5f9ff] px-2.5 py-1 text-[10px] font-semibold capitalize text-[#5b6e86]">{activity.difficulty}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${state === "evaluated" ? "bg-emerald-50 text-emerald-700" : state === "submitted" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                    {isOpen ? <CheckCircle2 size={11} /> : <LockKeyhole size={11} />}
                    {submissionLabels[state]}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0b1f45]">{activity.title}</h3>
                <p className="mt-1 text-sm text-[#5b6e86]">{activity.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#71839a]">
                  <span>{activity.topic}</span>
                  {activity.timeLimitMinutes && <span className="inline-flex items-center gap-1"><Clock3 size={11} /> {activity.timeLimitMinutes} min</span>}
                  {activity.courses.length > 0 && <span>{activity.courses.join(", ")}</span>}
                </div>
                {activity.submission?.status === "evaluated" && (
                  <div className="mt-3 rounded-xl bg-[#f5f9ff] p-3">
                    <p className="text-sm font-bold text-[#0e6fd0]">
                      {activity.submission.evaluationStatus?.replace("_", " ")} · {activity.submission.score}/100
                    </p>
                    {activity.submission.feedback && <p className="mt-1 text-xs leading-relaxed text-[#5b6e86]">{activity.submission.feedback}</p>}
                  </div>
                )}
                {deadlinePassed && !activity.submission && (
                  <p className="mt-3 text-xs font-medium text-amber-800">Submission deadline has passed.</p>
                )}
                <Link
                  href={`/activities/diagram/${activity.id}`}
                  className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
                    canContinue
                      ? "bg-[#0e6fd0] text-white hover:bg-[#0a58a8]"
                      : "border border-[#ccd9e8] text-[#425873] hover:bg-[#f8fbfe]"
                  }`}
                >
                  {state === "not_started"
                    ? "Open challenge"
                    : state === "in_progress"
                      ? "Continue diagram"
                      : activity.allow_resubmission && isOpen && !deadlinePassed
                        ? "Revise diagram"
                        : "View activity"}
                  <ArrowRight size={13} />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
