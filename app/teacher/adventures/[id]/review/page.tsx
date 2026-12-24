import { ReviewClient } from "@/components/eduhub/teacher/ReviewClient";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  return <ReviewClient adventureId={(await params).id} />;
}
