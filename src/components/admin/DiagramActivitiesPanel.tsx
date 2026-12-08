"use client";

import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import type {
  DiagramBlock,
  DiagramDocument,
  DiagramPort,
  DiagramEvaluation,
} from "@/lib/diagram-activities";
import DiagramEditor from "@/components/activities/DiagramEditor";

interface AdminCourse {
  id: string;
  title: string;
}

interface AdminSubmission {
  id: string;
  userId: string;
  studentName: string;
  diagram: DiagramDocument;
  status: "draft" | "submitted" | "evaluated";
  submittedAt: string | null;
  evaluationStatus: "correct" | "partially_correct" | "incorrect" | null;
  suggestedScore: number | null;
  evaluationDetails: DiagramEvaluation | null;
  score: number | null;
  feedback: string;
  evaluatedAt: string | null;
}

interface AdminDiagramActivity {
  id: string;
  slug: string;
  title: string;
  description: string;
  day_number: number;
  status: "draft" | "open" | "closed";
  allow_resubmission: boolean;
  courses: AdminCourse[];
  config: {
    topic: string;
    difficulty: "beginner" | "intermediate" | "advanced";
    instructions: string;
    blocks: DiagramBlock[];
    reference_diagram: DiagramDocument;
    reference_image_url: string | null;
    time_limit_minutes: number | null;
    submission_deadline: string | null;
  } | null;
  submissions: AdminSubmission[];
}

function createBlock(): DiagramBlock {
  return {
    id: `block-${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
    name: "",
    description: "",
    category: "",
    inputs: [{ id: "input-1", label: "Input" }],
    outputs: [{ id: "output-1", label: "Output" }],
    allowMultiple: false,
  };
}

function dateForInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function portsFromText(value: string, prefix: "input" | "output"): DiagramPort[] {
  return value
    .split(",")
    .map((label) => label.trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((label, index) => ({ id: `${prefix}-${index + 1}`, label }));
}

function portsToText(ports: DiagramPort[]) {
  return ports.map((port) => port.label).join(", ");
}

export default function DiagramActivitiesPanel() {
  const [activities, setActivities] = useState<AdminDiagramActivity[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(null);
  const [expandedSubmissionId, setExpandedSubmissionId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [topic, setTopic] = useState("");
  const [instructions, setInstructions] = useState("");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [dayNumber, setDayNumber] = useState("1");
  const [courseId, setCourseId] = useState("");
  const [blocks, setBlocks] = useState<DiagramBlock[]>(() => [createBlock(), createBlock()]);
  const [referenceDiagram, setReferenceDiagram] = useState<DiagramDocument>({ nodes: [], edges: [] });
  const [referenceImageUrl, setReferenceImageUrl] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState("");
  const [submissionDeadline, setSubmissionDeadline] = useState("");
  const [allowResubmission, setAllowResubmission] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadActivities() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/diagram-activities");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load block diagram activities.");
      setActivities(result.activities);
      setCourses(result.courses);
      setCourseId((current) => current || result.courses[0]?.id || "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load block diagram activities.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadActivities();
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setTopic("");
    setInstructions("");
    setDifficulty("beginner");
    setDayNumber("1");
    setBlocks([createBlock(), createBlock()]);
    setReferenceDiagram({ nodes: [], edges: [] });
    setReferenceImageUrl("");
    setTimeLimitMinutes("");
    setSubmissionDeadline("");
    setAllowResubmission(false);
  }

  function updateBlock(index: number, patch: Partial<DiagramBlock>) {
    setBlocks((current) => current.map((block, blockIndex) =>
      blockIndex === index ? { ...block, ...patch } : block
    ));
  }

  function changePorts(index: number, portType: "inputs" | "outputs", text: string) {
    const updated = portsFromText(text, portType === "inputs" ? "input" : "output");
    const blockId = blocks[index]?.id;
    updateBlock(index, { [portType]: updated });
    if (!blockId) return;

    setReferenceDiagram((current) => {
      const currentNodeIds = new Set(current.nodes.filter((node) => node.blockId === blockId).map((node) => node.id));
      const allowedPortIds = new Set(updated.map((port) => port.id));
      const edges = current.edges.filter((edge) => {
        if (portType === "inputs" && currentNodeIds.has(edge.target)) return allowedPortIds.has(edge.targetHandle);
        if (portType === "outputs" && currentNodeIds.has(edge.source)) return allowedPortIds.has(edge.sourceHandle);
        return true;
      });
      return { ...current, edges };
    });
  }

  function removeBlock(index: number) {
    const block = blocks[index];
    if (!block) return;
    setBlocks((current) => current.filter((_, blockIndex) => blockIndex !== index));
    setReferenceDiagram((current) => {
      const removedNodeIds = new Set(current.nodes.filter((node) => node.blockId === block.id).map((node) => node.id));
      return {
        nodes: current.nodes.filter((node) => node.blockId !== block.id),
        edges: current.edges.filter((edge) => !removedNodeIds.has(edge.source) && !removedNodeIds.has(edge.target)),
      };
    });
  }

  function editActivity(activity: AdminDiagramActivity) {
    if (!activity.config) {
      setError("This activity is missing its diagram configuration.");
      return;
    }
    setEditingId(activity.id);
    setTitle(activity.title);
    setDescription(activity.description);
    setTopic(activity.config.topic);
    setInstructions(activity.config.instructions);
    setDifficulty(activity.config.difficulty);
    setDayNumber(String(activity.day_number));
    setCourseId(activity.courses[0]?.id || "");
    setBlocks(activity.config.blocks);
    setReferenceDiagram(activity.config.reference_diagram);
    setReferenceImageUrl(activity.config.reference_image_url || "");
    setTimeLimitMinutes(activity.config.time_limit_minutes ? String(activity.config.time_limit_minutes) : "");
    setSubmissionDeadline(dateForInput(activity.config.submission_deadline));
    setAllowResubmission(activity.allow_resubmission);
    setFormVisible(true);
    window.scrollTo({ top: document.getElementById("diagram-activity-form")?.offsetTop || 0, behavior: "smooth" });
  }

  async function submitActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/diagram-activities", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: editingId ? "update" : undefined,
          activityId: editingId || undefined,
          courseId: editingId ? undefined : courseId,
          title,
          description,
          topic,
          instructions,
          difficulty,
          dayNumber: Number(dayNumber),
          timeLimitMinutes: timeLimitMinutes ? Number(timeLimitMinutes) : null,
          submissionDeadline: submissionDeadline ? new Date(submissionDeadline).toISOString() : "",
          referenceImageUrl,
          allowResubmission,
          blocks,
          referenceDiagram,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this activity.");
      resetForm();
      setFormVisible(false);
      setNotice(editingId ? "Diagram activity updated." : "Diagram activity created as a draft.");
      await loadActivities();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this activity.");
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(activity: AdminDiagramActivity, status: AdminDiagramActivity["status"]) {
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/diagram-activities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", activityId: activity.id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update the activity status.");
      await loadActivities();
      setNotice(`Activity is now ${status}.`);
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not update the activity status.");
    }
  }

  async function deleteActivity(activity: AdminDiagramActivity) {
    if (!window.confirm(`Permanently delete "${activity.title}" and all diagram submissions?`)) return;
    setError("");
    try {
      const response = await fetch("/api/admin/diagram-activities", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityId: activity.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete the activity.");
      await loadActivities();
      setNotice("Diagram activity and submissions deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete the activity.");
    }
  }

  async function evaluateSubmission(
    activityId: string,
    submissionId: string,
    evaluationStatus: "correct" | "partially_correct" | "incorrect",
    score: number,
    feedback: string
  ) {
    const response = await fetch("/api/admin/diagram-activities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "evaluate",
        activityId,
        submissionId,
        evaluationStatus,
        score,
        feedback,
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not save the evaluation.");
    await loadActivities();
    setNotice("Evaluation saved. The student can now view the result and feedback.");
  }

  return (
    <section className="mb-8 rounded-[24px] border border-[#dde8f5] bg-white p-5 shadow-sm sm:p-7">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#e8f4fd] px-3 py-1 text-xs font-semibold text-[#0e6fd0]">
            <CheckCircle2 size={14} /> Interactive engineering activities
          </div>
          <h2 className="text-xl font-bold text-[#0b1f45]">Block Diagram Activities</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#5b6e86]">
            Build a reference architecture, publish a challenge for one course, and review student diagrams.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (formVisible) resetForm();
            setFormVisible((visible) => !visible);
          }}
          className="inline-flex w-fit items-center gap-2 rounded-full bg-[#0e6fd0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0a58a8]"
        >
          {formVisible ? <X size={15} /> : <Plus size={15} />}
          {formVisible ? "Close editor" : "Create diagram activity"}
        </button>
      </header>

      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      {formVisible && (
        <form id="diagram-activity-form" onSubmit={submitActivity} className="mb-6 rounded-2xl border border-[#dbe5ef] bg-[#f8fbfe] p-4 sm:p-6">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="font-bold text-[#0b1f45]">{editingId ? "Edit diagram activity" : "Create diagram activity"}</h3>
              <p className="mt-1 text-xs text-[#71839a]">The reference structure is stored separately and never shown to students.</p>
            </div>
            <button type="button" onClick={() => setPreviewVisible(true)} className="inline-flex w-fit items-center gap-2 rounded-full border border-[#ccd9e8] bg-white px-3 py-2 text-xs font-semibold text-[#27415e] hover:border-[#0e6fd0]">
              <Eye size={14} /> Preview as student
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#425873]">
              Activity title
              <input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
            </label>
            <label className="text-sm font-medium text-[#425873]">
              Technical topic
              <input required maxLength={120} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. Serial communication" className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
            </label>
            <label className="text-sm font-medium text-[#425873]">
              Day number
              <input required type="number" min="1" max="365" value={dayNumber} onChange={(event) => setDayNumber(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
            </label>
            <label className="text-sm font-medium text-[#425873]">
              Difficulty
              <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]">
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            {!editingId && (
              <label className="text-sm font-medium text-[#425873] sm:col-span-2">
                Course
                <select required value={courseId} onChange={(event) => setCourseId(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]">
                  <option value="" disabled>Select one course</option>
                  {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
                </select>
              </label>
            )}
            <label className="text-sm font-medium text-[#425873] sm:col-span-2">
              Short description
              <textarea required maxLength={2000} rows={2} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1.5 w-full resize-y rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
            </label>
            <label className="text-sm font-medium text-[#425873] sm:col-span-2">
              Student instructions
              <textarea required maxLength={2000} rows={3} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Explain what students should construct and how signals should flow." className="mt-1.5 w-full resize-y rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
            </label>
            <label className="text-sm font-medium text-[#425873]">
              Reference image URL (optional)
              <input type="url" maxLength={500} value={referenceImageUrl} onChange={(event) => setReferenceImageUrl(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
            </label>
            <label className="text-sm font-medium text-[#425873]">
              Time limit in minutes (optional)
              <input type="number" min="1" max="480" value={timeLimitMinutes} onChange={(event) => setTimeLimitMinutes(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
            </label>
            <label className="text-sm font-medium text-[#425873]">
              Submission deadline (optional)
              <input type="datetime-local" value={submissionDeadline} onChange={(event) => setSubmissionDeadline(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
            </label>
            <label className="mt-6 flex items-center gap-2 text-sm text-[#425873]">
              <input type="checkbox" checked={allowResubmission} onChange={(event) => setAllowResubmission(event.target.checked)} className="accent-[#0e6fd0]" />
              Allow students to revise and resubmit after submission
            </label>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h4 className="font-semibold text-[#0b1f45]">Available blocks</h4>
                <p className="mt-1 text-xs text-[#71839a]">Define input and output ports as comma-separated labels.</p>
              </div>
              <button type="button" onClick={() => setBlocks((current) => current.length < 50 ? [...current, createBlock()] : current)} disabled={blocks.length >= 50} className="inline-flex items-center gap-1.5 rounded-full border border-[#ccd9e8] bg-white px-3 py-2 text-xs font-semibold text-[#0e6fd0] disabled:opacity-50">
                <Plus size={13} /> Add block
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {blocks.map((block, index) => (
                <fieldset key={block.id} className="rounded-xl border border-[#dde8f5] bg-white p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <legend className="text-sm font-semibold text-[#0b1f45]">Block {index + 1}</legend>
                    {blocks.length > 2 && (
                      <button type="button" onClick={() => removeBlock(index)} aria-label={`Remove block ${index + 1}`} className="rounded-lg p-2 text-[#71839a] hover:bg-red-50 hover:text-red-700"><Trash2 size={14} /></button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-medium text-[#5b6e86] sm:col-span-2">Block name
                      <input required maxLength={100} value={block.name} onChange={(event) => updateBlock(index, { name: event.target.value })} className="mt-1 w-full rounded-lg border border-[#ccd9e8] px-3 py-2 text-sm text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
                    </label>
                    <label className="text-xs font-medium text-[#5b6e86] sm:col-span-2">Functional description
                      <textarea maxLength={500} rows={2} value={block.description} onChange={(event) => updateBlock(index, { description: event.target.value })} className="mt-1 w-full resize-y rounded-lg border border-[#ccd9e8] px-3 py-2 text-sm text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
                    </label>
                    <label className="text-xs font-medium text-[#5b6e86]">Category
                      <input maxLength={60} value={block.category} onChange={(event) => updateBlock(index, { category: event.target.value })} className="mt-1 w-full rounded-lg border border-[#ccd9e8] px-3 py-2 text-sm text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
                    </label>
                    <label className="flex items-center gap-2 self-end pb-2 text-xs text-[#5b6e86]">
                      <input type="checkbox" checked={block.allowMultiple} onChange={(event) => updateBlock(index, { allowMultiple: event.target.checked })} className="accent-[#0e6fd0]" />
                      Reusable
                    </label>
                    <label className="text-xs font-medium text-[#5b6e86]">Input ports
                      <input value={portsToText(block.inputs)} onChange={(event) => changePorts(index, "inputs", event.target.value)} placeholder="Input" className="mt-1 w-full rounded-lg border border-[#ccd9e8] px-3 py-2 text-sm text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
                    </label>
                    <label className="text-xs font-medium text-[#5b6e86]">Output ports
                      <input value={portsToText(block.outputs)} onChange={(event) => changePorts(index, "outputs", event.target.value)} placeholder="Output" className="mt-1 w-full rounded-lg border border-[#ccd9e8] px-3 py-2 text-sm text-[#0b1f45] outline-none focus:border-[#0e6fd0]" />
                    </label>
                  </div>
                </fieldset>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold text-[#0b1f45]">Reference block diagram</h4>
            <p className="mb-3 mt-1 text-xs text-[#71839a]">Drag blocks onto the canvas. Connect output ports to input ports to define the reference signal flow.</p>
            <DiagramEditor blocks={blocks} value={referenceDiagram} onChange={setReferenceDiagram} />
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            {editingId && <button type="button" onClick={() => { resetForm(); setFormVisible(false); }} className="rounded-full border border-[#ccd9e8] bg-white px-5 py-2.5 text-sm font-semibold text-[#425873]">Cancel</button>}
            <button type="submit" disabled={saving || courses.length === 0} className="rounded-full bg-[#0e6fd0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0a58a8] disabled:opacity-50">
              {saving ? "Saving..." : editingId ? "Save activity changes" : "Create draft"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        <h3 className="font-semibold text-[#0b1f45]">Created challenges</h3>
        {loading ? (
          <p className="py-5 text-sm text-[#71839a]">Loading diagram activities...</p>
        ) : activities.length === 0 ? (
          <p className="rounded-xl border border-[#dde8f5] bg-[#f8fbfe] p-5 text-sm text-[#71839a]">No block diagram activities yet.</p>
        ) : activities.map((activity) => (
          <article key={activity.id} className="rounded-2xl border border-[#dde8f5] p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#e8f4fd] px-2.5 py-1 text-[10px] font-bold uppercase text-[#0e6fd0]">Day {activity.day_number}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${activity.status === "open" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{activity.status}</span>
                  <span className="rounded-full bg-[#f5f9ff] px-2.5 py-1 text-[10px] font-semibold text-[#5b6e86]">{activity.config?.difficulty || "Configuration missing"}</span>
                </div>
                <h4 className="font-bold text-[#0b1f45]">{activity.title}</h4>
                <p className="mt-1 text-sm text-[#5b6e86]">{activity.description}</p>
                <p className="mt-2 text-xs text-[#71839a]">{activity.config?.topic} · {activity.courses.map((course) => course.title).join(", ") || "Unassigned"} · {activity.config?.blocks.length || 0} blocks</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setExpandedActivityId((current) => current === activity.id ? null : activity.id)} className="inline-flex items-center gap-1.5 rounded-full border border-[#ccd9e8] px-3 py-2 text-xs font-semibold text-[#425873]">
                  {expandedActivityId === activity.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Submissions ({activity.submissions.length})
                </button>
                <button type="button" onClick={() => editActivity(activity)} className="inline-flex items-center gap-1.5 rounded-full border border-[#ccd9e8] px-3 py-2 text-xs font-semibold text-[#425873]"><Pencil size={13} /> Edit</button>
                {activity.status === "open" ? (
                  <>
                    <button type="button" onClick={() => void setStatus(activity, "closed")} className="rounded-full border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800">Close</button>
                    <button type="button" onClick={() => void setStatus(activity, "draft")} className="rounded-full border border-[#ccd9e8] px-3 py-2 text-xs font-semibold text-[#425873]">Unpublish</button>
                  </>
                ) : (
                  <button type="button" onClick={() => void setStatus(activity, "open")} className="rounded-full bg-[#0e6fd0] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0a58a8]">Publish</button>
                )}
                <button type="button" onClick={() => void deleteActivity(activity)} aria-label={`Delete ${activity.title}`} className="grid h-9 w-9 place-items-center rounded-full border border-red-200 text-red-700 hover:bg-red-50"><Trash2 size={14} /></button>
              </div>
            </div>

            {expandedActivityId === activity.id && (
              <div className="mt-5 space-y-3 border-t border-[#edf2f8] pt-4">
                {activity.submissions.length === 0 ? (
                  <p className="text-sm text-[#71839a]">No student progress or submissions yet.</p>
                ) : activity.submissions.map((submission) => (
                  <SubmissionReview
                    key={submission.id}
                    activityId={activity.id}
                    submission={submission}
                    blocks={activity.config?.blocks || []}
                    onEvaluate={evaluateSubmission}
                    expanded={expandedSubmissionId === submission.id}
                    onToggle={() => setExpandedSubmissionId((current) => current === submission.id ? null : submission.id)}
                  />
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {previewVisible && (
        <div role="dialog" aria-modal="true" aria-label="Student activity preview" className="fixed inset-0 z-[100] flex items-center justify-center bg-[#071a33]/70 p-3 sm:p-6">
          <div className="max-h-[94vh] w-full max-w-6xl overflow-y-auto rounded-2xl bg-[#f5f9ff] p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#0e6fd0]">Student preview</p>
                <h3 className="mt-1 text-xl font-bold text-[#0b1f45]">{title || "Untitled challenge"}</h3>
              </div>
              <button type="button" onClick={() => setPreviewVisible(false)} aria-label="Close preview" className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#425873]"><X size={18} /></button>
            </div>
            <div className="mb-4 rounded-2xl bg-white p-4">
              <p className="text-xs font-semibold text-[#0e6fd0]">{topic || "Topic"} · {difficulty}</p>
              <p className="mt-2 text-sm font-semibold text-[#0b1f45]">{description || "Activity description"}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-[#5b6e86]">{instructions || "Student instructions"}</p>
              {referenceImageUrl && <a href={referenceImageUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-semibold text-[#0e6fd0] underline">Open reference image</a>}
            </div>
            <DiagramEditor blocks={blocks} value={referenceDiagram} readOnly />
          </div>
        </div>
      )}
    </section>
  );
}

function SubmissionReview({
  activityId,
  submission,
  blocks,
  onEvaluate,
  expanded,
  onToggle,
}: {
  activityId: string;
  submission: AdminSubmission;
  blocks: DiagramBlock[];
  onEvaluate: (
    activityId: string,
    submissionId: string,
    evaluationStatus: "correct" | "partially_correct" | "incorrect",
    score: number,
    feedback: string
  ) => Promise<void>;
  expanded: boolean;
  onToggle: () => void;
}) {
  const [evaluationStatus, setEvaluationStatus] = useState<"correct" | "partially_correct" | "incorrect">(
    submission.evaluationStatus || "partially_correct"
  );
  const [score, setScore] = useState(String(submission.score ?? submission.suggestedScore ?? 0));
  const [feedback, setFeedback] = useState(submission.feedback);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function saveEvaluation() {
    setSaving(true);
    setError("");
    try {
      await onEvaluate(activityId, submission.id, evaluationStatus, Number(score), feedback);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save the evaluation.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="rounded-xl border border-[#e5edf5] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#0b1f45]">{submission.studentName}</p>
          <p className="mt-0.5 text-[10px] text-[#8292a5]">Student ID: {submission.userId}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${submission.status === "evaluated" ? "bg-emerald-50 text-emerald-700" : submission.status === "submitted" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
            {submission.status === "evaluated" ? "Evaluated" : submission.status === "submitted" ? "Under evaluation" : "In progress"}
          </span>
          <button type="button" onClick={onToggle} className="inline-flex items-center gap-1 rounded-full border border-[#ccd9e8] px-3 py-1.5 text-xs font-semibold text-[#425873]">
            {expanded ? "Hide review" : "Review diagram"}
          </button>
        </div>
      </div>
      {submission.submittedAt && <p className="mt-2 text-[10px] text-[#8292a5]">Submitted {new Date(submission.submittedAt).toLocaleString("en-IN")}</p>}
      {expanded && (
        <div className="mt-4 space-y-4 border-t border-[#edf2f8] pt-4">
          <DiagramEditor blocks={blocks} value={submission.diagram} readOnly />
          {submission.evaluationDetails && (
            <div className="grid gap-2 rounded-xl bg-[#f8fbfe] p-4 text-xs text-[#425873] sm:grid-cols-3">
              <span>Blocks matched: {submission.evaluationDetails.correctBlocks}</span>
              <span>Missing blocks: {submission.evaluationDetails.missingBlocks}</span>
              <span>Extra blocks: {submission.evaluationDetails.extraBlocks}</span>
              <span>Connections matched: {submission.evaluationDetails.correctConnections}</span>
              <span>Missing connections: {submission.evaluationDetails.missingConnections}</span>
              <span>Extra connections: {submission.evaluationDetails.extraConnections}</span>
              <span className="font-semibold text-[#0e6fd0]">Suggested score: {submission.suggestedScore}/100</span>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <label className="text-xs font-semibold text-[#425873]">Evaluation
              <select value={evaluationStatus} onChange={(event) => setEvaluationStatus(event.target.value as typeof evaluationStatus)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] bg-white px-3 py-2.5 text-sm text-[#0b1f45]">
                <option value="correct">Correct</option>
                <option value="partially_correct">Partially correct</option>
                <option value="incorrect">Incorrect</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-[#425873]">Score / 100
              <input type="number" min="0" max="100" value={score} onChange={(event) => setScore(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#ccd9e8] px-3 py-2.5 text-sm text-[#0b1f45]" />
            </label>
          </div>
          <label className="block text-xs font-semibold text-[#425873]">Individual feedback
            <textarea maxLength={2000} rows={3} value={feedback} onChange={(event) => setFeedback(event.target.value)} className="mt-1.5 w-full resize-y rounded-lg border border-[#ccd9e8] px-3 py-2.5 text-sm text-[#0b1f45]" />
          </label>
          {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
          {submission.status !== "draft" && (
            <button type="button" disabled={saving} onClick={() => void saveEvaluation()} className="rounded-full bg-[#0e6fd0] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save evaluation"}</button>
          )}
        </div>
      )}
    </article>
  );
}
