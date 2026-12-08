import type { Metadata } from "next";
import DiagramChallengeClient from "@/components/activities/DiagramChallengeClient";

export const metadata: Metadata = {
  title: "Interactive Diagram Challenge",
  description: "Construct and submit an interactive engineering block diagram.",
};

export default function DiagramChallengePage({
  params,
}: {
  params: { activityId: string };
}) {
  return <DiagramChallengeClient activityId={params.activityId} />;
}
