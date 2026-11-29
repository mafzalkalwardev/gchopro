import { redirect } from "next/navigation";
import { screenText } from "@/lib/copy";

export default async function NewPage() {
  await screenText("new_message");
  redirect("/");
}
