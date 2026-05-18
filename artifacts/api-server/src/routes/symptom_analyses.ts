import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, symptomAnalysesTable, patientsTable } from "@workspace/db";
import {
  CreateSymptomAnalysisBody,
  GetSymptomAnalysisParams,
  ListSymptomAnalysesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const AI_DIAGNOSES: Record<string, { diagnosis: string; severity: string; recommendations: string; confidence: number }> = {
  default: {
    diagnosis: "General malaise requiring further evaluation",
    severity: "low",
    recommendations: "Rest, maintain hydration, monitor symptoms. Follow up if symptoms persist beyond 48 hours.",
    confidence: 0.72,
  },
};

function analyzeSymptoms(symptoms: string): { diagnosis: string; severity: string; recommendations: string; confidence: number } {
  const s = symptoms.toLowerCase();

  if (s.includes("chest pain") || s.includes("heart") || s.includes("palpitation")) {
    return {
      diagnosis: "Possible cardiac event — requires immediate evaluation. Differential: angina pectoris, myocardial infarction, pericarditis.",
      severity: "critical",
      recommendations: "Immediate ECG and cardiac enzyme panel (troponin, BNP). Aspirin 300mg if MI suspected. Cardiology consult urgent.",
      confidence: 0.89,
    };
  }
  if (s.includes("fever") && (s.includes("cough") || s.includes("sore throat") || s.includes("runny"))) {
    return {
      diagnosis: "Upper respiratory tract infection. Differential: viral pharyngitis, influenza, COVID-19.",
      severity: "medium",
      recommendations: "Throat swab and rapid flu test. Antipyretics for fever management. Increase fluid intake. Isolate if COVID suspected.",
      confidence: 0.85,
    };
  }
  if (s.includes("headache") || s.includes("migraine") || s.includes("head pain")) {
    return {
      diagnosis: "Cephalgia — tension-type or migrainous. Differential: tension headache, migraine with/without aura, hypertensive headache.",
      severity: "medium",
      recommendations: "Blood pressure measurement. Neurological assessment. NSAIDs for acute relief. Consider triptans if migraine confirmed.",
      confidence: 0.81,
    };
  }
  if (s.includes("shortness of breath") || s.includes("breathless") || s.includes("difficulty breathing")) {
    return {
      diagnosis: "Dyspnea — requires urgent respiratory and cardiac evaluation. Differential: asthma, COPD exacerbation, pulmonary embolism.",
      severity: "high",
      recommendations: "Pulse oximetry, arterial blood gas, chest X-ray, ECG. Bronchodilator therapy if wheezing present. Respiratory consult.",
      confidence: 0.87,
    };
  }
  if (s.includes("abdominal") || s.includes("stomach") || s.includes("nausea") || s.includes("vomiting")) {
    return {
      diagnosis: "Gastrointestinal disturbance. Differential: gastroenteritis, appendicitis, peptic ulcer disease.",
      severity: "medium",
      recommendations: "Abdominal examination, CBC, CMP, and lipase. NPO if surgical cause suspected. IV fluids for dehydration.",
      confidence: 0.78,
    };
  }
  if (s.includes("dizz") || s.includes("vertigo") || s.includes("balance")) {
    return {
      diagnosis: "Vestibular dysfunction or central cause. Differential: BPPV, labyrinthitis, orthostatic hypotension.",
      severity: "medium",
      recommendations: "Orthostatic vital signs, Dix-Hallpike maneuver, neurological exam. Avoid driving. ENT or neurology referral.",
      confidence: 0.76,
    };
  }
  if (s.includes("rash") || s.includes("skin") || s.includes("itch") || s.includes("hives")) {
    return {
      diagnosis: "Cutaneous reaction. Differential: allergic urticaria, contact dermatitis, drug reaction.",
      severity: "low",
      recommendations: "Review recent medications and exposures. Antihistamines for urticaria. Topical steroids for contact dermatitis. Allergy testing.",
      confidence: 0.80,
    };
  }
  if (s.includes("joint") || s.includes("arthri") || s.includes("swelling") || s.includes("stiff")) {
    return {
      diagnosis: "Musculoskeletal inflammation. Differential: osteoarthritis, rheumatoid arthritis, gout, reactive arthritis.",
      severity: "low",
      recommendations: "Joint X-ray, inflammatory markers (CRP, ESR), uric acid. NSAIDs for pain management. Rheumatology referral if persistent.",
      confidence: 0.74,
    };
  }

  return AI_DIAGNOSES.default;
}

router.get("/symptom-analyses", async (req, res): Promise<void> => {
  const query = ListSymptomAnalysesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let analyses = await db.select().from(symptomAnalysesTable).orderBy(symptomAnalysesTable.createdAt);

  if (query.data.patientId) {
    analyses = analyses.filter((a) => a.patientId === query.data.patientId);
  }

  const allPatients = await db.select().from(patientsTable);
  const patientMap = new Map(allPatients.map((p) => [p.id, `${p.firstName} ${p.lastName}`]));

  res.json(analyses.map((a) => ({
    ...a,
    patientName: patientMap.get(a.patientId) ?? null,
    createdAt: a.createdAt.toISOString(),
  })));
});

router.post("/symptom-analyses", async (req, res): Promise<void> => {
  const parsed = CreateSymptomAnalysisBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const aiResult = analyzeSymptoms(parsed.data.symptoms);

  const [analysis] = await db.insert(symptomAnalysesTable).values({
    patientId: parsed.data.patientId,
    symptoms: parsed.data.symptoms,
    aiDiagnosis: aiResult.diagnosis,
    severity: aiResult.severity,
    recommendations: aiResult.recommendations,
    confidence: aiResult.confidence,
  }).returning();

  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, parsed.data.patientId));

  res.status(201).json({
    ...analysis,
    patientName: patient ? `${patient.firstName} ${patient.lastName}` : null,
    createdAt: analysis.createdAt.toISOString(),
  });
});

router.get("/symptom-analyses/:id", async (req, res): Promise<void> => {
  const params = GetSymptomAnalysisParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [analysis] = await db.select().from(symptomAnalysesTable).where(eq(symptomAnalysesTable.id, params.data.id));
  if (!analysis) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, analysis.patientId));

  res.json({
    ...analysis,
    patientName: patient ? `${patient.firstName} ${patient.lastName}` : null,
    createdAt: analysis.createdAt.toISOString(),
  });
});

export default router;
