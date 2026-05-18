import { Router, type IRouter } from "express";
import { db, patientsTable, doctorsTable, appointmentsTable, symptomAnalysesTable, reportsTable } from "@workspace/db";
import { count, eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const monthStart = new Date();
  monthStart.setDate(1);
  const monthStartStr = monthStart.toISOString().split("T")[0];

  const [
    patients,
    doctors,
    appointments,
    analyses,
    reports,
  ] = await Promise.all([
    db.select().from(patientsTable),
    db.select().from(doctorsTable),
    db.select().from(appointmentsTable),
    db.select().from(symptomAnalysesTable),
    db.select().from(reportsTable),
  ]);

  const totalPatients = patients.length;
  const totalDoctors = doctors.length;
  const appointmentsToday = appointments.filter((a) => a.scheduledAt.startsWith(today)).length;
  const pendingAnalyses = analyses.filter((a) => a.severity === "critical" || a.severity === "high").length;

  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const recentPatients = patients.filter((p) => p.createdAt >= oneWeekAgo).length;

  const completedAppointments = appointments.filter((a) => a.status === "completed").length;
  const criticalCases = patients.filter((p) => p.status === "critical").length;
  const reportsThisMonth = reports.filter((r) => r.createdAt.toISOString().split("T")[0] >= monthStartStr).length;

  res.json({
    totalPatients,
    totalDoctors,
    appointmentsToday,
    pendingAnalyses,
    recentPatients,
    completedAppointments,
    criticalCases,
    reportsThisMonth,
  });
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const [patients, appointments, analyses, reports, allPatients, allDoctors] = await Promise.all([
    db.select().from(patientsTable).orderBy(patientsTable.createdAt),
    db.select().from(appointmentsTable).orderBy(appointmentsTable.createdAt),
    db.select().from(symptomAnalysesTable).orderBy(symptomAnalysesTable.createdAt),
    db.select().from(reportsTable).orderBy(reportsTable.createdAt),
    db.select().from(patientsTable),
    db.select().from(doctorsTable),
  ]);

  const patientMap = new Map(allPatients.map((p) => [p.id, `${p.firstName} ${p.lastName}`]));
  const doctorMap = new Map(allDoctors.map((d) => [d.id, `Dr. ${d.firstName} ${d.lastName}`]));

  const activities: { id: number; type: string; description: string; entityId: number; entityName: string; createdAt: string }[] = [];

  let id = 1;
  for (const p of patients.slice(-5)) {
    activities.push({
      id: id++,
      type: "patient_registered",
      description: `New patient registered`,
      entityId: p.id,
      entityName: `${p.firstName} ${p.lastName}`,
      createdAt: p.createdAt.toISOString(),
    });
  }

  for (const a of appointments.slice(-5)) {
    activities.push({
      id: id++,
      type: "appointment_scheduled",
      description: `Appointment ${a.status}`,
      entityId: a.id,
      entityName: patientMap.get(a.patientId) ?? "Unknown Patient",
      createdAt: a.createdAt.toISOString(),
    });
  }

  for (const a of analyses.slice(-5)) {
    activities.push({
      id: id++,
      type: "analysis_completed",
      description: `AI analysis — ${a.severity} severity`,
      entityId: a.id,
      entityName: patientMap.get(a.patientId) ?? "Unknown Patient",
      createdAt: a.createdAt.toISOString(),
    });
  }

  for (const r of reports.slice(-3)) {
    activities.push({
      id: id++,
      type: "report_generated",
      description: `${r.type.charAt(0).toUpperCase() + r.type.slice(1)} report generated`,
      entityId: r.id,
      entityName: patientMap.get(r.patientId) ?? "Unknown Patient",
      createdAt: r.createdAt.toISOString(),
    });
  }

  activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json(activities.slice(0, 20));
});

export default router;
