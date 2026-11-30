"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { organiserApi } from "../../../lib/api";
import OrganiserShell from "../../../components/organiser-shell";
import OrganiserEventForm from "../../../components/organiser-event-form";

export default function NewEventPage() {
  const router = useRouter();
  return (
    <OrganiserShell title="Add an event">
      <div className="space-y-5">
        <Link href="/organiser" className="inline-flex items-center gap-1 text-sm font-bold text-[#007cc2] hover:underline"><ChevronLeft className="size-4" />Your events</Link>
        <OrganiserEventForm
          submitLabel="Save and add tickets"
          onSubmit={async (input) => {
            const e = await organiserApi.create(input);
            router.push(`/organiser/events/${e.id}`);
          }}
        />
      </div>
    </OrganiserShell>
  );
}
