import { Suspense } from "react";
import { DatePickerInput } from "@mantine/dates";
import { Button } from "@/components/ui/button";

export default function DemoPage() {
  return (
    <main className="flex flex-1 flex-col items-start gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Component demo</h1>
      <p>shadcn/ui and Mantine share this screen with a single CSS reset.</p>
      <div className="flex flex-wrap items-end gap-4">
        <Button>Save</Button>
        {/* Mantine's date picker reads the current date during render; keep it
            out of the static prerender (Next 16 Cache Components). */}
        <Suspense fallback={<div className="h-16 w-56" aria-hidden />}>
          <DatePickerInput
            label="Due date"
            placeholder="Pick a date"
            className="w-56"
          />
        </Suspense>
      </div>
    </main>
  );
}
