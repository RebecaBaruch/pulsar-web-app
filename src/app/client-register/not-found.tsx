import Tapume, { TapumePage } from "@/components/Tapume";
import { RoutesUrls } from "@/utils/enum/routes-url";

export default function ClientRegisterNotFound() {
  return (
    <TapumePage>
      <Tapume
        variant="notFound"
        size="page"
        title="Não encontramos esta página"
        description="O endereço pode ter mudado ou nunca existiu. Volte para a página inicial para continuar."
        action={{
          label: "Ir para a página inicial",
          href: RoutesUrls.BASE_URL,
        }}
      />
    </TapumePage>
  );
}
