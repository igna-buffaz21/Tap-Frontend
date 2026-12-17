import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

export function ProductsTableColumns() {
  return <colgroup><col className="w-[26%]" /><col className="w-[17%]" /><col className="w-[17%]" /><col className="w-[17%]" /><col className="w-[17%]" /><col className="w-[6%]" /></colgroup>;
}

export function ProductsTableSkeleton({ rows = 15 }: { rows?: number }) {
  return <>{Array.from({ length: rows }, (_, index) => <TableRow key={index} aria-hidden="true" className="h-[60px] hover:bg-transparent [&_[data-slot=skeleton]]:motion-reduce:animate-none">
    <TableCell className="py-3 pl-5"><Skeleton className={`h-5 max-w-full ${index % 2 ? "w-36" : "w-44"}`} /></TableCell>
    <TableCell><Skeleton className="h-5 w-24 max-w-full" /></TableCell>
    <TableCell><Skeleton className="h-5 w-20 max-w-full" /></TableCell>
    <TableCell><Skeleton className="h-5 w-24 max-w-full" /></TableCell>
    <TableCell><Skeleton className="h-5 w-20 max-w-full rounded-full" /></TableCell>
    <TableCell className="pr-4"><Skeleton className="ml-auto size-7 rounded-md" /></TableCell>
  </TableRow>)}</>;
}

export function ProductsPaginationSkeleton() {
  return <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t px-4 py-4 sm:px-5 [&_[data-slot=skeleton]]:motion-reduce:animate-none"><Skeleton className="h-5 w-36" /><div className="flex flex-wrap items-center gap-x-6 gap-y-3"><Skeleton className="h-5 w-28" /><div className="flex gap-2">{[0, 1, 2, 3].map((index) => <Skeleton key={index} className="size-7 rounded-md" />)}</div></div></div>;
}
