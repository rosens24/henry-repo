"use client";

import { forwardRef, FormEvent, useState } from "react";
import { SendHorizontal, Terminal } from "lucide-react";

type CommandInputProps = {
  history: string[];
  isLoading: boolean;
  onSubmit: (command: string) => void;
};

export const CommandInput = forwardRef<HTMLInputElement, CommandInputProps>(function CommandInput(
  { history, isLoading, onSubmit },
  ref,
) {
  const [command, setCommand] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(command);
    setCommand("");
  }

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-2">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <label className="flex flex-1 items-center gap-2 rounded-lg border border-transparent bg-black/40 px-3 py-2 focus-within:border-amber-300/35">
          <Terminal className="size-4 shrink-0 text-zinc-500" />
          <input
            ref={ref}
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            placeholder="Ask LEO..."
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-600"
            suppressHydrationWarning
          />
        </label>
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-black transition hover:bg-white disabled:opacity-60 sm:min-h-0"
        >
          <SendHorizontal className="size-4" />
          {isLoading ? "Running" : "Run"}
        </button>
      </form>
      {history.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {history.map((item, index) => (
            <button
              key={`${item}-${index}`}
              type="button"
              onClick={() => setCommand(item)}
              className="rounded-md border border-zinc-800 bg-black/30 px-2.5 py-1 text-[11px] text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
});
