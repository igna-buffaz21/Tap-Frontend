import { useAuthUser } from "@/modules/auth/auth.context";

export function useSessionScope() {
  const user = useAuthUser();
  return {
    branchId: user.branch_id,
    isLoading: false,
    missingScopeMessage: "Tu cuenta no tiene una sucursal asignada. Solicitá su configuración para administrar el stock.",
  };
}
