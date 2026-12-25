import { redirect } from "next/navigation";
import { STUDENT_HOME_PATH } from "@/lib/student/session";

export default function Page() {
  redirect(STUDENT_HOME_PATH);
}
