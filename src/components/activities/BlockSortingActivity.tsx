"use client";

import { useEffect, useState } from "react";
import { ArrowDown, Boxes, GripVertical } from "lucide-react";

interface SortingQuestion {
  id: string;
  position: number;
  prompt: string;
  options: string[];
  points: number;
}

interface BlockSortingActivityProps {
  questions: SortingQuestion[];
  submitting: boolean;
  onSubmit: (answers: Record<string, number>) => void;
}

function shuffleOptions(options: string[]) {
  const shuffled = options.map((label, index) => ({ label, index }));
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export default function BlockSortingActivity({
  questions,
  submitting,
  onSubmit,
}: BlockSortingActivityProps) {
  const [options, setOptions] = useState<{ label: string; index: number }[]>([]);
  const [assignments, setAssignments] = useState<Record<string, number>>({});
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    setOptions(shuffleOptions(questions[0]?.options || []));
    setAssignments({});
    setSelectedOption(null);
  }, [questions]);

  function placeLabel(questionId: string, optionIndex: number) {
    setAssignments((current) => {
      const next = Object.fromEntries(
        Object.entries(current).filter(
          ([assignedQuestionId, assignedOption]) =>
            assignedQuestionId !== questionId && assignedOption !== optionIndex
        )
      );
      next[questionId] = optionIndex;
      return next;
    });
    setSelectedOption(null);
  }

  function removeLabel(questionId: string) {
    setAssignments((current) => {
      const next = { ...current };
      delete next[questionId];
      return next;
    });
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>, questionId: string) {
    event.preventDefault();
    const rawOptionIndex = event.dataTransfer.getData("text/plain");
    if (!/^\d+$/.test(rawOptionIndex)) return;
    const optionIndex = Number(rawOptionIndex);
    if (Number.isInteger(optionIndex) && optionIndex >= 0 && optionIndex < options.length) {
      placeLabel(questionId, optionIndex);
    }
  }

  function handleTargetKeyDown(
    event: React.KeyboardEvent<HTMLDivElement>,
    questionId: string
  ) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (selectedOption !== null) placeLabel(questionId, selectedOption);
    else removeLabel(questionId);
  }

  const usedOptions = new Set(Object.values(assignments));
  const isComplete = questions.length > 0 && Object.keys(assignments).length === questions.length;

  return (
    <div>
      <div className="mb-5 flex items-start gap-3 rounded-xl bg-[#f0f8ff] p-4 text-sm text-[#425873]">
        <Boxes size={19} className="mt-0.5 shrink-0 text-[#0e6fd0]" />
        <p>
          Drag each label into the block it describes. On a touch screen, tap a label and then tap
          its block. You can move labels between blocks.
        </p>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {questions.map((question) => {
          const assignedOption = assignments[question.id];
          const assignedLabel =
            assignedOption === undefined ? null : question.options[assignedOption];

          return (
            <div
              key={question.id}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => handleDrop(event, question.id)}
              onClick={() => {
                if (selectedOption !== null) placeLabel(question.id, selectedOption);
                else if (assignedOption !== undefined) removeLabel(question.id);
              }}
              onKeyDown={(event) => handleTargetKeyDown(event, question.id)}
              role="button"
              tabIndex={0}
              aria-label={`Block ${question.position}: ${question.prompt}. ${
                assignedLabel ? `Assigned label: ${assignedLabel}.` : "No label assigned."
              }`}
              className={`rounded-2xl border-2 p-4 text-left transition-colors ${
                selectedOption !== null
                  ? "cursor-pointer border-dashed border-[#0e6fd0] bg-[#f5faff]"
                  : "border-[#dde8f5] bg-white hover:border-[#b5d6f3]"
              }`}
            >
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#e8f4fd] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#0e6fd0]">
                <Boxes size={12} /> Block {String(question.position).padStart(2, "0")}
              </span>
              <p className="min-h-12 text-sm font-medium leading-relaxed text-[#0b1f45]">
                {question.prompt}
              </p>
              <div
                className={`mt-3 flex min-h-12 items-center justify-center rounded-xl border border-dashed px-3 py-2 text-sm ${
                  assignedLabel
                    ? "border-[#9ccaf0] bg-[#f0f8ff] font-semibold text-[#0e6fd0]"
                    : "border-[#cbd8e6] text-[#8393a6]"
                }`}
              >
                {assignedLabel ? (
                  <span
                    draggable
                    onDragStart={(event) => {
                      event.stopPropagation();
                      event.dataTransfer.setData("text/plain", String(assignedOption));
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    {assignedLabel}
                  </span>
                ) : (
                  selectedOption !== null ? "Tap to place label" : "Drop label here"
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#dde8f5] bg-[#f8fbfe] p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#0b1f45]">
          <GripVertical size={16} className="text-[#0e6fd0]" />
          Labels to place
          <span className="text-xs font-normal text-[#71839a]">
            ({options.length - usedOptions.size} remaining)
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const used = usedOptions.has(option.index);
            return (
              <button
                key={`${option.index}-${option.label}`}
                type="button"
                draggable={!used}
                disabled={used}
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/plain", String(option.index));
                  event.dataTransfer.effectAllowed = "move";
                }}
                onClick={() => setSelectedOption((current) => current === option.index ? null : option.index)}
                aria-pressed={selectedOption === option.index}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${
                  used
                    ? "hidden"
                    : selectedOption === option.index
                      ? "border-[#0e6fd0] bg-[#0e6fd0] text-white"
                      : "border-[#cfdae5] bg-white text-[#27415e] hover:border-[#0e6fd0] hover:text-[#0e6fd0]"
                }`}
              >
                <GripVertical size={13} className="opacity-60" />
                {option.label}
              </button>
            );
          })}
          {options.length === 0 && (
            <p className="text-sm text-[#71839a]">No labels were configured for this activity.</p>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#71839a]">
          {isComplete
            ? "All blocks have a label. Submit when you are ready."
            : `${questions.length - Object.keys(assignments).length} block(s) still need a label.`}
        </p>
        <button
          type="button"
          onClick={() => onSubmit(assignments)}
          disabled={!isComplete || submitting}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0e6fd0] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0a58a8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowDown size={15} className="rotate-[-45deg]" />
          {submitting ? "Submitting..." : "Submit diagram"}
        </button>
      </div>
    </div>
  );
}
