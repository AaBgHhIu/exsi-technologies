"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Boxes,
  Download,
  LockKeyhole,
  Plus,
  RotateCcw,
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

interface OverallLeaderboardEntry {
  rank: number;
  studentName: string;
  score: number;
  totalPoints: number;
  percentage: number;
  activitiesCompleted: number;
  submittedAt: string;
}

interface CourseOverallLeaderboard {
  courseId: string;
  courseTitle: string;
  entries: OverallLeaderboardEntry[];
}

interface AdminActivity {
  id: string;
  slug: string;
  title: string;
  description: string;
  day_number: number;
  status: "draft" | "open" | "closed";
  activity_type: "quiz" | "debug" | "block_sort";
  courses: AdminCourse[];
  leaderboard: AdminLeaderboardEntry[];
}

interface QuizQuestionDraft {
  prompt: string;
  options: string[];
  correctOption: number;
  points: number;
}

interface BlockDraft {
  prompt: string;
  label: string;
  points: number;
}

type NewActivityType = "quiz" | "block_sort";

function createQuestionDraft(): QuizQuestionDraft {
  return { prompt: "", options: ["", "", "", ""], correctOption: 0, points: 1 };
}

function createBlockDraft(): BlockDraft {
  return { prompt: "", label: "", points: 1 };
}

function csvCell(value: string | number) {
  const text = String(value);
  const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: (string | number)[], rows: (string | number)[][]) {
  const content = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function ActivityReleasePanel() {
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [overallLeaderboards, setOverallLeaderboards] = useState<CourseOverallLeaderboard[]>([]);
  const [selectedOverallCourseId, setSelectedOverallCourseId] = useState("");
  const [activeTab, setActiveTab] = useState<"activities" | "overall" | "add">("activities");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [activityType, setActivityType] = useState<NewActivityType>("quiz");
  const [dayNumber, setDayNumber] = useState("1");
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionDraft[]>([createQuestionDraft()]);
  const [blocks, setBlocks] = useState<BlockDraft[]>([createBlockDraft(), createBlockDraft()]);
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
      setOverallLeaderboards(result.overallLeaderboards || []);
      setSelectedOverallCourseId((current) => current || result.courses[0]?.id || "");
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

  function updateBlock(index: number, patch: Partial<BlockDraft>) {
    setBlocks((current) =>
      current.map((block, blockIndex) => (blockIndex === index ? { ...block, ...patch } : block))
    );
  }

  async function createActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityType,
          title,
          description,
          dayNumber: Number(dayNumber),
          courseIds: selectedCourseIds,
          ...(activityType === "quiz" ? { questions } : { blocks }),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create this activity.");
      setTitle("");
      setDescription("");
      setDayNumber("1");
      setSelectedCourseIds([]);
      setQuestions([createQuestionDraft()]);
      setBlocks([createBlockDraft(), createBlockDraft()]);
      setActivityType("quiz");
      setActiveTab("activities");
      await loadActivities();
      setNotice("Activity created as a draft. Open it when it is ready for students.");
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create this activity.");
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

  async function runDeleteAction(
    payload: Record<string, string>,
    confirmation: string,
    successMessage: (result: { deletedAttempts?: number }) => string,
    busyKey: string
  ) {
    if (!window.confirm(confirmation)) return;
    setUpdatingId(busyKey);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/activities", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update this activity.");
      await loadActivities();
      setNotice(successMessage(result));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update leaderboard data.");
    } finally {
      setUpdatingId(null);
    }
  }

  function deleteActivity(activity: AdminActivity) {
    void runDeleteAction(
      { action: "delete-activity", activityId: activity.id },
      `Permanently delete "${activity.title}" and all of its questions and student attempts? This cannot be undone.`,
      () => "Activity and its student attempts were deleted.",
      `delete:${activity.id}`
    );
  }

  function clearActivityLeaderboard(activity: AdminActivity) {
    void runDeleteAction(
      { action: "clear-activity", activityId: activity.id },
      `Permanently clear all attempts and leaderboard results for "${activity.title}"? Students can submit again when the activity is open.`,
      (result) => `Cleared ${result.deletedAttempts || 0} attempt(s) for ${activity.title}.`,
      `clear:${activity.id}`
    );
  }

  function clearCourseLeaderboards(course: AdminCourse) {
    void runDeleteAction(
      { action: "clear-course", courseId: course.id },
      `Permanently clear all activity attempts and leaderboard results for every activity in "${course.title}"? Students can submit again when each activity is open. This cannot be undone.`,
      (result) => `Cleared ${result.deletedAttempts || 0} attempt(s) for ${course.title}.`,
      `course:${course.id}`
    );
  }

  function exportActivityLeaderboard(activity: AdminActivity) {
    downloadCsv(
      `${activity.slug}-leaderboard.csv`,
      ["Rank", "Student", "Score", "Possible points", "Submitted at"],
      activity.leaderboard.map((entry) => [
        entry.rank,
        entry.studentName,
        entry.score,
        entry.totalPoints,
        new Date(entry.submittedAt).toLocaleString("en-IN"),
      ])
    );
  }

  function exportOverallLeaderboard(leaderboard: CourseOverallLeaderboard) {
    downloadCsv(
      `${leaderboard.courseId}-overall-leaderboard.csv`,
      [
        "Rank",
        "Student",
        "Earned points",
        "Possible points",
        "Percentage",
        "Activities completed",
        "Latest submission",
      ],
      leaderboard.entries.map((entry) => [
        entry.rank,
        entry.studentName,
        entry.score,
        entry.totalPoints,
        `${entry.percentage}%`,
        entry.activitiesCompleted,
        new Date(entry.submittedAt).toLocaleString("en-IN"),
      ])
    );
  }

  const selectedOverallLeaderboard = overallLeaderboards.find(
    (leaderboard) => leaderboard.courseId === selectedOverallCourseId
  );
  const selectedOverallCourse = courses.find((course) => course.id === selectedOverallCourseId);

  return (
    <section className="mb-8 rounded-[24px] border border-[#dde8f5] bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8f4fd] text-[#0e6fd0]">
          <ClipboardList size={20} />
        </span>
        <div>
          <h2 className="text-lg font-bold text-[#0b1f45]">Learning activities</h2>
          <p className="mt-1 text-sm text-[#5b6e86]">
            Create a quiz or block-matching activity for one course, then release it and review results.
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

      <div role="tablist" aria-label="Learning activity tools" className="mb-5 flex flex-wrap gap-2 border-b border-[#e5edf5] pb-3">
        {[
          { id: "activities", label: "Activities" },
          { id: "overall", label: "Overall leaderboard" },
          { id: "add", label: "Add activity" },
        ].map((tab) => (
          <button
            key={tab.id}
            id={`activity-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`activity-panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id as "activities" | "overall" | "add")}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-[#0e6fd0] text-white"
                : "bg-[#f3f7fb] text-[#425873] hover:bg-[#e8f4fd]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "add" && (
      <form id="activity-panel-add" role="tabpanel" aria-labelledby="activity-tab-add" onSubmit={createActivity} className="mb-8 rounded-2xl border border-[#dde8f5] bg-[#f8fbfe] p-4 sm:p-6">
        <h3 className="font-bold text-[#0b1f45]">Create learning activity</h3>
        <p className="mt-1 text-sm text-[#5b6e86]">
          Activities start as drafts. Student scores are calculated on the server.
        </p>

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-semibold text-[#425873]">Activity format</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              { id: "quiz", label: "Knowledge quiz", detail: "Choose the correct answer for each question.", icon: ClipboardList },
              { id: "block_sort", label: "Block matching", detail: "Match each diagram block with its label.", icon: Boxes },
            ] as const).map((option) => {
              const Icon = option.icon;
              const selected = activityType === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActivityType(option.id)}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                    selected
                      ? "border-[#0e6fd0] bg-[#f0f8ff] ring-1 ring-[#0e6fd0]"
                      : "border-[#dde8f5] bg-white hover:border-[#b5d6f3]"
                  }`}
                >
                  <Icon size={18} className={selected ? "mt-0.5 text-[#0e6fd0]" : "mt-0.5 text-[#71839a]"} />
                  <span>
                    <span className="block text-sm font-semibold text-[#0b1f45]">{option.label}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-[#71839a]">{option.detail}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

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

        {activityType === "quiz" ? (
        <div className="mt-6">
        <div className="space-y-4">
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
            {creating ? "Creating activity..." : "Create quiz draft"}
          </button>
        </div>
        </div>
        ) : (
          <div className="mt-6 space-y-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h4 className="text-sm font-semibold text-[#0b1f45]">Diagram blocks and labels</h4>
                <p className="mt-1 text-xs leading-relaxed text-[#71839a]">
                  Describe what each block does and enter its matching label. Students will match shuffled labels to these blocks.
                </p>
              </div>
              <span className="text-xs text-[#71839a]">{blocks.length} / 30 blocks</span>
            </div>
            {blocks.map((block, blockIndex) => (
              <fieldset key={blockIndex} className="rounded-xl border border-[#dde8f5] bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <legend className="font-semibold text-[#0b1f45]">Block {blockIndex + 1}</legend>
                  {blocks.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setBlocks((current) => current.filter((_, index) => index !== blockIndex))}
                      aria-label={`Remove block ${blockIndex + 1}`}
                      className="rounded-lg p-2 text-[#71839a] hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                <label className="block text-sm font-medium text-[#425873]">
                  Block description or function
                  <textarea
                    required
                    maxLength={2000}
                    rows={2}
                    value={block.prompt}
                    onChange={(event) => updateBlock(blockIndex, { prompt: event.target.value })}
                    placeholder="Describe the role of this block in the diagram"
                    className="mt-1.5 w-full resize-y rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
                  />
                </label>
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  <label className="block text-sm font-medium text-[#425873]">
                    Correct label
                    <input
                      required
                      maxLength={200}
                      value={block.label}
                      onChange={(event) => updateBlock(blockIndex, { label: event.target.value })}
                      placeholder="Label students should place here"
                      className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#5b6e86]">
                    Points
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={block.points}
                      onChange={(event) => updateBlock(blockIndex, { points: Number(event.target.value) })}
                      className="w-20 rounded-lg border border-[#ccd9e8] bg-white px-2 py-2 text-sm text-[#0b1f45]"
                    />
                  </label>
                </div>
              </fieldset>
            ))}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setBlocks((current) => [...current, createBlockDraft()])}
                disabled={blocks.length >= 30}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0e6fd0] hover:underline disabled:opacity-50"
              >
                <Plus size={16} /> Add diagram block
              </button>
              <button
                type="submit"
                disabled={creating || courses.length === 0}
                className="inline-flex items-center justify-center rounded-full bg-[#0e6fd0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0a58a8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creating ? "Creating activity..." : "Create block-matching draft"}
              </button>
            </div>
          </div>
        )}
      </form>
      )}

      {activeTab === "overall" && (
        <div id="activity-panel-overall" role="tabpanel" aria-labelledby="activity-tab-overall">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <label className="w-full text-sm font-medium text-[#425873] sm:max-w-md">
              Course
              <select
                value={selectedOverallCourseId}
                onChange={(event) => setSelectedOverallCourseId(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => selectedOverallLeaderboard && exportOverallLeaderboard(selectedOverallLeaderboard)}
                disabled={!selectedOverallLeaderboard?.entries.length}
                className="inline-flex items-center gap-2 rounded-full border border-[#ccd9e8] px-4 py-2.5 text-sm font-semibold text-[#0b1f45] hover:bg-[#f5f9ff] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={15} /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => selectedOverallCourse && clearCourseLeaderboards(selectedOverallCourse)}
                disabled={!selectedOverallLeaderboard?.entries.length || updatingId !== null}
                className="inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw size={15} /> Clear course results
              </button>
            </div>
          </div>
          <p className="mb-4 text-xs leading-relaxed text-[#71839a]">
            Overall score is earned points divided by the possible points across this course&apos;s released activities.
            Clearing course results permanently deletes all attempts for this course. Reopen activities before students retake them.
          </p>
          {loading ? (
            <p className="py-4 text-sm text-[#5b6e86]">Loading overall leaderboard...</p>
          ) : !selectedOverallLeaderboard?.entries.length ? (
            <p className="rounded-xl border border-[#dde8f5] bg-[#f8fbfe] p-5 text-sm text-[#71839a]">
              No results are available for this course yet.
            </p>
          ) : (
            <div className="max-h-[32rem] overflow-auto rounded-xl border border-[#edf2f8]">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="sticky top-0 bg-white text-xs uppercase tracking-wide text-[#71839a]">
                  <tr>
                    <th className="px-3 py-3">Rank</th>
                    <th className="px-3 py-3">Student</th>
                    <th className="px-3 py-3">Overall score</th>
                    <th className="px-3 py-3">Activities</th>
                    <th className="px-3 py-3">Latest submission</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2f8]">
                  {selectedOverallLeaderboard.entries.map((entry) => (
                    <tr key={`${entry.rank}-${entry.studentName}-${entry.submittedAt}`}>
                      <td className="px-3 py-3 font-semibold text-[#0e6fd0]">#{entry.rank}</td>
                      <td className="px-3 py-3 font-medium text-[#0b1f45]">{entry.studentName}</td>
                      <td className="px-3 py-3 text-[#425873]">
                        {entry.score}/{entry.totalPoints} ({entry.percentage}%)
                      </td>
                      <td className="px-3 py-3 text-[#425873]">{entry.activitiesCompleted}</td>
                      <td className="px-3 py-3 text-[#71839a]">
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
      )}

      {activeTab === "activities" && (
      <div id="activity-panel-activities" role="tabpanel" aria-labelledby="activity-tab-activities">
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
                        {activity.activity_type === "block_sort"
                          ? "Block matching"
                          : activity.activity_type === "debug"
                            ? "Verilog debug"
                            : "Quiz"}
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
                    disabled={updatingId !== null || activity.activity_type === "debug"}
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
                  <div className="mb-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => exportActivityLeaderboard(activity)}
                      disabled={!activity.leaderboard.length}
                      className="inline-flex items-center gap-2 rounded-full border border-[#ccd9e8] px-3 py-2 text-xs font-semibold text-[#0b1f45] hover:bg-[#f5f9ff] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Download size={14} /> Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => clearActivityLeaderboard(activity)}
                      disabled={!activity.leaderboard.length || updatingId !== null}
                      className="inline-flex items-center gap-2 rounded-full border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw size={14} /> Clear results
                    </button>
                  </div>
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
                <div className="mt-4 flex justify-end border-t border-[#edf2f8] pt-3">
                  <button
                    type="button"
                    onClick={() => deleteActivity(activity)}
                    disabled={updatingId !== null}
                    className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 size={14} /> Delete activity
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </div>
      )}
    </section>
  );
}
