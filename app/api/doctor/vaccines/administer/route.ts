import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/doctor/vaccines/administer
 * Allows a verified doctor (via QR walk-in scan or connected EHR view)
 * to mark a patient or dependent child's vaccine dose as COMPLETED.
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const doctor = await prisma.doctorProfile.findUnique({
    where: { userId: session.user.id },
    include: {
      user: { select: { name: true } },
    },
  });

  if (!doctor) {
    return NextResponse.json({ error: "Doctor profile not found" }, { status: 403 });
  }

  if (!doctor.isVerified) {
    return NextResponse.json(
      { error: "Only verified practitioners can record vaccine administration." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { vaccineRecordId, administeredDate } = body;

    if (!vaccineRecordId) {
      return NextResponse.json({ error: "vaccineRecordId is required" }, { status: 400 });
    }

    const existing = await prisma.vaccineRecord.findUnique({
      where: { id: vaccineRecordId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Vaccine record not found" }, { status: 404 });
    }

    const dateObj = administeredDate ? new Date(administeredDate) : new Date();
    if (isNaN(dateObj.getTime())) {
      return NextResponse.json({ error: "Invalid administration date" }, { status: 400 });
    }

    const updated = await prisma.vaccineRecord.update({
      where: { id: vaccineRecordId },
      data: {
        status: "COMPLETED",
        administeredDate: dateObj,
        administeredBy: doctor.user.name || "Doctor",
      },
    });

    revalidatePath("/patient/dashboard/vaccine-tracker");
    return NextResponse.json({ success: true, vaccine: updated });
  } catch (err) {
    console.error("Failed to administer vaccine:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
