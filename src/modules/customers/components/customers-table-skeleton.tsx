import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

export function CustomersTableColumns() {
  return <colgroup><col className="w-[18%]" /><col className="w-[28%]" /><col className="w-[24%]" /><col className="w-[24%]" /><col className="w-[6%]" /></colgroup>;
}

export function CustomersTableSkeleton({ rows = 15 }: { rows?: number }) {
  return <>{Array.from({ length: rows }, (_, index) => <TableRow key={index} aria-hidden="true" className="h-[60px] hover:bg-transparent [&_[data-slot=skeleton]]:motion-reduce:animate-none">
    <TableCell className="py-3 pl-5"><Skeleton className="h-5 w-20 max-w-full" /></TableCell>
    <TableCell className="py-3"><Skeleton className={`h-5 max-w-full ${index % 2 ? "w-36" : "w-44"}`} /></TableCell>
    <TableCell><Skeleton className="h-5 w-28 max-w-full" /></TableCell>
    <TableCell><Skeleton className="h-5 w-20 max-w-full rounded-full" /></TableCell>
    <TableCell className="pr-4"><Skeleton className="ml-auto size-7 rounded-md" /></TableCell>
  </TableRow>)}</>;
}
