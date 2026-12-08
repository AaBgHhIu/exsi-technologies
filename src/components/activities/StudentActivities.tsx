"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Boxes, CheckCircle2, ClipboardList, LockKeyhole, Trophy } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import BlockSortingActivity from "@/components/activities/BlockSortingActivity";
import DiagramActivitiesSection from "@/components/activities/DiagramActivitiesSection";

interface ActivityQuestion {
  id: string;
  position: number;
  prompt: string;
  options: string[];
  points: number;
}

interface LeaderboardEntry {
  rank: number;
  displayName: string;
  score: number;
  totalPoints: number;
  submittedAt: string;
  isCurrentUser: boolean;
}

interface Activity {
  id: string;
  slug: string;
  title: string;
  description: string;
  day_number: number;
  status: "draft" | "open" | "closed";
  activity_type: "quiz" | "debug" | "block_sort" | "diagram";
  questions: ActivityQuestion[];
  attempt: { score: number; total_points: number; submitted_at: string } | null;
  leaderboard: LeaderboardEntry[];
  currentUserRank: number | null;
}

interface OverallLeaderboardEntry {
  rank: number;
  displayName: string;
  score: number;
  totalPoints: number;
  percentage: number;
  activitiesCompleted: number;
  submittedAt: string;
  isCurrentUser: boolean;
}

interface CourseOverallLeaderboard {
  courseId: string;
  courseTitle: string;
  totalPoints: number;
  studentScore: number;
  studentRank: number | null;
  studentActivitiesCompleted: number;
  studentPercentage: number;
  entries: OverallLeaderboardEntry[];
}

export default function StudentActivities() {
  const router = useRouter();
  const { user, isAdmin, loading: authLoading, enrollments } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [overallLeaderboards, setOverallLeaderboards] = useState<CourseOverallLeaderboard[]>([]);
  const [answers, setAnswers] = useState<Record<string, Record<string, number>>>({});
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/activities");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load learning activities.");
      setActivities(result.activities);
      setOverallLeaderboards(result.overallLeaderboards || []);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Could not load learning activities."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?redirect=/activities");
      return;
    }
    if (isAdmin) {
      router.replace("/admin");
      return;
    }
    void loadActivities();
  }, [authLoading, isAdmin, loadActivities, router, user]);

  async function submitActivity(activity: Activity, selectedAnswers: Record<string, number>) {
    if (Object.keys(selectedAnswers).length !== activity.questions.length) {
      setError("Complete every part of the activity before submitting.");
      return;
    }

    setSubmittingId(activity.id);
    setError("");
    try {
      const response = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityId: activity.id, answers: selectedAnswers }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit the activity.");
      setAnswers((current) => ({ ...current, [activity.id]: {} }));
      await loadActivities();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not submit the activity.");
    } finally {
      setSubmittingId(null);
    }
  }

  const approvedCourses = enrollments.filter((item) => item.status === "approved");
  const quizActivities = activities.filter((activity) => activity.activity_type !== "diagram");

  return (
    <main className="min-h-[70vh] bg-[#f5f9ff] py-10 sm:py-14">
      <div className="wrap max-w-4xl">
        <header className="mb-8 rounded-[24px] bg-[#071a33] p-6 text-white shadow-sm sm:p-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#9fe8ff]">
            <ClipboardList size={14} /> Student learning activities
          </div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Learn, practise, and track your progress
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75">
            Complete quizzes, block-matching challenges, and interactive diagrams when they are
            released. The leaderboard shows first names only.
          </p>
        </header>

        {error && (
          <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && overallLeaderboards.length > 0 && (
          <StudentOverallDashboard leaderboards={overallLeaderboards} />
        )}

        {approvedCourses.length > 0 && <DiagramActivitiesSection />}

        {loading ? (
          <div className="rounded-2xl border border-[#dde8f5] bg-white p-8 text-center text-sm text-[#5b6e86]">
            Loading activities...
          </div>
        ) : quizActivities.length === 0 ? (
          <div className="rounded-2xl border border-[#dde8f5] bg-white p-8 text-center">
            <LockKeyhole size={28} className="mx-auto mb-3 text-[#7b91aa]" />
            <h2 className="font-semibold text-[#0b1f45]">No quizzes or block-matching activities are available yet</h2>
            <p className="mt-2 text-sm text-[#5b6e86]">
              Your administrator has not released one yet. Check back when your class is ready.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {quizActivities.map((activity) => {
              const isOpen = activity.status === "open";
              const currentRank = activity.currentUserRank;
              return (
                <section
                  key={activity.id}
                  className="overflow-hidden rounded-[24px] border border-[#dde8f5] bg-white shadow-sm"
                >
                  <div className="flex flex-col gap-3 border-b border-[#edf2f8] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wide text-[#0e6fd0]">
                        Day {activity.day_number}
                      </span>
                      <h2 className="mt-1 text-xl font-bold text-[#0b1f45]">{activity.title}</h2>
                      <p className="mt-1 text-sm leading-relaxed text-[#5b6e86]">{activity.description}</p>
                    </div>
                    <span
                      className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                        isOpen
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isOpen ? <CheckCircle2 size={14} /> : <LockKeyhole size={14} />}
                      {isOpen ? "Unlocked" : activity.status === "draft" ? "Locked" : "Closed"}
                    </span>
                  </div>

                  {!isOpen && !activity.attempt ? (
                    <div className="p-6 text-sm text-[#5b6e86]">
                      This activity is not open yet. Your administrator will unlock it when it is
                      time to begin.
                    </div>
                  ) : activity.attempt ? (
                    <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[0.8fr_1.2fr]">
                      <div className="rounded-2xl bg-[#f5f9ff] p-5">
                        <Award size={22} className="mb-3 text-[#0e6fd0]" />
                        <h3 className="font-bold text-[#0b1f45]">Your result</h3>
                        <p className="mt-2 text-3xl font-bold text-[#0e6fd0]">
                          {activity.attempt.score}
                          <span className="text-base font-semibold text-[#71839a]">
                            {" "}/ {activity.attempt.total_points}
                          </span>
                        </p>
                        <p className="mt-2 text-sm text-[#5b6e86]">
                          {currentRank
                            ? `You are ranked #${currentRank} among activity participants.`
                            : "Your attempt has been recorded."}
                        </p>
                        <p className="mt-1 text-xs text-[#71839a]">
                          Submitted{" "}
                          {new Date(activity.attempt.submitted_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <Leaderboard entries={activity.leaderboard} />
                    </div>
                  ) : (
                    <div className="p-5 sm:p-7">
                      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm font-medium text-[#5b6e86]">
                        {activity.activity_type === "block_sort" ? <Boxes size={16} className="text-[#0e6fd0]" /> : <ClipboardList size={16} className="text-[#0e6fd0]" />}
                        {activity.questions.length} {activity.activity_type === "block_sort" ? "blocks to match" : "questions"} · one scored attempt
                      </div>
                      {activity.activity_type === "debug" ? (
                        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                          Verilog debugging activities are not available yet.
                        </p>
                      ) : activity.activity_type === "block_sort" ? (
                        <BlockSortingActivity
                          key={activity.id}
                          questions={activity.questions}
                          submitting={submittingId === activity.id}
                          onSubmit={(submittedAnswers) => void submitActivity(activity, submittedAnswers)}
                        />
                      ) : (
                      <>
                      <div className="space-y-6">
                        {activity.questions.map((question) => {
                          const selectedAnswers = answers[activity.id] || {};
                          return (
                          <fieldset key={question.id} className="rounded-2xl border border-[#dde8f5] p-4 sm:p-5">
                            <legend className="px-1 text-sm font-semibold leading-relaxed text-[#0b1f45]">
                              {question.position}. {question.prompt}
                            </legend>
                            <div className="mt-3 space-y-2">
                              {question.options.map((option, optionIndex) => (
                                <label
                                  key={optionIndex}
                                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors ${
                                    selectedAnswers[question.id] === optionIndex
                                      ? "border-[#0e6fd0] bg-[#f0f8ff] text-[#0b1f45]"
                                      : "border-[#e8eef5] text-[#425873] hover:bg-[#f8fbfe]"
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`${activity.id}-${question.id}`}
                                    value={optionIndex}
                                    checked={selectedAnswers[question.id] === optionIndex}
                                    onChange={() =>
                                      setAnswers((current) => ({
                                        ...current,
                                        [activity.id]: {
                                          ...(current[activity.id] || {}),
                                          [question.id]: optionIndex,
                                        },
                                      }))
                                    }
                                    className="mt-0.5 accent-[#0e6fd0]"
                                  />
                                  <span>{option}</span>
                                </label>
                              ))}
                            </div>
                          </fieldset>
                          );
                        })}
                      </div>
                      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-[#71839a]">
                          Once submitted, your answers cannot be changed.
                        </p>
                        <button
                          type="button"
                          onClick={() => void submitActivity(activity, answers[activity.id] || {})}
                          disabled={submittingId !== null}
                          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0e6fd0] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0a58a8] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {submittingId === activity.id ? "Submitting..." : "Submit quiz"}
                        </button>
                      </div>
                      </>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {approvedCourses.length === 0 && !authLoading && (
          <p className="mt-6 text-center text-xs text-[#71839a]">
            Activities require an approved course registration.{" "}
            <Link href="/courses" className="font-semibold text-[#0e6fd0] hover:underline">
              Browse courses
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}

function StudentOverallDashboard({
  leaderboards,
}: {
  leaderboards: CourseOverallLeaderboard[];
}) {
  const [selectedCourseId, setSelectedCourseId] = useState(leaderboards[0]?.courseId || "");
  const selectedLeaderboard =
    leaderboards.find((leaderboard) => leaderboard.courseId === selectedCourseId) || leaderboards[0];

  if (!selectedLeaderboard) return null;

  return (
    <section className="mb-6 rounded-[24px] border border-[#dde8f5] bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#e8f4fd] px-3 py-1 text-xs font-semibold text-[#0e6fd0]">
            <Trophy size={14} /> Course progress
          </div>
          <h2 className="text-xl font-bold text-[#0b1f45]">Overall leaderboard</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#5b6e86]">
            {selectedLeaderboard.courseTitle}: scores combine results across released activities. Student names are shortened for privacy.
          </p>
        </div>
        {leaderboards.length > 1 && (
          <label className="w-full text-xs font-semibold text-[#5b6e86] sm:max-w-xs">
            Course
            <select
              value={selectedLeaderboard.courseId}
              onChange={(event) => setSelectedCourseId(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-sm font-medium text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
            >
              {leaderboards.map((leaderboard) => (
                <option key={leaderboard.courseId} value={leaderboard.courseId}>
                  {leaderboard.courseTitle}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#f5f9ff] p-4">
          <p className="text-xs font-medium text-[#71839a]">Your rank</p>
          <p className="mt-1 text-2xl font-bold text-[#0e6fd0]">
            {selectedLeaderboard.studentRank ? `#${selectedLeaderboard.studentRank}` : "—"}
          </p>
        </div>
        <div className="rounded-2xl bg-[#f5f9ff] p-4">
          <p className="text-xs font-medium text-[#71839a]">Overall score</p>
          <p className="mt-1 text-2xl font-bold text-[#0b1f45]">
            {selectedLeaderboard.totalPoints
              ? `${selectedLeaderboard.studentScore} / ${selectedLeaderboard.totalPoints}`
              : "—"}
          </p>
          {selectedLeaderboard.totalPoints > 0 && (
            <p className="mt-0.5 text-xs text-[#71839a]">{selectedLeaderboard.studentPercentage}%</p>
          )}
        </div>
        <div className="rounded-2xl bg-[#f5f9ff] p-4">
          <p className="text-xs font-medium text-[#71839a]">Activities completed</p>
          <p className="mt-1 text-2xl font-bold text-[#0b1f45]">
            {selectedLeaderboard.studentActivitiesCompleted}
          </p>
        </div>
      </div>

      {selectedLeaderboard.entries.length === 0 ? (
        <p className="rounded-xl border border-[#edf2f8] bg-[#f8fbfe] p-4 text-sm text-[#71839a]">
          {selectedLeaderboard.totalPoints > 0
            ? "No scores have been submitted for this course yet."
            : "Your administrator has not released any scored activities for this course yet."}
        </p>
      ) : (
        <ol className="divide-y divide-[#edf2f8]">
          {selectedLeaderboard.entries.map((entry) => (
            <li
              key={`${entry.rank}-${entry.displayName}-${entry.submittedAt}`}
              className={`flex items-center justify-between gap-3 py-3 ${
                entry.isCurrentUser ? "font-bold text-[#0e6fd0]" : "text-[#425873]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="w-8 shrink-0 text-xs text-[#71839a]">#{entry.rank}</span>
                <span className="truncate">
                  {entry.displayName}
                  {entry.isCurrentUser ? " (you)" : ""}
                </span>
              </span>
              <span className="shrink-0 text-right text-sm">
                {entry.score}/{entry.totalPoints}
                <span className="ml-1.5 text-xs text-[#71839a]">({entry.percentage}%)</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-[11px] text-[#8a9bb0]">
        Ties share the same rank. Showing the top 10 students.
      </p>
    </section>
  );
}

function Leaderboard({
  entries,
}: {
  entries: LeaderboardEntry[];
}) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <Trophy size={18} className="text-amber-500" />
        <h3 className="font-bold text-[#0b1f45]">Leaderboard</h3>
      </div>
      {entries.length === 0 ? (
        <p className="rounded-xl bg-[#f8fbfe] p-4 text-sm text-[#71839a]">
          No activity attempts yet. You will be among the first on the leaderboard.
        </p>
      ) : (
        <ol className="divide-y divide-[#edf2f8]">
          {entries.slice(0, 10).map((entry) => (
            <li
              key={`${entry.rank}-${entry.displayName}-${entry.submittedAt}`}
              className={`flex items-center justify-between gap-3 py-3 ${
                entry.isCurrentUser ? "font-bold text-[#0e6fd0]" : "text-[#425873]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="w-8 shrink-0 text-xs text-[#71839a]">#{entry.rank}</span>
                <span className="truncate">
                  {entry.displayName}
                  {entry.isCurrentUser ? " (you)" : ""}
                </span>
              </span>
              <span className="shrink-0 text-sm">
                {entry.score}/{entry.totalPoints}
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-[11px] text-[#8a9bb0]">
        Ties share the same rank. Names are shortened for privacy.
      </p>
    </div>
  );
}
