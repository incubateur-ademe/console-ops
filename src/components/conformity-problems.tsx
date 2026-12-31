import type { ConformityProblem } from "@/lib/api/schemas";

export function ConformityProblems({ problems }: { problems: ConformityProblem[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {problems.map((problem) => (
        <li key={`${problem.field}/${problem.message}`} className="break-words">
          {problem.field && <code className="bg-muted mr-2 rounded px-1 py-0.5 break-all">{problem.field}</code>}
          {problem.message}
        </li>
      ))}
    </ul>
  );
}
