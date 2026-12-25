import { redirect } from "next/navigation";
import { HOME_PATH } from "@/lib/portal/session";

export default function Page() {
  redirect(HOME_PATH);
}
