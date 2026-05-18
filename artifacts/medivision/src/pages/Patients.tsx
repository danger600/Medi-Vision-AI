import { useState } from "react";
import { Link } from "wouter";
import { useListPatients, useDeletePatient, getListPatientsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Search, Plus, ChevronRight, Trash2, User } from "lucide-react";
import { format } from "date-fns";
import { useCreatePatient } from "@workspace/api-client-react";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-50 text-green-700 border-green-200",
  inactive: "bg-muted text-muted-foreground border-border",
  critical: "bg-red-50 text-red-600 border-red-200",
};

function AddPatientDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    firstName: "", lastName: "", dateOfBirth: "", gender: "male",
    phone: "", email: "", bloodType: "", allergies: "", conditions: "", status: "active",
  });
  const create = useCreatePatient();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate({ data: form }, {
      onSuccess: () => {
        setOpen(false);
        setForm({ firstName: "", lastName: "", dateOfBirth: "", gender: "male", phone: "", email: "", bloodType: "", allergies: "", conditions: "", status: "active" });
        onSuccess();
      },
    });
  };

  const field = (key: keyof typeof form, label: string, type = "text", placeholder = "") => (
    <div className="flex flex-col gap-1">
      <Label className="text-xs">{label}</Label>
      <Input type={type} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} placeholder={placeholder} />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" />Add Patient</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Register New Patient</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-2">
          <div className="grid grid-cols-2 gap-3">
            {field("firstName", "First Name", "text", "First name")}
            {field("lastName", "Last Name", "text", "Last name")}
          </div>
          {field("dateOfBirth", "Date of Birth", "date")}
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Gender</Label>
            <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          {field("phone", "Phone", "tel", "+1-555-0000")}
          {field("email", "Email", "email", "patient@email.com")}
          <div className="grid grid-cols-2 gap-3">
            {field("bloodType", "Blood Type", "text", "O+")}
            <div className="flex flex-col gap-1">
              <Label className="text-xs">Status</Label>
              <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          {field("allergies", "Allergies", "text", "Penicillin, Sulfa...")}
          {field("conditions", "Conditions", "text", "Hypertension, Diabetes...")}
          <Button type="submit" className="mt-1" disabled={create.isPending}>
            {create.isPending ? "Registering..." : "Register Patient"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Patients() {
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const { data: patients, isLoading } = useListPatients(
    search ? { search } : {},
    { query: { queryKey: getListPatientsQueryKey(search ? { search } : {}) } }
  );
  const deletePatient = useDeletePatient();

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Remove ${name} from patient records?`)) return;
    deletePatient.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() }),
    });
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">Patient Records</h1>
          <p className="text-sm text-muted-foreground">{patients?.length ?? 0} patients registered</p>
        </div>
        <AddPatientDialog onSuccess={() => queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() })} />
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Search patients by name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card className="border border-card-border">
        <div className="divide-y divide-border">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3">
                <Skeleton className="w-9 h-9 rounded-full" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
            ))
          ) : !patients?.length ? (
            <div className="text-center py-12 text-muted-foreground text-sm flex flex-col items-center gap-2">
              <User className="w-8 h-8 text-muted-foreground/40" />
              No patients found
            </div>
          ) : (
            patients.map((patient) => (
              <div key={patient.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors group">
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-primary">{patient.firstName[0]}{patient.lastName[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{patient.firstName} {patient.lastName}</span>
                    <span className={`text-[11px] px-1.5 py-0.5 rounded-full border font-medium ${STATUS_COLORS[patient.status] ?? STATUS_COLORS.active}`}>{patient.status}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{patient.email} &middot; DOB: {patient.dateOfBirth} &middot; {patient.bloodType ?? "Unknown type"}</div>
                  {patient.conditions && <div className="text-[11px] text-muted-foreground truncate mt-0.5">{patient.conditions}</div>}
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={() => handleDelete(patient.id, `${patient.firstName} ${patient.lastName}`)}
                    className="p-1.5 rounded hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <Link href={`/patients/${patient.id}`}>
                    <a className="p-1.5 rounded hover:bg-muted text-muted-foreground transition-colors">
                      <ChevronRight className="w-4 h-4" />
                    </a>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
