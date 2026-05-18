import { Router, type IRouter } from "express";
import { eq, like, or, sql } from "drizzle-orm";
import { db, patientsTable, appointmentsTable, symptomAnalysesTable, reportsTable, doctorsTable } from "@workspace/db";
import {
  CreatePatientBody,
  UpdatePatientBody,
  GetPatientParams,
  UpdatePatientParams,
  DeletePatientParams,
  GetPatientTimelineParams,
  ListPatientsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/patients", async (req, res): Promise<void> => {
  const query = ListPatientsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let patients = await db.select().from(patientsTable).orderBy(patientsTable.createdAt);

  if (query.data.search) {
    const s = query.data.search.toLowerCase();
    patients = patients.filter(
      (p) =>
        p.firstName.toLowerCase().includes(s) ||
        p.lastName.toLowerCase().includes(s) ||
        p.email.toLowerCase().includes(s) ||
        p.phone.includes(s)
    );
  }

  if (query.data.condition) {
    const c = query.data.condition.toLowerCase();
    patients = patients.filter((p) => p.conditions?.toLowerCase().includes(c));
  }

  res.json(patients.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
  })));
});

router.post("/patients", async (req, res): Promise<void> => {
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [patient] = await db.insert(patientsTable).values({
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    dateOfBirth: parsed.data.dateOfBirth,
    gender: parsed.data.gender,
    phone: parsed.data.phone,
    email: parsed.data.email,
    bloodType: parsed.data.bloodType,
    allergies: parsed.data.allergies,
    conditions: parsed.data.conditions,
    status: parsed.data.status ?? "active",
  }).returning();

  res.status(201).json({ ...patient, createdAt: patient.createdAt.toISOString() });
});

router.get("/patients/:id", async (req, res): Promise<void> => {
  const params = GetPatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, params.data.id));
  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json({ ...patient, createdAt: patient.createdAt.toISOString() });
});

router.patch("/patients/:id", async (req, res): Promise<void> => {
  const params = UpdatePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.firstName !== undefined) updateData.firstName = parsed.data.firstName;
  if (parsed.data.lastName !== undefined) updateData.lastName = parsed.data.lastName;
  if (parsed.data.dateOfBirth !== undefined) updateData.dateOfBirth = parsed.data.dateOfBirth;
  if (parsed.data.gender !== undefined) updateData.gender = parsed.data.gender;
  if (parsed.data.phone !== undefined) updateData.phone = parsed.data.phone;
  if (parsed.data.email !== undefined) updateData.email = parsed.data.email;
  if (parsed.data.bloodType !== undefined) updateData.bloodType = parsed.data.bloodType;
  if (parsed.data.allergies !== undefined) updateData.allergies = parsed.data.allergies;
  if (parsed.data.conditions !== undefined) updateData.conditions = parsed.data.conditions;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;

  const [patient] = await db.update(patientsTable).set(updateData).where(eq(patientsTable.id, params.data.id)).returning();
  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json({ ...patient, createdAt: patient.createdAt.toISOString() });
});

router.delete("/patients/:id", async (req, res): Promise<void> => {
  const params = DeletePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [patient] = await db.delete(patientsTable).where(eq(patientsTable.id, params.data.id)).returning();
  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/patients/:id/timeline", async (req, res): Promise<void> => {
  const params = GetPatientTimelineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, params.data.id));
  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  const [appointments, analyses, reports, allDoctors] = await Promise.all([
    db.select().from(appointmentsTable).where(eq(appointmentsTable.patientId, params.data.id)).orderBy(appointmentsTable.createdAt),
    db.select().from(symptomAnalysesTable).where(eq(symptomAnalysesTable.patientId, params.data.id)).orderBy(symptomAnalysesTable.createdAt),
    db.select().from(reportsTable).where(eq(reportsTable.patientId, params.data.id)).orderBy(reportsTable.createdAt),
    db.select().from(doctorsTable),
  ]);

  const doctorMap = new Map(allDoctors.map((d) => [d.id, `Dr. ${d.firstName} ${d.lastName}`]));

  res.json({
    patient: { ...patient, createdAt: patient.createdAt.toISOString() },
    appointments: appointments.map((a) => ({
      ...a,
      patientName: `${patient.firstName} ${patient.lastName}`,
      doctorName: doctorMap.get(a.doctorId) ?? null,
      createdAt: a.createdAt.toISOString(),
    })),
    analyses: analyses.map((a) => ({
      ...a,
      patientName: `${patient.firstName} ${patient.lastName}`,
      createdAt: a.createdAt.toISOString(),
    })),
    reports: reports.map((r) => ({
      ...r,
      patientName: `${patient.firstName} ${patient.lastName}`,
      doctorName: r.doctorId ? (doctorMap.get(r.doctorId) ?? null) : null,
      createdAt: r.createdAt.toISOString(),
    })),
  });
});

export default router;
