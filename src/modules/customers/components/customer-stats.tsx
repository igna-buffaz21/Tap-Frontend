import { UserPlusIcon, UsersIcon } from "lucide-react";
import { ErrorNotice } from "@/components/catalog/catalog-controls";
import { MetricCard } from "@/components/metric-card";
import { customersService } from "../customers.service";
import { useCustomerRequest } from "../use-customer-request";

const countFormat = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

export function CustomerStats() {
  const { data, loading, error, reload } = useCustomerRequest(customersService.stats);
  const metrics = [
    { title: "Total de clientes", value: data?.totalCustomers, icon: UsersIcon, trend: 12.5, description: "Clientes registrados en tu negocio." },
    { title: "Nuevos clientes este mes", value: data?.newCustomersThisMonth, icon: UserPlusIcon, trend: -20, description: "Clientes incorporados durante el mes actual." },
  ];

  return <section aria-label="Estadísticas de clientes" aria-busy={loading} className="space-y-4">
    {error && <ErrorNotice message={`No pudimos cargar las estadísticas de clientes. ${error}`} onRetry={reload} />}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {metrics.map(({ title, value, icon, description, trend }) => <MetricCard key={title} title={title} value={error || value === undefined ? "—" : countFormat.format(value)} icon={icon} trend={trend} description={description} loading={loading} />)}
    </div>
  </section>;
}
