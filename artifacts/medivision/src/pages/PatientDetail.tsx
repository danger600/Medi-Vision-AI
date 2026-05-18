import { useParams, Link } from "wouter";
import { useGetPatientTimeline } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Calendar, Brain, FileText, AlertTriangle, Phone, Mail, Droplets, AlertCircle } from "lucide-react";
import { format } from "date-fns";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-50 text-red-600 border-red-200",
  high: "bg-orange-50 text-orange-600 border-orange-200",
  medium: "bg-amber-50 text-amber-600 border-amber-200",
  low: "bg-green-50 text-green-700 border-green-200",
};

const STATUS_COLORS: Record<string, string> = {
  scheduled: "bg-primary/10 text-primary border-primary/20",
  completed: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-600 border-red-200",
};

export default function PatientDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id, 10);
  const { data: timeline, isLoading } = useGetPatientTimeline(id);

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Skeleton className="h-6 w-32 mb-6" />
        <Skeleton className="h-36 w-full mb-5" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!timeline) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Patient not found.
      </div>
    );
  }

  const { patient, appointments, analyses, reports } = timeline;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/patients">
        <a className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to patients
        </a>
      </Link>

      {/* Patient profile card */}
      <Card className="border border-card-border mb-5">
        <CardContent className="pt-5 pb-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <span className="text-lg font-bold text-primary">{patient.firstName[0]}{patient.lastName[0]}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-lg font-bold text-foreground">{patient.firstName} {patient.lastName}</h1>
                <span className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[patient.status] ?? "bg-muted text-muted-foreground"}`}>{patient.status}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-1.5 mt-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5" />
                  DOB: {patient.dateOfBirth} &middot; {patient.gender}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Phone className="w-3.5 h-3.5" />
                  {patient.phone}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Mail className="w-3.5 h-3.5" />
                  {patient.email}
                </div>
                {patient.bloodType && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Droplets className="w-3.5 h-3.5" />
                    Blood type: <span className="font-medium text-foreground">{patient.bloodType}</span>
                  </div>
                )}
                {patient.allergies && (
                  <div className="flex items-center gap-1.5 text-xs text-amber-600 col-span-2">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Allergies: {patient.allergies}
                  </div>
                )}
              </div>
              {patient.conditions && (
                <div className="mt-2 text-xs text-muted-foreground">
                  Conditions: <span className="text-foreground font-medium">{patient.conditions}</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Appointments */}
        <Card className="border border-card-border">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              Appointments ({appointments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 px-4 pb-4">
            {!appointments.length ? (
              <p className="text-sm text-muted-foreground text-center py-4">No appointments recorded</p>
            ) : (
              <div className="flex flex-col gap-2">
                {appointments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium text-foreground">{a.type}</p>
                      <p className="text-xs text-muted-foreground">{a.doctorName} &middot; {format(new Date(a.scheduledAt), "MMM d, yyyy h:mm a")}</p>
                    </div>
                    <span className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${STATUS_COLORS[a.status] ?? "bg-muted text-muted-foreground"}`}>{a.status}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Analyses */}
        <Card className="border border-card-border">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Brain className="w-4 h-4 text-amber-500" />
              AI Analyses ({analyses.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 px-4 pb-4">
            {!analyses.length ? (
              <p className="text-sm text-muted-foreground text-center py-4">No analyses recorded</p>
            ) : (
              <div className="flex flex-col gap-2">
                {analyses.map((a) => (
                  <div key={a.id} className="py-2 border-b border-border last:border-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${SEVERITY_COLORS[a.severity] ?? ""}`}>{a.severity}</span>
                      <span className="text-[11px] text-muted-foreground">{Math.round(a.confidence * 100)}% confidence</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{a.aiDiagnosis}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{format(new Date(a.createdAt), "MMM d, yyyy")}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Reports */}
        <Card className="border border-card-border lg:col-span-2">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-500" />
              Medical Reports ({reports.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 px-4 pb-4">
            {!reports.length ? (
              <p className="text-sm text-muted-foreground text-center py-4">No reports recorded</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-3">
                {reports.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg border border-border bg-muted/30">
                    <div className="flex items-start justify-between mb-1">
                      <p className="text-sm font-medium text-foreground">{r.title}</p>
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0 ml-2">{r.type}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-3">{r.content}</p>
                    <p className="text-[11px] text-muted-foreground mt-1.5">{r.doctorName} &middot; {format(new Date(r.createdAt), "MMM d, yyyy")}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
