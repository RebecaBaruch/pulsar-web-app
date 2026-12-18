import { NextResponse } from "next/server";
import { fetchPublicSpecialistDetails } from "@/lib/api/server/fetchPublicSpecialistDetails";

type Params = { params: Promise<{ specialistId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { specialistId } = await params;

  try {
    const result = await fetchPublicSpecialistDetails(specialistId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json(result.data);
  } catch (error) {
    console.error("GET specialist", error);
    return NextResponse.json(
      { error: "Erro ao buscar especialista" },
      { status: 500 },
    );
  }
}
