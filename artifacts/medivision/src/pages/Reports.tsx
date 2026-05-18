import { useState } from "react";
import { useListReports, useCreateReport, useDeleteReport, useListPatients, useListDoctors, getListReportsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FileText, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";

const TYPE_COLORS: Record<string, string> = {
  lab: "bg-blue-50 text-blue-700 border-blue-200",
  imaging: "bg-purple-50 text-purple-700 border-purple-200",
  discharge: "bg-teal-50 text-teal-700 border-teal-200",
  consultation: "bg-muted text-muted-foreground border-border",
};

function CreateReportDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ patientId: "", doctorId: "", type: "consultation", title: "", content: "" });
  const { data: patients } = useListPatients();
  const { data: doctors } = useListDoctors();
  const create = useCreateReport();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate({
      data: {
        patientId: parseInt(form.patientId),
        doctorId: form.doctorId ? parseInt(form.doctorId) : undefined,
        type: form.type,
        title: form.title,
        content: form.content,
      },
    }, {
      onSuccess: () => { setOpen(false); setForm({ patientId: "", doctorId: "", type: "consultation", title: "", content: "" }); onSuccess(); },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" />New Report</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Generate Medical Report</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-2">
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Patient</Label>
            <select required className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={form.patientId} onChange={(e) => setForm((f) => ({ ...f, patientId: e.target.value }))}>
              <option value="">Select patient...</option>
              {patients?.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Doctor (optional)</Label>
            <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={form.doctorId} onChange={(e) => setForm((f) => ({ ...f, doctorId: e.target.value }))}>
              <option value="">Select doctor...</option>
              {doctors?.map((d) => <option key={d.id} value={d.id}>Dr. {d.firstName} {d.lastName}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Report Type</Label>
            <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              <option value="consultation">Consultation</option>
              <option value="lab">Lab Results</option>
              <option value="imaging">Imaging</option>
              <option value="discharge">Discharge Summary</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Title</Label>
            <Input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Report title..." />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Content</Label>
            <Textarea required rows={5} value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} placeholder="Report content, findings, observations..." />
          </div>
          <Button type="submit" disabled={create.isPending}>{create.isPending ? "Creating..." : "Create Report"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Reports() {
  const [typeFilter, setTypeFilter] = useState("");
  const queryClient = useQueryClient();
  const params = typeFilter ? { type: typeFilter } : {};
  const { data: reports, isLoading } = useListReports(params, { query: { queryKey: getListReportsQueryKey(params) } });
  const deleteReport = useDeleteReport();

  const handleDelete = (id: number, title: string) => {
    if (!confirm(`Delete report "${title}"?`)) return;
    deleteReport.mutate({ id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() }) });
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">Medical Reports</h1>
          <p className="text-sm text-muted-foreground">{reports?.length ?? 0} reports</p>
        </div>
        <CreateReportDialog onSuccess={() => queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() })} />
      </div>

      <div className="flex gap-3 mb-4">
        <select className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All types</option>
          <option value="consultation">Consultation</option>
          <option value="lab">Lab Results</option>
          <option value="imaging">Imaging</option>
          <option value="discharge">Discharge</option>
        </select>
        {typeFilter && <Button variant="ghost" size="sm" onClick={() => setTypeFilter("")}>Clear</Button>}
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 w-full" />)}
        </div>
      ) : !reports?.length ? (
        <div className="text-center py-16 text-muted-foreground flex flex-col items-center gap-2">
          <FileText className="w-10 h-10 text-muted-foreground/40" />
          <p className="text-sm">No reports found</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {reports.map((r) => (
            <Card key={r.id} className="border border-card-border hover:border-primary/30 transition-colors group">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${TYPE_COLORS[r.type] ?? ""}`}>{r.type}</span>
                    </div>
                    <p className="text-sm font-semibold text-foreground line-clamp-1">{r.title}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(r.id, r.title)}
                    className="p-1.5 rounded hover:bg-destructive/10 hover:text-destructive text-muted-foreground opacity-0 group-hover:opacity-100 transition-all shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-3 mb-2">{r.content}</p>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{r.patientName}</span>
                  <span>{r.doctorName ?? "Unknown"} &middot; {format(new Date(r.createdAt), "MMM d, yyyy")}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
