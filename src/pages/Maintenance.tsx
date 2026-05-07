import { Wrench } from "lucide-react";
import { useMaintenance } from "@/contexts/MaintenanceContext";

const Maintenance = () => {
  const { settings } = useMaintenance();
  const message = settings?.message || "Estamos em manutenção. Voltaremos em breve!";
  const endAt = settings?.end_at ? new Date(settings.end_at) : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="max-w-lg space-y-6 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <Wrench className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-3xl font-bold text-foreground">Site em Manutenção</h1>
        <p className="text-muted-foreground">{message}</p>
        {endAt && (
          <p className="text-sm text-muted-foreground">
            Previsão de retorno:{" "}
            <span className="font-medium text-foreground">
              {endAt.toLocaleString("pt-BR")}
            </span>
          </p>
        )}
      </div>
    </main>
  );
};

export default Maintenance;
