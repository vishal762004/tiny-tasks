/** Placeholder shown while the task list is loading. */
function TaskSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading tasks" data-testid="loading-tasks">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex items-center gap-4 rounded-[1.1rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-5">
          <div className="skeleton size-6 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-2/5 rounded-full" />
            <div className="skeleton h-3 w-1/4 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default TaskSkeleton;
