import { useState } from "react";
import { useListSymptomAnalyses, useCreateSymptomAnalysis, useListPatients, getListSymptomAnalysesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Brain, Plus, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-50 text-red-600 border-red-200",
  high: "bg-orange-50 text-orange-600 border-orange-200",
  medium: "bg-amber-50 text-amber-600 border-amber-200",
  low: "bg-green-50 text-green-700 border-green-200",
};

const SEVERITY_BAR: Record<string, string> = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-amber-500",
  low: "bg-green-500",
};

function SubmitAnalysisDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const { data: patients } = useListPatients();
  const create = useCreateSymptomAnalysis();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate({ data: { patientId: parseInt(patientId), symptoms } }, {
      onSuccess: () => { setOpen(false); setPatientId(""); setSymptoms(""); onSuccess(); },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" />Run AI Analysis</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Submit Symptoms for AI Analysis</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-2">
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Patient</Label>
            <select required className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
              <option value="">Select patient...</option>
              {patients?.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Symptoms</Label>
            <Textarea
              required
              rows={4}
              placeholder="Describe patient symptoms in detail (e.g., chest pain radiating to left arm, shortness of breath, diaphoresis, onset 2 hours ago)..."
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? "Analyzing..." : "Run AI Analysis"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AnalysisCard({ analysis }: { analysis: any }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="border border-card-border">
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start justify-between mb-2">
          <div>
            <span className="text-sm font-semibold text-foreground">{analysis.patientName}</span>
            <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(analysis.createdAt), "MMM d, yyyy 'at' h:mm a")}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-3">
            <span className="text-xs text-muted-foreground">{Math.round(analysis.confidence * 100)}%</span>
            <span className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold uppercase tracking-wide ${SEVERITY_COLORS[analysis.severity] ?? ""}`}>
              {analysis.severity}
            </span>
          </div>
        </div>

        {/* Confidence bar */}
        <div className="w-full bg-muted rounded-full h-1 mb-3">
          <div className={`h-1 rounded-full ${SEVERITY_BAR[analysis.severity] ?? "bg-primary"}`} style={{ width: `${Math.round(analysis.confidence * 100)}%` }} />
        </div>

        <div className="text-xs text-muted-foreground mb-2">
          <span className="font-medium text-foreground">Symptoms: </span>{analysis.symptoms}
        </div>

        {analysis.severity === "critical" && (
          <div className="flex items-center gap-1.5 text-xs text-red-600 mb-2">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="font-medium">Critical — Immediate attention required</span>
          </div>
        )}

        <div className="text-xs text-foreground line-clamp-2 mb-2">{analysis.aiDiagnosis}</div>

        {expanded && (
          <div className="mt-2 p-3 bg-muted/50 rounded-lg">
            <p className="text-xs font-medium text-foreground mb-1">Recommendations</p>
            <p className="text-xs text-muted-foreground">{analysis.recommendations}</p>
          </div>
        )}

        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-xs text-primary hover:underline mt-1.5"
        >
          {expanded ? <><ChevronUp className="w-3 h-3" />Hide recommendations</> : <><ChevronDown className="w-3 h-3" />View recommendations</>}
        </button>
      </CardContent>
    </Card>
  );
}

export default function Analyses() {
  const queryClient = useQueryClient();
  const { data: analyses, isLoading } = useListSymptomAnalyses();

  const critical = analyses?.filter((a) => a.severity === "critical") ?? [];
  const rest = analyses?.filter((a) => a.severity !== "critical") ?? [];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">AI Symptom Analysis</h1>
          <p className="text-sm text-muted-foreground">{analyses?.length ?? 0} analyses &middot; {critical.length} critical</p>
        </div>
        <SubmitAnalysisDialog onSuccess={() => queryClient.invalidateQueries({ queryKey: getListSymptomAnalysesQueryKey() })} />
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      ) : !analyses?.length ? (
        <div className="text-center py-16 text-muted-foreground flex flex-col items-center gap-2">
          <Brain className="w-10 h-10 text-muted-foreground/40" />
          <p className="text-sm">No analyses yet. Submit symptoms to run an AI analysis.</p>
        </div>
      ) : (
        <>
          {critical.length > 0 && (
            <div className="mb-5">
              <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Critical Cases
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                {critical.map((a) => <AnalysisCard key={a.id} analysis={a} />)}
              </div>
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            {rest.map((a) => <AnalysisCard key={a.id} analysis={a} />)}
          </div>
        </>
      )}
    </div>
  );
}
