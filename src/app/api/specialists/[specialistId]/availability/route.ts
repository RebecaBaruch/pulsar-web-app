import { NextRequest, NextResponse } from "next/server";
import { fetchSpecialistAvailableDatesInMonth } from "@/lib/api/server/specialistAvailability";

type Params = { params: Promise<{ specialistId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const { specialistId } = await params;
  const yearRaw = req.nextUrl.searchParams.get("year");
  const monthRaw = req.nextUrl.searchParams.get("month");

  if (!yearRaw || !monthRaw) {
    return NextResponse.json({ dates: [] });
  }

  const year = Number(yearRaw);
  const month = Number(monthRaw);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    return NextResponse.json(
      { error: "Parâmetros year/month inválidos" },
      { status: 400 },
    );
  }

  try {
    const dates = await fetchSpecialistAvailableDatesInMonth(
      specialistId,
      year,
      month,
    );
    return NextResponse.json({ dates });
  } catch (error) {
    console.error("GET availability month", error);
    return NextResponse.json(
      { error: "Erro ao buscar disponibilidade" },
      { status: 500 },
    );
  }
}
