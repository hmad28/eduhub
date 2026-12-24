import { TeacherClass } from "@/components/eduhub/teacher/TeacherClass";

export default async function TeacherClassPage({ params }: { params: Promise<{ id: string }> }) {
  return <TeacherClass classId={(await params).id} />;
}
