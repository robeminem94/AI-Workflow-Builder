import { cn } from "@/lib/cn";

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-3xl border border-line bg-white p-6 shadow-sm", className)}>
      {children}
    </div>
  );
}
