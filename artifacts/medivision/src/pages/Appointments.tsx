import { useState } from "react";
import { useListAppointments, useCreateAppointment, useUpdateAppointment, useDeleteAppointment, useListPatients, useListDoctors, getListAppointmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Calendar, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  scheduled: "bg-primary/10 text-primary border-primary/20",
  completed: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-600 border-red-200",
};

const TYPE_COLORS: Record<string, string> = {
  consultation: "bg-indigo-50 text-indigo-700 border-indigo-200",
  "follow-up": "bg-teal-50 text-teal-700 border-teal-200",
  emergency: "bg-red-50 text-red-600 border-red-200",
  routine: "bg-muted text-muted-foreground border-border",
};

function BookAppointmentDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ patientId: "", doctorId: "", scheduledAt: "", type: "consultation", notes: "" });
  const { data: patients } = useListPatients();
  const { data: doctors } = useListDoctors();
  const create = useCreateAppointment();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate({
      data: {
        patientId: parseInt(form.patientId),
        doctorId: parseInt(form.doctorId),
        scheduledAt: form.scheduledAt,
        type: form.type,
        notes: form.notes || undefined,
      },
    }, {
      onSuccess: () => { setOpen(false); onSuccess(); },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" />Book Appointment</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Book Appointment</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-2">
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Patient</Label>
            <select required className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={form.patientId} onChange={(e) => setForm((f) => ({ ...f, patientId: e.target.value }))}>
              <option value="">Select patient...</option>
              {patients?.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Doctor</Label>
            <select required className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={form.doctorId} onChange={(e) => setForm((f) => ({ ...f, doctorId: e.target.value }))}>
              <option value="">Select doctor...</option>
              {doctors?.filter((d) => d.available).map((d) => <option key={d.id} value={d.id}>Dr. {d.firstName} {d.lastName} ({d.specialty})</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Date & Time</Label>
            <Input required type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))} />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Type</Label>
            <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              <option value="consultation">Consultation</option>
              <option value="follow-up">Follow-up</option>
              <option value="emergency">Emergency</option>
              <option value="routine">Routine</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Notes (optional)</Label>
            <Input value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Clinical notes..." />
          </div>
          <Button type="submit" className="mt-1" disabled={create.isPending}>{create.isPending ? "Booking..." : "Book Appointment"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Appointments() {
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const queryClient = useQueryClient();

  const params = { ...(statusFilter ? { status: statusFilter } : {}), ...(dateFilter ? { date: dateFilter } : {}) };
  const { data: appointments, isLoading } = useListAppointments(params, { query: { queryKey: getListAppointmentsQueryKey(params) } });

  const updateAppt = useUpdateAppointment();
  const deleteAppt = useDeleteAppointment();

  const updateStatus = (id: number, status: string) => {
    updateAppt.mutate({ id, data: { status } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() }),
    });
  };

  const handleDelete = (id: number) => {
    if (!confirm("Cancel this appointment?")) return;
    deleteAppt.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() }),
    });
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">Appointments</h1>
          <p className="text-sm text-muted-foreground">{appointments?.length ?? 0} appointments</p>
        </div>
        <BookAppointmentDialog onSuccess={() => queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() })} />
      </div>

      <div className="flex gap-3 mb-4">
        <select
          className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <Input
          type="date"
          className="w-44"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        {(statusFilter || dateFilter) && (
          <Button variant="ghost" size="sm" onClick={() => { setStatusFilter(""); setDateFilter(""); }}>Clear</Button>
        )}
      </div>

      <Card className="border border-card-border">
        <div className="divide-y divide-border">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3">
                <Skeleton className="w-10 h-10 rounded-lg" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-56" />
                </div>
              </div>
            ))
          ) : !appointments?.length ? (
            <div className="text-center py-12 text-muted-foreground text-sm flex flex-col items-center gap-2">
              <Calendar className="w-8 h-8 text-muted-foreground/40" />
              No appointments found
            </div>
          ) : (
            appointments.map((appt) => (
              <div key={appt.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors group">
                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground">{appt.patientName}</span>
                    <span className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${TYPE_COLORS[appt.type] ?? ""}`}>{appt.type}</span>
                    <span className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${STATUS_COLORS[appt.status] ?? ""}`}>{appt.status}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {appt.doctorName} &middot; {format(new Date(appt.scheduledAt), "MMM d, yyyy 'at' h:mm a")}
                  </div>
                  {appt.notes && <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{appt.notes}</div>}
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {appt.status === "scheduled" && (
                    <button onClick={() => updateStatus(appt.id, "completed")} className="p-1.5 rounded hover:bg-green-50 hover:text-green-600 text-muted-foreground transition-colors" title="Mark completed">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button onClick={() => handleDelete(appt.id)} className="p-1.5 rounded hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors">
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
