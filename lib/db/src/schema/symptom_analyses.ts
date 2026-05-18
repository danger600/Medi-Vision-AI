import { pgTable, serial, integer, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const symptomAnalysesTable = pgTable("symptom_analyses", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull(),
  symptoms: text("symptoms").notNull(),
  aiDiagnosis: text("ai_diagnosis").notNull(),
  severity: text("severity").notNull().default("low"),
  recommendations: text("recommendations").notNull(),
  confidence: real("confidence").notNull().default(0.8),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSymptomAnalysisSchema = createInsertSchema(symptomAnalysesTable).omit({ id: true, createdAt: true });
export type InsertSymptomAnalysis = z.infer<typeof insertSymptomAnalysisSchema>;
export type SymptomAnalysis = typeof symptomAnalysesTable.$inferSelect;
