"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, LockKeyhole, Unlock } from "lucide-react";

interface AdminActivity {
  id: string;
  slug: string;
  title: string;
  description: string;
  day_number: number;
  status: "draft" | "open" | "closed";
}

export default function ActivityReleasePanel() {
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function loadActivities() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/activities");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load activities.");
      setActivities(result.activities);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load activities.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadActivities();
  }, []);

  async function changeStatus(activity: AdminActivity) {
    const status = activity.status === "open" ? "closed" : "open";
    setUpdatingId(activity.id);
    setError("");
    try {
      const response = await fetch("/api/admin/activities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityId: activity.id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update this activity.");
      setActivities((current) =>
        current.map((item) => (item.id === activity.id ? result.activity : item))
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
          <h2 className="text-lg font-bold text-[#0b1f45]">Learning activity release</h2>
          <p className="mt-1 text-sm text-[#5b6e86]">
            Open or close a quiz for students with an approved course registration.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-4 text-sm text-[#5b6e86]">Loading activities...</p>
      ) : activities.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          No activities found. Apply the learning activities migration in Supabase, then refresh.
        </div>
      ) : (
        <div className="space-y-3">
          {activities.map((activity) => {
            const isOpen = activity.status === "open";
            return (
              <article
                key={activity.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#dde8f5] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-[#0e6fd0]">
                      Day {activity.day_number}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        isOpen
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isOpen ? <CheckCircle2 size={12} /> : <LockKeyhole size={12} />}
                      {isOpen ? "Open to students" : activity.status === "draft" ? "Locked" : "Closed"}
                    </span>
                  </div>
                  <h3 className="font-semibold text-[#0b1f45]">{activity.title}</h3>
                  <p className="mt-1 text-sm text-[#5b6e86]">{activity.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void changeStatus(activity)}
                  disabled={updatingId !== null}
                  className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                    isOpen
                      ? "bg-slate-700 hover:bg-slate-800"
                      : "bg-[#0e6fd0] hover:bg-[#0a58a8]"
                  }`}
                >
                  {isOpen ? <LockKeyhole size={15} /> : <Unlock size={15} />}
                  {updatingId === activity.id
                    ? "Updating..."
                    : isOpen
                      ? "Close activity"
                      : "Unlock for students"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
