import { useGetDashboardSummary, useGetRecentActivity, useGetTodayAppointments } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Calendar, Brain, FileText, AlertTriangle, CheckCircle2, UserPlus, TrendingUp, Activity } from "lucide-react";
import { format } from "date-fns";

function StatCard({ label, value, icon: Icon, color, loading }: { label: string; value?: number; icon: React.ElementType; color: string; loading: boolean }) {
  return (
    <Card className="border border-card-border">
      <CardContent className="pt-5 pb-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">{label}</p>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-3xl font-bold text-foreground">{value ?? 0}</p>
            )}
          </div>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function severityColor(severity: string) {
  switch (severity) {
    case "critical": return "destructive";
    case "high": return "destructive";
    case "medium": return "secondary";
    default: return "secondary";
  }
}

function appointmentStatusColor(status: string) {
  switch (status) {
    case "scheduled": return "bg-primary/10 text-primary border-primary/20";
    case "completed": return "bg-green-50 text-green-700 border-green-200";
    case "cancelled": return "bg-red-50 text-red-600 border-red-200";
    default: return "bg-muted text-muted-foreground border-border";
  }
}

function activityIcon(type: string) {
  switch (type) {
    case "patient_registered": return <UserPlus className="w-3.5 h-3.5 text-primary" />;
    case "appointment_scheduled": return <Calendar className="w-3.5 h-3.5 text-green-600" />;
    case "analysis_completed": return <Brain className="w-3.5 h-3.5 text-amber-500" />;
    case "report_generated": return <FileText className="w-3.5 h-3.5 text-purple-500" />;
    default: return <Activity className="w-3.5 h-3.5 text-muted-foreground" />;
  }
}

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: todayAppts, isLoading: apptsLoading } = useGetTodayAppointments();

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-foreground">Clinical Dashboard</h1>
        <p className="text-sm text-muted-foreground">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Patients" value={summary?.totalPatients} icon={Users} color="bg-primary/10 text-primary" loading={summaryLoading} />
        <StatCard label="Today's Appointments" value={summary?.appointmentsToday} icon={Calendar} color="bg-green-100 text-green-700" loading={summaryLoading} />
        <StatCard label="Critical Cases" value={summary?.criticalCases} icon={AlertTriangle} color="bg-red-100 text-red-600" loading={summaryLoading} />
        <StatCard label="AI Analyses (High Risk)" value={summary?.pendingAnalyses} icon={Brain} color="bg-amber-100 text-amber-600" loading={summaryLoading} />
        <StatCard label="Doctors On Staff" value={summary?.totalDoctors} icon={Users} color="bg-teal-100 text-teal-700" loading={summaryLoading} />
        <StatCard label="New Patients (7d)" value={summary?.recentPatients} icon={UserPlus} color="bg-indigo-100 text-indigo-700" loading={summaryLoading} />
        <StatCard label="Completed Appointments" value={summary?.completedAppointments} icon={CheckCircle2} color="bg-emerald-100 text-emerald-700" loading={summaryLoading} />
        <StatCard label="Reports This Month" value={summary?.reportsThisMonth} icon={FileText} color="bg-purple-100 text-purple-700" loading={summaryLoading} />
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Today's appointments */}
        <Card className="lg:col-span-3 border border-card-border">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              Today's Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 px-4 pb-4">
            {apptsLoading ? (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
              </div>
            ) : !todayAppts?.length ? (
              <div className="text-center py-8 text-muted-foreground text-sm">No appointments scheduled for today</div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {todayAppts.map((appt) => (
                  <div key={appt.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border hover:bg-muted/70 transition-colors">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-foreground">{appt.patientName}</span>
                      <span className="text-xs text-muted-foreground">{appt.doctorName} &middot; {appt.type}</span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-xs font-mono text-muted-foreground">
                        {appt.scheduledAt ? format(new Date(appt.scheduledAt), "h:mm a") : "—"}
                      </span>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${appointmentStatusColor(appt.status)}`}>
                        {appt.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="lg:col-span-2 border border-card-border">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 px-4 pb-4">
            {activityLoading ? (
              <div className="flex flex-col gap-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : !activity?.length ? (
              <div className="text-center py-8 text-muted-foreground text-sm">No recent activity</div>
            ) : (
              <div className="flex flex-col gap-2">
                {activity.slice(0, 12).map((item) => (
                  <div key={item.id} className="flex items-start gap-2.5 py-1.5">
                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                      {activityIcon(item.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{item.entityName}</p>
                      <p className="text-[11px] text-muted-foreground">{item.description}</p>
                    </div>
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
