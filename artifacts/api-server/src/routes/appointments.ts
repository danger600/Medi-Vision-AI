import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, appointmentsTable, patientsTable, doctorsTable } from "@workspace/db";
import {
  CreateAppointmentBody,
  UpdateAppointmentBody,
  GetAppointmentParams,
  UpdateAppointmentParams,
  DeleteAppointmentParams,
  ListAppointmentsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichAppointments(appointments: typeof appointmentsTable.$inferSelect[]) {
  if (appointments.length === 0) return [];

  const [allPatients, allDoctors] = await Promise.all([
    db.select().from(patientsTable),
    db.select().from(doctorsTable),
  ]);

  const patientMap = new Map(allPatients.map((p) => [p.id, `${p.firstName} ${p.lastName}`]));
  const doctorMap = new Map(allDoctors.map((d) => [d.id, `Dr. ${d.firstName} ${d.lastName}`]));

  return appointments.map((a) => ({
    ...a,
    patientName: patientMap.get(a.patientId) ?? null,
    doctorName: doctorMap.get(a.doctorId) ?? null,
    createdAt: a.createdAt.toISOString(),
  }));
}

router.get("/appointments/today", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const appointments = await db.select().from(appointmentsTable).orderBy(appointmentsTable.scheduledAt);
  const todayAppts = appointments.filter((a) => a.scheduledAt.startsWith(today));
  res.json(await enrichAppointments(todayAppts));
});

router.get("/appointments", async (req, res): Promise<void> => {
  const query = ListAppointmentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let appointments = await db.select().from(appointmentsTable).orderBy(appointmentsTable.scheduledAt);

  if (query.data.doctorId) {
    appointments = appointments.filter((a) => a.doctorId === query.data.doctorId);
  }
  if (query.data.patientId) {
    appointments = appointments.filter((a) => a.patientId === query.data.patientId);
  }
  if (query.data.status) {
    appointments = appointments.filter((a) => a.status === query.data.status);
  }
  if (query.data.date) {
    appointments = appointments.filter((a) => a.scheduledAt.startsWith(query.data.date as string));
  }

  res.json(await enrichAppointments(appointments));
});

router.post("/appointments", async (req, res): Promise<void> => {
  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [appointment] = await db.insert(appointmentsTable).values({
    patientId: parsed.data.patientId,
    doctorId: parsed.data.doctorId,
    scheduledAt: parsed.data.scheduledAt,
    type: parsed.data.type,
    notes: parsed.data.notes,
    status: "scheduled",
  }).returning();

  const enriched = await enrichAppointments([appointment]);
  res.status(201).json(enriched[0]);
});

router.get("/appointments/:id", async (req, res): Promise<void> => {
  const params = GetAppointmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [appointment] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, params.data.id));
  if (!appointment) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const enriched = await enrichAppointments([appointment]);
  res.json(enriched[0]);
});

router.patch("/appointments/:id", async (req, res): Promise<void> => {
  const params = UpdateAppointmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.scheduledAt !== undefined) updateData.scheduledAt = parsed.data.scheduledAt;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.type !== undefined) updateData.type = parsed.data.type;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;

  const [appointment] = await db.update(appointmentsTable).set(updateData).where(eq(appointmentsTable.id, params.data.id)).returning();
  if (!appointment) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const enriched = await enrichAppointments([appointment]);
  res.json(enriched[0]);
});

router.delete("/appointments/:id", async (req, res): Promise<void> => {
  const params = DeleteAppointmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [appointment] = await db.delete(appointmentsTable).where(eq(appointmentsTable.id, params.data.id)).returning();
  if (!appointment) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
