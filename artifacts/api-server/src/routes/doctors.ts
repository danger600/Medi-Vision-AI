import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, doctorsTable } from "@workspace/db";
import {
  CreateDoctorBody,
  GetDoctorParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/doctors", async (_req, res): Promise<void> => {
  const doctors = await db.select().from(doctorsTable).orderBy(doctorsTable.firstName);
  res.json(doctors.map((d) => ({ ...d, createdAt: d.createdAt.toISOString() })));
});

router.post("/doctors", async (req, res): Promise<void> => {
  const parsed = CreateDoctorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [doctor] = await db.insert(doctorsTable).values({
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    specialty: parsed.data.specialty,
    email: parsed.data.email,
    phone: parsed.data.phone,
    available: parsed.data.available ?? true,
  }).returning();

  res.status(201).json({ ...doctor, createdAt: doctor.createdAt.toISOString() });
});

router.get("/doctors/:id", async (req, res): Promise<void> => {
  const params = GetDoctorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, params.data.id));
  if (!doctor) {
    res.status(404).json({ error: "Doctor not found" });
    return;
  }

  res.json({ ...doctor, createdAt: doctor.createdAt.toISOString() });
});

export default router;
