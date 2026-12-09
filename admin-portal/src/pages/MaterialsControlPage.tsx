import { useEffect, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export function MaterialsControlPage() {
  const [materials, setMaterials] = useState<Array<{ id: string; title: string; unit_label: string; material_type: string; moderation_status: string; subjectCode: string; facultyName: string }>>([]);

  const load = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase
      .from('study_materials')
      .select('id, title, unit_label, material_type, moderation_status, subjects ( code ), faculty ( full_name )')
      .order('created_at', { ascending: false });

    setMaterials(
      (data ?? []).map((m) => {
        const s = Array.isArray(m.subjects) ? m.subjects[0] : m.subjects;
        const f = Array.isArray(m.faculty) ? m.faculty[0] : m.faculty;
        return {
          id: m.id,
          title: m.title,
          unit_label: m.unit_label,
          material_type: m.material_type,
          moderation_status: m.moderation_status ?? 'approved',
          subjectCode: s?.code ?? '',
          facultyName: f?.full_name ?? '',
        };
      })
    );
  };

  useEffect(() => {
    load();
  }, []);

  const setModeration = async (id: string, status: 'approved' | 'rejected') => {
    if (!supabase) return;
    await supabase.from('study_materials').update({ moderation_status: status }).eq('id', id);
    await load();
  };

  const removeMaterial = async (id: string) => {
    if (!supabase) return;
    await supabase.from('study_materials').delete().eq('id', id);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notes & Study Material Moderation</h1>
        <p className="text-sm text-[#71717a]">Review, approve, or remove uploaded notes, syllabus PDFs, and question papers</p>
      </div>

      <Card className="p-5 space-y-3">
        {materials.length === 0 ? (
          <p className="text-sm text-[#71717a]">No study materials uploaded yet.</p>
        ) : (
          materials.map((m) => (
            <div key={m.id} className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="primary">{m.subjectCode}</Badge>
                  <Badge variant="neutral">{m.material_type}</Badge>
                  <Badge variant={m.moderation_status === 'approved' ? 'success' : m.moderation_status === 'rejected' ? 'danger' : 'warning'}>
                    {m.moderation_status}
                  </Badge>
                </div>
                <p className="mt-1 font-semibold text-sm">{m.title}</p>
                <p className="text-xs text-[#71717a]">{m.unit_label} • Uploaded by {m.facultyName}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setModeration(m.id, 'approved')}>
                  <Check className="h-3.5 w-3.5" /> Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => setModeration(m.id, 'rejected')}>
                  <X className="h-3.5 w-3.5" /> Reject
                </Button>
                <Button size="sm" variant="danger" onClick={() => removeMaterial(m.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
