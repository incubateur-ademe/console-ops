import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** Below `md`, each row becomes a stacked card and each cell shows its own column label. */
export function ResponsiveTable({ columns, children }: { columns: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table className="max-md:block">
        <TableHeader className="max-md:hidden">
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column}>{column}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className="max-md:block">{children}</TableBody>
      </Table>
    </div>
  );
}

export function ResponsiveRow({ className, ...props }: React.ComponentProps<"tr">) {
  return <TableRow className={cn("max-md:block max-md:p-2", className)} {...props} />;
}

type CellProps = { label?: string; className?: string; children: React.ReactNode };

export function ResponsiveCell({ label, className, children }: CellProps) {
  return (
    <TableCell
      className={cn(
        "max-md:grid max-md:min-w-0 max-md:gap-2 max-md:py-1 max-md:whitespace-normal",
        label && "max-md:grid-cols-[8rem_1fr]",
        className,
      )}
    >
      {label && <span className="text-muted-foreground md:hidden">{label}</span>}
      <div className="min-w-0">{children}</div>
    </TableCell>
  );
}
