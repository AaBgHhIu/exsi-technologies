"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  LockKeyhole,
  Plus,
  Trash2,
  Trophy,
  Unlock,
} from "lucide-react";

interface AdminLeaderboardEntry {
  rank: number;
  studentName: string;
  score: number;
  totalPoints: number;
  submittedAt: string;
}

interface AdminCourse {
  id: string;
  title: string;
}

interface AdminActivity {
  id: string;
  slug: string;
  title: string;
  description: string;
  day_number: number;
  status: "draft" | "open" | "closed";
  activity_type: "quiz" | "debug";
  courses: AdminCourse[];
  leaderboard: AdminLeaderboardEntry[];
}

interface QuizQuestionDraft {
  prompt: string;
  options: string[];
  correctOption: number;
  points: number;
}

function createQuestionDraft(): QuizQuestionDraft {
  return { prompt: "", options: ["", "", "", ""], correctOption: 0, points: 1 };
}

export default function ActivityReleasePanel() {
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dayNumber, setDayNumber] = useState("1");
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionDraft[]>([createQuestionDraft()]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadActivities() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/activities");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load activities.");
      setActivities(result.activities);
      setCourses(result.courses);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load activities.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadActivities();
  }, []);

  function updateQuestion(index: number, patch: Partial<QuizQuestionDraft>) {
    setQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question
      )
    );
  }

  async function createQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          dayNumber: Number(dayNumber),
          courseIds: selectedCourseIds,
          questions,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create this quiz.");
      setTitle("");
      setDescription("");
      setDayNumber("1");
      setSelectedCourseIds([]);
      setQuestions([createQuestionDraft()]);
      await loadActivities();
      setNotice("Quiz created as a draft. Open it when it is ready for students.");
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create this quiz.");
    } finally {
      setCreating(false);
    }
  }

  async function changeStatus(activity: AdminActivity) {
    const status = activity.status === "open" ? "closed" : "open";
    setUpdatingId(activity.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/activities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityId: activity.id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update this activity.");
      setActivities((current) =>
        current.map((item) =>
          item.id === activity.id ? { ...item, ...result.activity } : item
        )
      );
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update this activity.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="mb-8 rounded-[24px] border border-[#dde8f5] bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8f4fd] text-[#0e6fd0]">
          <ClipboardList size={20} />
        </span>
        <div>
          <h2 className="text-lg font-bold text-[#0b1f45]">Learning activities</h2>
          <p className="mt-1 text-sm text-[#5b6e86]">
            Create a quiz for a selected course, then release it and review student results.
          </p>
          <p className="mt-1 text-xs text-[#71839a]">
            Verilog debugging activities will be available after a separate isolated simulator service is connected.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      <form onSubmit={createQuiz} className="mb-8 rounded-2xl border border-[#dde8f5] bg-[#f8fbfe] p-4 sm:p-6">
        <h3 className="font-bold text-[#0b1f45]">Create quiz</h3>
        <p className="mt-1 text-sm text-[#5b6e86]">
          New quizzes start locked as drafts. Student scores are calculated on the server.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-[#425873]">
            Activity title
            <input
              required
              maxLength={160}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
            />
          </label>
          <label className="text-sm font-medium text-[#425873]">
            Day number
            <input
              required
              type="number"
              min="1"
              max="365"
              value={dayNumber}
              onChange={(event) => setDayNumber(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
            />
          </label>
          <label className="text-sm font-medium text-[#425873] sm:col-span-2">
            Description
            <textarea
              maxLength={2000}
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-1.5 w-full resize-y rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
            />
          </label>
        </div>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold text-[#425873]">Course</legend>
          {courses.length === 0 ? (
            <p className="mt-2 text-sm text-[#71839a]">No courses are available to assign.</p>
          ) : (
            <select
              required
              value={selectedCourseIds[0] || ""}
              onChange={(event) => setSelectedCourseIds(event.target.value ? [event.target.value] : [])}
              className="mt-2 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-sm text-[#0b1f45] outline-none focus:border-[#0e6fd0] sm:max-w-lg"
            >
              <option value="" disabled>
                Select a course
              </option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          )}
        </fieldset>

        <div className="mt-6 space-y-4">
          {questions.map((question, questionIndex) => (
            <fieldset key={questionIndex} className="rounded-xl border border-[#dde8f5] bg-white p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <legend className="font-semibold text-[#0b1f45]">Question {questionIndex + 1}</legend>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setQuestions((current) => current.filter((_, index) => index !== questionIndex))
                    }
                    aria-label={`Remove question ${questionIndex + 1}`}
                    className="rounded-lg p-2 text-[#71839a] hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              <label className="block text-sm font-medium text-[#425873]">
                Question
                <textarea
                  required
                  maxLength={2000}
                  rows={2}
                  value={question.prompt}
                  onChange={(event) => updateQuestion(questionIndex, { prompt: event.target.value })}
                  className="mt-1.5 w-full resize-y rounded-lg border border-[#ccd9e8] px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
                />
              </label>
              <div className="mt-3 space-y-2">
                {question.options.map((option, optionIndex) => (
                  <div key={optionIndex} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${questionIndex}`}
                      checked={question.correctOption === optionIndex}
                      onChange={() => updateQuestion(questionIndex, { correctOption: optionIndex })}
                      aria-label={`Mark option ${optionIndex + 1} as correct`}
                      className="accent-[#0e6fd0]"
                    />
                    <input
                      required
                      maxLength={500}
                      value={option}
                      onChange={(event) => {
                        const options = [...question.options];
                        options[optionIndex] = event.target.value;
                        updateQuestion(questionIndex, { options });
                      }}
                      placeholder={`Option ${optionIndex + 1}`}
                      aria-label={`Question ${questionIndex + 1}, option ${optionIndex + 1}`}
                      className="min-w-0 flex-1 rounded-lg border border-[#ccd9e8] px-3 py-2 text-sm text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
                    />
                    {question.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const options = question.options.filter((_, index) => index !== optionIndex);
                          const correctOption =
                            question.correctOption === optionIndex
                              ? 0
                              : question.correctOption > optionIndex
                                ? question.correctOption - 1
                                : question.correctOption;
                          updateQuestion(questionIndex, { options, correctOption });
                        }}
                        aria-label={`Remove option ${optionIndex + 1}`}
                        className="rounded-lg p-2 text-[#71839a] hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {question.options.length < 6 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestion(questionIndex, { options: [...question.options, ""] })
                      }
                      className="text-xs font-semibold text-[#0e6fd0] hover:underline"
                    >
                      Add answer option
                    </button>
                  )}
                  <label className="ml-auto flex items-center gap-2 text-xs font-medium text-[#5b6e86]">
                    Points
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={question.points}
                      onChange={(event) =>
                        updateQuestion(questionIndex, {
                          points: Number(event.target.value),
                        })
                      }
                      className="w-20 rounded-lg border border-[#ccd9e8] px-2 py-1.5 text-sm text-[#0b1f45]"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-[#71839a]">
                  Select the radio button beside the correct answer.
                </p>
              </div>
            </fieldset>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => setQuestions((current) => [...current, createQuestionDraft()])}
            disabled={questions.length >= 100}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0e6fd0] hover:underline disabled:opacity-50"
          >
            <Plus size={16} /> Add question
          </button>
          <button
            type="submit"
            disabled={creating || courses.length === 0}
            className="inline-flex items-center justify-center rounded-full bg-[#0e6fd0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0a58a8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creating ? "Creating quiz..." : "Create quiz draft"}
          </button>
        </div>
      </form>

      <h3 className="mb-3 font-bold text-[#0b1f45]">Created activities</h3>
      {loading ? (
        <p className="py-4 text-sm text-[#5b6e86]">Loading activities...</p>
      ) : activities.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          No activities found. Apply the learning activities migrations in Supabase, then refresh.
        </div>
      ) : (
        <div className="space-y-3">
          {activities.map((activity) => {
            const isOpen = activity.status === "open";
            return (
              <article key={activity.id} className="rounded-2xl border border-[#dde8f5] p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-[#0e6fd0]">
                        Day {activity.day_number}
                      </span>
                      <span className="rounded-full bg-[#e8f4fd] px-2.5 py-1 text-[11px] font-semibold uppercase text-[#0e6fd0]">
                        {activity.activity_type}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          isOpen ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {isOpen ? <CheckCircle2 size={12} /> : <LockKeyhole size={12} />}
                        {isOpen ? "Open to students" : activity.status === "draft" ? "Locked" : "Closed"}
                      </span>
                    </div>
                    <h4 className="font-semibold text-[#0b1f45]">{activity.title}</h4>
                    <p className="mt-1 text-sm text-[#5b6e86]">{activity.description}</p>
                    <p className="mt-2 text-xs text-[#71839a]">
                      Courses: {activity.courses.map((course) => course.title).join(", ") || "Unassigned"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void changeStatus(activity)}
                    disabled={updatingId !== null || activity.activity_type !== "quiz"}
                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                      isOpen ? "bg-slate-700 hover:bg-slate-800" : "bg-[#0e6fd0] hover:bg-[#0a58a8]"
                    }`}
                  >
                    {isOpen ? <LockKeyhole size={15} /> : <Unlock size={15} />}
                    {updatingId === activity.id
                      ? "Updating..."
                      : isOpen
                        ? "Close activity"
                        : "Unlock for students"}
                  </button>
                </div>
                <div className="mt-5 border-t border-[#edf2f8] pt-4">
                  <h5 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#0b1f45]">
                    <Trophy size={16} className="text-amber-500" />
                    Leaderboard ({activity.leaderboard.length}{" "}
                    {activity.leaderboard.length === 1 ? "attempt" : "attempts"})
                  </h5>
                  {activity.leaderboard.length === 0 ? (
                    <p className="text-sm text-[#71839a]">No students have submitted this activity yet.</p>
                  ) : (
                    <div className="max-h-72 overflow-auto">
                      <table className="w-full min-w-[420px] text-left text-sm">
                        <thead className="sticky top-0 bg-white text-xs uppercase tracking-wide text-[#71839a]">
                          <tr>
                            <th className="py-2 pr-3">Rank</th>
                            <th className="py-2 pr-3">Student</th>
                            <th className="py-2 pr-3">Score</th>
                            <th className="py-2">Submitted</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#edf2f8]">
                          {activity.leaderboard.map((entry) => (
                            <tr key={`${entry.rank}-${entry.studentName}-${entry.submittedAt}`}>
                              <td className="py-2.5 pr-3 font-semibold text-[#0e6fd0]">#{entry.rank}</td>
                              <td className="py-2.5 pr-3 font-medium text-[#0b1f45]">{entry.studentName}</td>
                              <td className="py-2.5 pr-3 text-[#425873]">
                                {entry.score}/{entry.totalPoints}
                              </td>
                              <td className="py-2.5 text-[#71839a]">
                                {new Date(entry.submittedAt).toLocaleString("en-IN", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
