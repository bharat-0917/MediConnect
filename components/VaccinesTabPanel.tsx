"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Clock, CheckCircle2, AlertTriangle, Baby, ExternalLink } from "lucide-react";

export interface VaccineItem {
  id: string;
  vaccineName: string;
  doseNumber: number;
  scheduledDate: string | Date;
  administeredDate: string | Date | null;
  administeredBy: string | null;
  status?: string;
}

export interface DependentVaccineGroup {
  id: string;
  dateOfBirth: string | Date;
  gender: string;
  user: {
    name: string | null;
  };
  vaccines: VaccineItem[];
}

interface VaccinesTabPanelProps {
  patientId: string;
  patientName: string;
  ownVaccines: VaccineItem[];
  dependents?: DependentVaccineGroup[];
}

function getVaccineStatus(vaccine: VaccineItem): "COMPLETED" | "DUE" | "MISSED" | "UPCOMING" {
  if (vaccine.administeredDate) return "COMPLETED";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const scheduled = new Date(vaccine.scheduledDate);
  scheduled.setHours(0, 0, 0, 0);

  const daysDiff = Math.floor((today.getTime() - scheduled.getTime()) / (1000 * 60 * 60 * 24));

  if (daysDiff > 30) return "MISSED";
  if (daysDiff >= 0) return "DUE";
  return "UPCOMING";
}

/**
 * Interactive UIP vaccine schedule and administration panel shared by
 * QRScannerModal and ConsolidatedRecordView.
 */
export default function VaccinesTabPanel({
  patientId,
  patientName,
  ownVaccines,
  dependents = [],
}: VaccinesTabPanelProps) {
  const [localOwnVaccines, setLocalOwnVaccines] = useState<VaccineItem[]>(ownVaccines);
  const [localDependents, setLocalDependents] = useState<DependentVaccineGroup[]>(dependents);

  // Build selectable profiles: patient's own vaccines (if any) + each dependent child
  const profiles: Array<{ id: string; label: string; sublabel: string; vaccines: VaccineItem[] }> = [];
  if (localOwnVaccines.length > 0 || localDependents.length === 0) {
    profiles.push({
      id: patientId,
      label: patientName,
      sublabel: "Primary Profile",
      vaccines: localOwnVaccines,
    });
  }
  localDependents.forEach((dep) => {
    profiles.push({
      id: dep.id,
      label: dep.user.name || "Dependent Child",
      sublabel: `DOB: ${new Date(dep.dateOfBirth).toLocaleDateString()} • ${dep.gender}`,
      vaccines: dep.vaccines,
    });
  });

  const defaultProfileId =
    localOwnVaccines.length === 0 && localDependents.length > 0 ? localDependents[0].id : profiles[0].id;

  const [selectedProfileId, setSelectedProfileId] = useState<string>(defaultProfileId);
  const [adminDates, setAdminDates] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeProfile = profiles.find((p) => p.id === selectedProfileId) || profiles[0];

  const handleAdminister = async (vaccineId: string) => {
    const dateStr = adminDates[vaccineId] || new Date().toISOString().split("T")[0];
    setLoadingId(vaccineId);
    setError(null);

    try {
      const res = await fetch("/api/doctor/vaccines/administer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vaccineRecordId: vaccineId, administeredDate: dateStr }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to record vaccine administration.");
        return;
      }

      const updatedVaccine: VaccineItem = data.vaccine;
      setLocalOwnVaccines((prev) =>
        prev.map((v) => (v.id === vaccineId ? { ...v, ...updatedVaccine } : v))
      );
      setLocalDependents((prev) =>
        prev.map((dep) => ({
          ...dep,
          vaccines: dep.vaccines.map((v) => (v.id === vaccineId ? { ...v, ...updatedVaccine } : v)),
        }))
      );
    } catch {
      setError("Network error while recording vaccine administration.");
    } finally {
      setLoadingId(null);
    }
  };

  const categorized = activeProfile.vaccines.map((v) => ({
    ...v,
    computedStatus: getVaccineStatus(v),
  }));
  const pendingList = categorized.filter((v) => v.computedStatus !== "COMPLETED");
  const completedList = categorized.filter((v) => v.computedStatus === "COMPLETED");

  return (
    <div className="space-y-5">
      {/* Header & Profile Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F0F9F3] border border-[#C1E5D0] p-4 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#042618] text-[#E0F2E7] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-[#042618]">Universal Immunization Schedule (UIP)</h3>
            <p className="text-[11px] text-stone-600">
              Administer due or missed doses directly — updates sync to the patient&apos;s Vaccine Tracker.
            </p>
          </div>
        </div>

        <Link
          href={`/doctor/dashboard/patients/${activeProfile.id}/vaccines`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-50 border border-stone-200 rounded-xl text-[11px] font-bold text-[#042618] w-fit shrink-0 transition-colors"
        >
          <span>Full Vaccine Page</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {profiles.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {profiles.map((prof) => {
            const isSelected = prof.id === activeProfile.id;
            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => setSelectedProfileId(prof.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left text-xs transition-all ${
                  isSelected
                    ? "bg-[#042618] text-white border-[#042618] font-bold shadow-warm-sm"
                    : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
                }`}
              >
                <Baby className={`w-3.5 h-3.5 ${isSelected ? "text-[#E0F2E7]" : "text-stone-500"}`} />
                <div>
                  <div>{prof.label}</div>
                  <div className={`text-[10px] font-normal ${isSelected ? "text-[#E0F2E7]/80" : "text-stone-400"}`}>
                    {prof.sublabel} ({prof.vaccines.length} doses)
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
          {error}
        </div>
      )}

      {activeProfile.vaccines.length === 0 ? (
        <div className="p-8 text-center bg-white border border-stone-200/80 rounded-2xl text-stone-500 text-xs">
          No UIP immunization records found for {activeProfile.label}. Parents can add child dependent profiles from their Vaccine Tracker to generate UIP schedules.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pending & Due Doses */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <h4 className="font-bold text-xs text-[#042618] uppercase tracking-wider">
                  Pending &amp; Due Doses ({pendingList.length})
                </h4>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-bold">
                <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2E7] text-[#042618] border border-[#C1E5D0]">
                  {completedList.length} Completed
                </span>
              </div>
            </div>

            {pendingList.length === 0 ? (
              <div className="p-6 text-center bg-white border border-stone-200/80 rounded-2xl text-stone-500 text-xs">
                All scheduled vaccines have been marked as completed.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {pendingList.map((v) => (
                  <div
                    key={v.id}
                    className="p-4 bg-white border border-stone-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-warm-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#042618] text-xs">{v.vaccineName}</span>
                        <span className="text-[10px] px-2 py-0.5 bg-stone-100 text-stone-700 rounded-full font-bold">
                          Dose {v.doseNumber}
                        </span>
                        {v.computedStatus === "MISSED" && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full font-bold">
                            <AlertTriangle className="w-2.5 h-2.5" /> Overdue
                          </span>
                        )}
                        {v.computedStatus === "DUE" && (
                          <span className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-full font-bold">
                            Due Now
                          </span>
                        )}
                        {v.computedStatus === "UPCOMING" && (
                          <span className="text-[10px] px-2 py-0.5 bg-stone-50 text-stone-600 border border-stone-200 rounded-full font-bold">
                            Upcoming
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-500 mt-1 font-mono">
                        Scheduled: {new Date(v.scheduledDate).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <input
                        type="date"
                        value={adminDates[v.id] || new Date().toISOString().split("T")[0]}
                        onChange={(e) =>
                          setAdminDates((prev) => ({ ...prev, [v.id]: e.target.value }))
                        }
                        className="bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1 text-[11px] text-stone-900 focus:outline-none focus:border-[#042618]"
                      />
                      <button
                        type="button"
                        onClick={() => handleAdminister(v.id)}
                        disabled={loadingId === v.id}
                        className="px-3 py-1.5 bg-[#042618] hover:bg-[#073824] disabled:opacity-50 text-white font-bold rounded-xl text-[11px] transition-all"
                      >
                        {loadingId === v.id ? "Saving..." : "Administer"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Completed Doses */}
          {completedList.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F3824]" />
                <h4 className="font-bold text-xs text-[#042618] uppercase tracking-wider">
                  Completed Immunizations ({completedList.length})
                </h4>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {completedList.map((v) => (
                  <div
                    key={v.id}
                    className="p-3.5 bg-[#E0F2E7]/40 border border-[#C1E5D0] rounded-2xl flex justify-between items-start gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-stone-600 line-through">{v.vaccineName}</div>
                      <span className="text-[10px] px-2 py-0.5 bg-white text-[#042618] border border-[#C1E5D0] rounded-full font-bold inline-block mt-1">
                        Dose {v.doseNumber}
                      </span>
                    </div>
                    <div className="text-right text-[11px] text-stone-600">
                      <div className="font-bold text-[#042618]">
                        {v.administeredDate ? new Date(v.administeredDate).toLocaleDateString() : ""}
                      </div>
                      <div>By: {v.administeredBy || "Verified Practitioner"}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
