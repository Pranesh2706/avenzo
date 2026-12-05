import { CircleAlert } from 'lucide-react';

export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/[0.05] px-3 py-2.5 text-[13px] text-danger animate-[shake_0.35s_ease-in-out]"
    >
      <CircleAlert className="mt-px size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
