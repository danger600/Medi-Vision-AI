import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, reportsTable, patientsTable, doctorsTable } from "@workspace/db";
import {
  CreateReportBody,
  GetReportParams,
  DeleteReportParams,
  ListReportsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichReports(reports: typeof reportsTable.$inferSelect[]) {
  if (reports.length === 0) return [];

  const [allPatients, allDoctors] = await Promise.all([
    db.select().from(patientsTable),
    db.select().from(doctorsTable),
  ]);

  const patientMap = new Map(allPatients.map((p) => [p.id, `${p.firstName} ${p.lastName}`]));
  const doctorMap = new Map(allDoctors.map((d) => [d.id, `Dr. ${d.firstName} ${d.lastName}`]));

  return reports.map((r) => ({
    ...r,
    patientName: patientMap.get(r.patientId) ?? null,
    doctorName: r.doctorId ? (doctorMap.get(r.doctorId) ?? null) : null,
    createdAt: r.createdAt.toISOString(),
  }));
}

router.get("/reports", async (req, res): Promise<void> => {
  const query = ListReportsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let reports = await db.select().from(reportsTable).orderBy(reportsTable.createdAt);

  if (query.data.patientId) {
    reports = reports.filter((r) => r.patientId === query.data.patientId);
  }
  if (query.data.type) {
    reports = reports.filter((r) => r.type === query.data.type);
  }

  res.json(await enrichReports(reports));
});

router.post("/reports", async (req, res): Promise<void> => {
  const parsed = CreateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db.insert(reportsTable).values({
    patientId: parsed.data.patientId,
    doctorId: parsed.data.doctorId,
    type: parsed.data.type,
    title: parsed.data.title,
    content: parsed.data.content,
  }).returning();

  const enriched = await enrichReports([report]);
  res.status(201).json(enriched[0]);
});

router.get("/reports/:id", async (req, res): Promise<void> => {
  const params = GetReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [report] = await db.select().from(reportsTable).where(eq(reportsTable.id, params.data.id));
  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  const enriched = await enrichReports([report]);
  res.json(enriched[0]);
});

router.delete("/reports/:id", async (req, res): Promise<void> => {
  const params = DeleteReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [report] = await db.delete(reportsTable).where(eq(reportsTable.id, params.data.id)).returning();
  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
