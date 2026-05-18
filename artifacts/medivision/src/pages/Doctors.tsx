import { useListDoctors } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Stethoscope } from "lucide-react";

const SPECIALTY_COLORS: Record<string, string> = {
  "Cardiology": "bg-red-50 text-red-700 border-red-200",
  "Neurology": "bg-purple-50 text-purple-700 border-purple-200",
  "Internal Medicine": "bg-blue-50 text-blue-700 border-blue-200",
  "Emergency Medicine": "bg-orange-50 text-orange-700 border-orange-200",
  "Pulmonology": "bg-teal-50 text-teal-700 border-teal-200",
};

const SPECIALTY_INITIALS: Record<string, string> = {
  "Cardiology": "CA",
  "Neurology": "NE",
  "Internal Medicine": "IM",
  "Emergency Medicine": "EM",
  "Pulmonology": "PU",
};

export default function Doctors() {
  const { data: doctors, isLoading } = useListDoctors();

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-5">
        <h1 className="text-xl font-bold text-foreground">Medical Staff</h1>
        <p className="text-sm text-muted-foreground">{doctors?.length ?? 0} physicians on staff</p>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      ) : !doctors?.length ? (
        <div className="text-center py-16 text-muted-foreground flex flex-col items-center gap-2">
          <Stethoscope className="w-10 h-10 text-muted-foreground/40" />
          <p className="text-sm">No doctors registered</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((doctor) => (
            <Card key={doctor.id} className="border border-card-border hover:border-primary/30 transition-colors">
              <CardContent className="pt-5 pb-5">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-primary">{SPECIALTY_INITIALS[doctor.specialty] ?? doctor.firstName[0] + doctor.lastName[0]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">Dr. {doctor.firstName} {doctor.lastName}</p>
                    <span className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${SPECIALTY_COLORS[doctor.specialty] ?? "bg-muted text-muted-foreground border-border"}`}>
                      {doctor.specialty}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                  <span>{doctor.email}</span>
                  <span>{doctor.phone}</span>
                </div>
                <div className="mt-3 flex items-center gap-1.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${doctor.available ? "bg-green-500" : "bg-muted-foreground"}`} />
                  <span className="text-xs text-muted-foreground">{doctor.available ? "Available" : "Unavailable"}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
