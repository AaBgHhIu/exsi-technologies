import type { Metadata } from "next";
import StudentActivities from "@/components/activities/StudentActivities";

export const metadata: Metadata = {
  title: "Learning Activities",
  description: "Practice course concepts and track your quiz progress.",
};

export default function ActivitiesPage() {
  return <StudentActivities />;
}
