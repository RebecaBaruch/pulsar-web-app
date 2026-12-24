import Tapume from "@/components/Tapume";
import { RoutesUrls } from "@/utils/enum/routes-url";

export default function PublicNotFound() {
  return (
    <div className="flex w-full flex-1 items-center justify-center py-16">
      <div className="w-full max-w-[560px]">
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
      </div>
    </div>
  );
}
