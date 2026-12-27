import type { ReactNode } from "react";

export function TaskStatus({ task }: { task: { busy: string; error: string; done: ReactNode } }) {
  return (
    <p role="status" className={task.error ? "status bad" : "status"}>
      {task.busy ? `${task.busy}…` : task.error || task.done}
    </p>
  );
}
