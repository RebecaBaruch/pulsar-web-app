import Tapume from "@/components/Tapume";
import { RoutesUrls } from "@/utils/enum/routes-url";

export default function SpecialistUserNotFound() {
  return (
    <div className="flex w-full items-center justify-center py-16">
      <Tapume
        variant="notFound"
        size="page"
        title="Não encontramos esta página"
        description="O endereço pode ter mudado ou nunca existiu. Volte para a home para continuar."
        action={{
          label: "Voltar para a home",
          href: RoutesUrls.SPECIALIST_HOME,
        }}
      />
    </div>
  );
}
