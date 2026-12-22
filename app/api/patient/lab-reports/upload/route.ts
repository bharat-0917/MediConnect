import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const PROMPT_ANALYSIS = `
You are a medical lab report analysis assistant.
Analyze the attached file (PDF or image).
Provide the explanation in two distinct blocks, separated by the exact delimiter '---SEPARATE---'.

Block 1: Plain language summary (markdown format). Explain the report in simple, easy-to-understand terms. Mention what was tested and what the overall findings mean. Add a clear disclaimer that this is for educational context only and is not a diagnosis.
Block 2: A JSON array containing ONLY the abnormal/flagged values. Do not wrap it in markdown code blocks. The JSON array must look exactly like this:
[
  {
    "metric": "Metric Name",
    "value": "Reported Value",
    "range": "Normal Reference Range",
    "status": "High"
  }
]
If there are no anomalies, return an empty array [].

CRITICAL:
- Do NOT prescribe any treatments or medications.
- Do NOT offer a definitive medical diagnosis.
- Keep the language empathetic and professional.
`;

const VISION_CANDIDATE_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemma-4-26b-a4b-it",
  "gemini-flash-latest",
];

async function callGeminiVision(fileBuffer: Buffer, mimeType: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("Missing GEMINI_API_KEY in environment variables");
    return null;
  }

  const base64Data = fileBuffer.toString("base64");

  for (const model of VISION_CANDIDATE_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
                {
                  text: PROMPT_ANALYSIS,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
          },
        }),
      });
      clearTimeout(timer);

      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text && typeof text === "string" && text.trim().length > 0) {
          return text.trim();
        }
      } else {
        const errorText = await response.text();
        console.warn(`[Gemini Vision] Model ${model} returned status ${response.status}:`, errorText.slice(0, 120));
      }
    } catch (err) {
      clearTimeout(timer);
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Gemini Vision] Model ${model} request failed:`, msg);
    }
  }

  return null;
}

function buildLocalLabFallbackSummary(title: string, mimeType: string, sizeBytes: number): string {
  const sizeKb = Math.max(1, Math.round(sizeBytes / 1024));
  const formatLabel = mimeType === "application/pdf" ? "PDF document" : "diagnostic image";
  return (
    `### Diagnostic Report Stored: ${title}\n\n` +
    `Your ${formatLabel} (${sizeKb} KB) has been securely uploaded and saved to your MediConnect Electronic Health Record so your connected doctor can review the original file directly.\n\n` +
    `* **Automated Extraction Notice**: Cloud AI vision analysis is currently unavailable or rate-limited, so individual lab values and automated anomaly tags could not be extracted right now.\n` +
    `* **Suggested Next Steps**: Review the uploaded report preview alongside your reference ranges, note any marked High/Low values on the sheet, and share this report during your upcoming consultation.\n\n` +
    `*Disclaimer: Automated lab summaries provide educational context only and do not constitute a medical diagnosis.*`
  );
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const title = formData.get("title") as string || "Lab Report";

    if (!file) {
      return NextResponse.json({ error: "Missing file upload" }, { status: 400 });
    }

    const fileType = file.type;
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];

    if (!allowedTypes.includes(fileType)) {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload a PDF, JPG, or PNG." },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // 1. Ensure public/uploads exists
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    // 2. Write file to local disk
    const uniqueFilename = `${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
    const filePath = path.join(uploadDir, uniqueFilename);
    await fs.writeFile(filePath, fileBuffer);

    const fileUrl = `/uploads/${uniqueFilename}`;

    // 3. Invoke Gemini Vision (with multi-model retry and local fallback)
    let aiSummary: string | null = null;
    let aiFlaggedAnomalies: string | null = "[]";
    const analysisStatus: "COMPLETED" | "FAILED" = "COMPLETED";

    const aiResponse = await callGeminiVision(fileBuffer, fileType);
    if (aiResponse) {
      // 4. Parse Gemini response (split at separation token)
      const parts = aiResponse.split("---SEPARATE---");
      aiSummary = parts[0]?.trim() || buildLocalLabFallbackSummary(title, fileType, fileBuffer.length);
      let anomaliesStr = parts[1]?.trim() || "[]";

      // Clean up markdown block wraps if Gemini ignored the instruction
      if (anomaliesStr.startsWith("```json")) {
        anomaliesStr = anomaliesStr.replace(/^```json/, "").replace(/```$/, "").trim();
      } else if (anomaliesStr.startsWith("```")) {
        anomaliesStr = anomaliesStr.replace(/^```/, "").replace(/```$/, "").trim();
      }

      // Validate JSON structure
      try {
        JSON.parse(anomaliesStr);
        aiFlaggedAnomalies = anomaliesStr;
      } catch {
        aiFlaggedAnomalies = "[]";
      }
    } else {
      aiSummary = buildLocalLabFallbackSummary(title, fileType, fileBuffer.length);
      aiFlaggedAnomalies = "[]";
    }

    // 5. Save report to DB under patient profile
    const patient = await prisma.patientProfile.findUnique({
      where: { userId: session.user.id },
    });

    if (!patient) {
      return NextResponse.json({ error: "Patient profile not found" }, { status: 404 });
    }

    const report = await prisma.labReport.create({
      data: {
        patientId: patient.id,
        uploadedByUserId: session.user.id,
        title,
        fileUrl,
        fileType,
        aiSummary,
        aiFlaggedAnomalies,
        analysisStatus,
      },
    });

    return NextResponse.json({ success: true, report });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    console.error("Lab report upload failed:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
