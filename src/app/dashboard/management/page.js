'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import SCurveChart from '@/components/SCurveChart';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import AnimatedCounter from '@/components/AnimatedCounter';
import ImageLightbox from '@/components/ImageLightbox';
import ActionToast from '@/components/ActionToast';
import { useScrollLock } from '@/lib/useScrollLock';
import {
  Wallet,
  TrendingUp,
  Activity,
  GitCompare,
  Search,
  FolderKanban,
  LayoutDashboard,
  MapPin,
  Calendar,
  Layers,
  ChevronRight,
  ArrowLeft,
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Pencil,
  Upload,
  X,
  Info,
} from 'lucide-react';
import { useProject } from '@/components/ProjectContext';
import DashboardHeader from '@/components/DashboardHeader';
import { motion } from 'framer-motion';
import { listVariants, itemVariants, TabPill } from '@/components/motion';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3 px-5 py-3">
      <span className="chip-orange flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">{icon}</span>
      <div>
        <p className="text-[11px] text-ink-secondary">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-ink">{value || '—'}</p>
      </div>
    </div>
  );
}

const formatIDR = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return `IDR ${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
};

export default function ManajemenDashboard() {
  const router = useRouter();
  const { selectedId, selected, projects, loading: projectsLoading, selectProject, reload } = useProject();
  const [loading, setLoading] = useState(true);
  const [sCurveData, setSCurveData] = useState({ labels: [], rencana: [], realisasi: [] });
  const [proyek, setProyek] = useState(null);
  const [rabItems, setRabItems] = useState([]);
  const [laporan, setLaporan] = useState([]);
  const [activeView, setActiveView] = useState('projects'); // 'projects' | 'detail'
  const [projectQuery, setProjectQuery] = useState('');
  const [selectedCurveWeek, setSelectedCurveWeek] = useState(null);
  const [selectedWorkItemId, setSelectedWorkItemId] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);
  const [editForm, setEditForm] = useState({
    nama_proyek: '',
    lokasi: '',
    tgl_mulai: '',
    tgl_selesai: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [toast, setToast] = useState(null);
  const [portalReady, setPortalReady] = useState(false);

  useScrollLock(Boolean(projectToDelete || projectToEdit));

  useEffect(() => {
    setPortalReady(true);
  }, []);

  const toDateInputValue = (value) => {
    if (!value) return '';
    return String(value).slice(0, 10);
  };

  const openEditProjectModal = (proj) => {
    if (!proj) return;
    setProjectToEdit(proj);
    setEditForm({
      nama_proyek: proj.nama_proyek || proj.project_name || '',
      lokasi: proj.lokasi || proj.location || '',
      tgl_mulai: toDateInputValue(proj.tgl_mulai || proj.start_date),
      tgl_selesai: toDateInputValue(proj.tgl_selesai || proj.end_date),
    });
  };

  const handleSaveEditProject = async (e) => {
    e.preventDefault();
    if (!projectToEdit || savingEdit) return;
    const trimmedName = String(editForm.nama_proyek || '').trim();
    if (!trimmedName) {
      setToast({
        variant: 'error',
        title: 'Validation error',
        message: 'Project name is required.',
      });
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch('/api/proyek', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: projectToEdit.id,
          nama_proyek: trimmedName,
          lokasi: String(editForm.lokasi || '-').trim() || '-',
          tgl_mulai: editForm.tgl_mulai || null,
          tgl_selesai: editForm.tgl_selesai || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToast({
          variant: 'error',
          title: 'Update failed',
          message: json.message || 'Could not update the project.',
        });
        return;
      }

      if (proyek && Number(proyek.id) === Number(projectToEdit.id)) {
        setProyek((prev) =>
          prev
            ? {
                ...prev,
                nama_proyek: trimmedName,
                project_name: trimmedName,
                lokasi: String(editForm.lokasi || '-').trim() || '-',
                location: String(editForm.lokasi || '-').trim() || '-',
                tgl_mulai: editForm.tgl_mulai || null,
                start_date: editForm.tgl_mulai || null,
                tgl_selesai: editForm.tgl_selesai || null,
                end_date: editForm.tgl_selesai || null,
              }
            : prev
        );
      }

      setProjectToEdit(null);
      await reload();
      setToast({
        variant: 'success',
        title: 'Project updated',
        message: `Details for "${trimmedName}" have been saved.`,
      });
    } catch {
      setToast({
        variant: 'error',
        title: 'Connection error',
        message: 'Could not connect to the server to update the project.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!projectToDelete || deletingProject) return;
    setDeletingProject(true);
    try {
      const res = await fetch('/api/proyek', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: projectToDelete.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToast({
          variant: 'error',
          title: 'Delete failed',
          message: json.message || 'Could not delete the project.',
        });
        return;
      }

      const deletedName = projectToDelete.nama_proyek;
      const wasSelected = Number(selectedId) === Number(projectToDelete.id);
      setProjectToDelete(null);
      if (wasSelected) {
        selectProject(null);
        setActiveView('projects');
      }
      await reload();
      setToast({
        variant: 'success',
        title: 'Project deleted',
        message: `"${deletedName}" and its associated Cost Estimate items and reports were deleted.`,
      });
    } catch {
      setToast({
        variant: 'error',
        title: 'Connection error',
        message: 'Could not connect to the server to delete the project.',
      });
    } finally {
      setDeletingProject(false);
    }
  };

  useEffect(() => {
    setSelectedCurveWeek(null);
    setSelectedWorkItemId(null);
    setActiveView(selectedId ? 'detail' : 'projects');
  }, [selectedId]);

  useEffect(() => {
    async function load() {
      if (!selectedId) {
        setProyek(null);
        setRabItems([]);
        setLaporan([]);
        setSCurveData({ labels: [], rencana: [], realisasi: [] });
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const q = `proyek_id=${selectedId}`;
        const [kurvaRes, pekerjaanRes, progresRes] = await Promise.all([
          fetch(`/api/kurva-s?${q}`),
          fetch(`/api/pekerjaan?${q}`),
          fetch(`/api/progres?${q}`),
        ]);

        const kurva = await kurvaRes.json();
        const pekerjaan = await pekerjaanRes.json();
        const progres = await progresRes.json();

        if (kurva.success) {
          setSCurveData({
            labels: kurva.labels || [],
            rencana: kurva.rencana || [],
            realisasi: kurva.realisasi || [],
          });
        }
        if (pekerjaan.success) {
          setProyek(pekerjaan.proyek);
          setRabItems(pekerjaan.data || []);
        }
        if (progres.success) {
          setLaporan(progres.data || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [selectedId]);

  const lastValue = (arr) => {
    for (let i = arr.length - 1; i >= 0; i -= 1) {
      if (arr[i] != null) return arr[i];
    }
    return null;
  };

  let latestRealisasiIndex = -1;
  for (let i = sCurveData.realisasi.length - 1; i >= 0; i -= 1) {
    if (sCurveData.realisasi[i] != null) {
      latestRealisasiIndex = i;
      break;
    }
  }

  const lastRealisasi = latestRealisasiIndex >= 0 ? sCurveData.realisasi[latestRealisasiIndex] : null;
  const plannedAtCutoff = latestRealisasiIndex >= 0 ? sCurveData.rencana[latestRealisasiIndex] : null;
  const currentWeekNumber = latestRealisasiIndex >= 0 ? latestRealisasiIndex + 1 : null;
  const totalRencana = lastValue(sCurveData.rencana);
  const deviasi =
    plannedAtCutoff != null && lastRealisasi != null
      ? Number((lastRealisasi - plannedAtCutoff).toFixed(2))
      : null;

  // Hitung durasi rencana kontrak awal (minggu rencana pertama yang mencapai >= 99.9% atau panjang rencana)
  const originalPlannedWeeks = sCurveData.rencana.findIndex((r) => r >= 99.9) >= 0
    ? sCurveData.rencana.findIndex((r) => r >= 99.9) + 1
    : sCurveData.rencana.length;

  let timeDelayWeeks = 0;
  let timeDelayDays = 0;
  let delayStatus = 'no_data'; // 'no_data' | 'on_track' | 'ahead' | 'delayed'
  let delayBadgeLabel = 'No Progress Yet';
  let delaySummaryText =
    'No approved progress reports have been recorded yet. Submit and approve weekly reports to compare actual progress against the planned S-Curve.';

  if (lastRealisasi != null && currentWeekNumber != null) {
    if (currentWeekNumber > originalPlannedWeeks) {
      timeDelayWeeks = currentWeekNumber - originalPlannedWeeks;
      timeDelayDays = timeDelayWeeks * 7;
      delayStatus = 'delayed';
      delayBadgeLabel = `Delayed +${timeDelayWeeks} Week${timeDelayWeeks === 1 ? '' : 's'}`;
      delaySummaryText = `The project is 100% completed, but exceeded the initial contract schedule (${originalPlannedWeeks} weeks) by ${timeDelayWeeks} weeks (${timeDelayDays} days).`;
    } else if (deviasi != null && Math.abs(deviasi) <= 0.5) {
      timeDelayWeeks = 0;
      timeDelayDays = 0;
      delayStatus = 'on_track';
      delayBadgeLabel = 'On Schedule';
      delaySummaryText = `Physical progress is ${lastRealisasi}%, running on schedule with the planned target of ${plannedAtCutoff}% at Week ${currentWeekNumber}.`;
    } else if (deviasi != null && deviasi > 0.5) {
      delayStatus = 'ahead';
      let aheadEqWeek = currentWeekNumber;
      for (let i = 0; i < sCurveData.rencana.length; i++) {
        if (sCurveData.rencana[i] <= lastRealisasi) {
          aheadEqWeek = i + 1;
        }
      }
      const weekLead = Math.max(0, aheadEqWeek - currentWeekNumber);
      if (weekLead > 0) {
        timeDelayWeeks = weekLead;
        timeDelayDays = weekLead * 7;
        delayBadgeLabel = `Ahead of Schedule · +${timeDelayWeeks} Week${timeDelayWeeks === 1 ? '' : 's'}`;
        delaySummaryText = `Current actual progress is ${lastRealisasi}%, exceeding the planned target of ${plannedAtCutoff}% at Week ${currentWeekNumber} (+${deviasi}%). Progress has already reached Week ${aheadEqWeek} targets — ahead of schedule by approximately ${timeDelayWeeks} week${timeDelayWeeks === 1 ? '' : 's'} (${timeDelayDays} days).`;
      } else {
        const nextPlanned = sCurveData.rencana[currentWeekNumber] ?? totalRencana ?? plannedAtCutoff;
        const weeklyStep = Math.max(1, (nextPlanned || 0) - (plannedAtCutoff || 0));
        timeDelayDays = Math.max(1, Math.round((deviasi / weeklyStep) * 7));
        timeDelayWeeks = Math.floor(timeDelayDays / 7);
        delayBadgeLabel =
          timeDelayWeeks > 0
            ? `Ahead of Schedule · +${timeDelayWeeks} Week${timeDelayWeeks === 1 ? '' : 's'}`
            : `Ahead of Schedule · +${timeDelayDays} Day${timeDelayDays === 1 ? '' : 's'}`;
        delaySummaryText = `Actual progress is ${lastRealisasi}%, exceeding the planned target of ${plannedAtCutoff}% at Week ${currentWeekNumber} (+${deviasi}%), with an estimated lead time of ${timeDelayDays} day${timeDelayDays === 1 ? '' : 's'}.`;
      }
    } else {
      delayStatus = 'delayed';
      let eqWeek = 0;
      for (let i = 0; i < sCurveData.rencana.length; i++) {
        if (sCurveData.rencana[i] >= lastRealisasi) {
          eqWeek = i + 1;
          break;
        }
      }
      if (eqWeek === 0 && lastRealisasi >= (totalRencana || 99.9)) {
        eqWeek = originalPlannedWeeks;
      }

      const weekDiff = Math.max(0, currentWeekNumber - eqWeek);
      if (weekDiff > 0) {
        timeDelayWeeks = weekDiff;
        timeDelayDays = weekDiff * 7;
        delayBadgeLabel = `Behind by ~${timeDelayWeeks} Week${timeDelayWeeks === 1 ? '' : 's'}`;
        delaySummaryText = `Current actual progress is ${lastRealisasi}%, lagging behind the planned target of ${plannedAtCutoff}% at Week ${currentWeekNumber} (${deviasi}%). Progress is equivalent to Week ${eqWeek} targets, resulting in an estimated delay of ${timeDelayWeeks} week${timeDelayWeeks === 1 ? '' : 's'} (${timeDelayDays} days).`;
      } else {
        const prevPlanned = currentWeekNumber > 1 ? sCurveData.rencana[currentWeekNumber - 2] : 0;
        const weeklyStep = Math.max(1, (plannedAtCutoff || 0) - (prevPlanned || 0));
        timeDelayDays = Math.max(1, Math.round((Math.abs(deviasi || 0) / weeklyStep) * 7));
        timeDelayWeeks = Math.floor(timeDelayDays / 7);
        delayBadgeLabel =
          timeDelayWeeks > 0
            ? `Behind by ~${timeDelayWeeks} Week${timeDelayWeeks === 1 ? '' : 's'}`
            : `Behind by ~${timeDelayDays} Day${timeDelayDays === 1 ? '' : 's'}`;
        delaySummaryText = `Actual progress is ${lastRealisasi}%, below the planned target of ${plannedAtCutoff}% at Week ${currentWeekNumber} (${deviasi}%), with an estimated delay of ${timeDelayDays} day${timeDelayDays === 1 ? '' : 's'}.`;
      }
    }
  }

  const clampPct = (value) => Math.max(0, Math.min(100, Number(value) || 0));
  const plannedDisplayValue = plannedAtCutoff != null ? plannedAtCutoff : totalRencana;
  const delayDurationLabel =
    timeDelayWeeks > 0
      ? `${timeDelayWeeks} week${timeDelayWeeks === 1 ? '' : 's'}`
      : `${timeDelayDays} day${timeDelayDays === 1 ? '' : 's'}`;
  const delayBigValue =
    delayStatus === 'no_data'
      ? 'No data yet'
      : delayStatus === 'on_track'
      ? 'On schedule'
      : delayStatus === 'ahead'
      ? `+${delayDurationLabel}`
      : delayDurationLabel;
  const delayBigCaption =
    delayStatus === 'delayed'
      ? `Behind by ≈ ${timeDelayDays} day${timeDelayDays === 1 ? '' : 's'}`
      : delayStatus === 'ahead'
      ? `Ahead by ≈ ${timeDelayDays} day${timeDelayDays === 1 ? '' : 's'}`
      : delayStatus === 'on_track'
      ? 'No delay reported'
      : 'Awaiting progress data';
  const scheduleTone =
    delayStatus === 'delayed'
      ? {
          chip: 'bg-danger-soft text-danger border border-danger/30',
          value: 'text-danger',
          icon: (
            <span className="relative flex h-2 w-2 mr-0.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-danger"></span>
            </span>
          ),
        }
      : delayStatus === 'ahead'
      ? {
          chip: 'bg-success-soft text-success-text border border-success/30',
          value: 'text-success-text',
          icon: (
            <span className="relative flex h-2 w-2 mr-0.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
            </span>
          ),
        }
      : delayStatus === 'on_track'
      ? {
          chip: 'bg-warning-soft text-warning-text border border-warning/30',
          value: 'text-warning-text',
          icon: <span className="inline-flex rounded-full h-2 w-2 bg-warning mr-0.5"></span>,
        }
      : {
          chip: 'bg-canvas text-ink-secondary border border-line',
          value: 'text-ink-secondary',
          icon: <span className="inline-flex rounded-full h-2 w-2 bg-navy-300 mr-0.5"></span>,
        };

  const totalBobot  = rabItems.reduce((s, i) => s + Number(i.bobot_persen || 0), 0);
  const pendingCount  = laporan.filter((l) => l.status_verifikasi === 'pending').length;
  const approvedCount = laporan.filter((l) => l.status_verifikasi === 'approved').length;
  const rejectedCount = laporan.filter((l) => l.status_verifikasi === 'rejected').length;
  const approvedProgressByItem = new Map();
  laporan.forEach((report) => {
    if (report.status_verifikasi !== 'approved') return;
    const itemId = String(report.item_pekerjaan_id);
    approvedProgressByItem.set(
      itemId,
      (approvedProgressByItem.get(itemId) || 0) + Number(report.realisasi_bobot || 0)
    );
  });
  const query = projectQuery.trim().toLowerCase();
  const visibleProjects = projects.filter((p) =>
    `${p.nama_proyek} ${p.lokasi || ''}`.toLowerCase().includes(query)
  );
  const totalRabItems = projects.reduce((s, p) => s + Number(p.rab_count || 0), 0);

  const activeProject = proyek || selected;
  const selectedWorkItem = rabItems.find((item) => String(item.id) === String(selectedWorkItemId));
  const selectedWorkItemReports = laporan
    .filter((report) => String(report.item_pekerjaan_id) === String(selectedWorkItemId))
    .sort((a, b) => Number(a.minggu_ke) - Number(b.minggu_ke));
  const selectedWorkItemApprovedProgress = selectedWorkItem
    ? Number((approvedProgressByItem.get(String(selectedWorkItem.id)) || 0).toFixed(2))
    : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardHeader
        role="manajemen"
        compactTitle
        title={
          activeView === 'detail' && selectedWorkItem
            ? selectedWorkItem.nama_pekerjaan
            : activeView === 'detail' && activeProject
            ? activeProject.nama_proyek
            : 'Management Dashboard'
        }
        subtitle={
          activeView === 'detail' && selectedWorkItem
            ? selectedWorkItem.kode_pekerjaan
            : activeView === 'detail' && activeProject
            ? `${activeProject.lokasi || 'Active project'} · ${rabItems.length} Cost Estimate items · ${laporan.length} reports`
            : `${projects.length} projects · ${totalRabItems} Cost Estimate items`
        }
      />

      {/* ── Tab Bar ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Management dashboard views" className="seg grid w-full grid-cols-2 sm:inline-flex sm:w-fit">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'projects'}
            onClick={() => {
              setSelectedWorkItemId(null);
              selectProject(null);
              setActiveView('projects');
            }}
            className={`seg-item isolate whitespace-nowrap px-2 sm:px-4 ${activeView === 'projects' ? 'text-orange-700' : ''}`}
          >
            {activeView === 'projects' && <TabPill layoutId="mgmt-tab-pill" />}
            <FolderKanban className="h-4 w-4" />
            All Projects
            <span className={`rounded-full px-1.5 text-[11px] font-semibold ${activeView === 'projects' ? 'bg-orange-50 text-orange-700' : 'bg-surface text-ink-secondary'}`}>{projects.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'detail'}
            onClick={() => { if (selectedId) setActiveView('detail'); }}
            disabled={!selectedId}
            className={`seg-item isolate whitespace-nowrap px-2 sm:px-4 ${ activeView === 'detail' ? 'text-orange-700' : selectedId ? '' : 'cursor-not-allowed !text-ink-muted' }`}
          >
            {activeView === 'detail' && <TabPill layoutId="mgmt-tab-pill" />}
            <LayoutDashboard className="h-4 w-4" />
            Project Detail
            {selectedId && activeProject && (
              <span className={`hidden max-w-[100px] truncate text-[11px] font-medium sm:inline ${activeView === 'detail' ? 'text-orange-700' : 'text-ink-secondary'}`}>
                {activeProject.nama_proyek}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════ */}
      {/* VIEW: DAFTAR PROYEK                               */}
      {/* ══════════════════════════════════════════════════ */}
      {activeView === 'projects' && (
        <div className="anim-content-enter space-y-5">
          <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <StatCard
              icon={<FolderKanban className="h-4 w-4" />}
              tone="orange"
              label="Projects"
              value={projectsLoading ? '—' : projects.length}
            />
            <StatCard
              icon={<Layers className="h-4 w-4" />}
              tone="sky"
              label="Cost Estimate Items"
              value={projectsLoading ? '—' : totalRabItems}
            />
            <motion.div variants={itemVariants} className="surface col-span-2 flex min-w-0 items-center gap-3 p-4 sm:p-5 lg:col-span-1">
              <span className="chip-orange flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <LayoutDashboard className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-ink-secondary">Current Project</p>
                <p className="mt-1 truncate text-base font-semibold text-ink">
                  {selected?.nama_proyek || 'None selected'}
                </p>
              </div>
            </motion.div>
          </motion.div>

          <section className="overflow-hidden surface">
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <h3 className="shrink-0 whitespace-nowrap text-section text-ink">All Projects</h3>
            <label className="flex h-10 w-full min-w-0 items-center gap-2 rounded-xl border border-line bg-surface px-3 transition focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-100 sm:max-w-xs">
              <Search className="h-4 w-4 shrink-0 text-ink-secondary" />
              <input
                type="search"
                value={projectQuery}
                onChange={(e) => setProjectQuery(e.target.value)}
                placeholder="Search projects or location..."
                className="w-full bg-transparent text-base sm:text-sm outline-none placeholder:text-ink-secondary"
              />
            </label>
          </div>
          <div className="p-3 sm:p-5">
            {projectsLoading ? (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
                {Array.from({ length: 3 }, (_, index) => (
                  <div key={index} className="h-40 rounded-xl shimmer border border-line" />
                ))}
              </div>
            ) : visibleProjects.length > 0 ? (
              <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                {visibleProjects.map((project) => {
                  const active = Number(selectedId) === Number(project.id);
                  return (
                    <motion.article
                      key={project.id}
                      variants={itemVariants}
                      className={`flex min-w-0 flex-col rounded-card border p-5 shadow-card ${ active ? 'border-orange-100 bg-cream' : 'border-line bg-surface' }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="chip-orange flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                          <FolderKanban className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h4 className="break-words text-sm font-semibold leading-5 text-ink">
                            {project.nama_proyek}
                          </h4>
                          <p className="mt-1 flex items-start gap-1.5 break-words text-xs text-ink-secondary">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            {project.lokasi || 'Location not set'}
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-canvas px-3.5 py-3">
                        <div>
                          <p className="text-[10px] uppercase tracking-wide text-ink-secondary">Cost Estimate Items</p>
                          <p className="mt-0.5 text-sm font-semibold text-ink">{Number(project.rab_count || 0)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wide text-ink-secondary">Start Date</p>
                          <p className="mt-0.5 text-xs font-medium text-ink">{formatDate(project.tgl_mulai)}</p>
                        </div>
                      </div>
                      <div className="mt-auto space-y-2 pt-4">
                        {active && (
                          <span className="badge bg-orange-50 text-orange-700"><span className="h-1.5 w-1.5 rounded-full bg-orange-500" />Selected project</span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            selectProject(project.id);
                            setActiveView('detail');
                          }}
                          className="btn-primary w-full"
                        >
                          Open project
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProjectModal(project)}
                            aria-label={`Edit ${project.nama_proyek}`}
                            title="Edit project details"
                            className="btn-secondary px-3"
                          >
                            <Pencil className="h-4 w-4" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setProjectToDelete(project)}
                            aria-label={`Delete ${project.nama_proyek}`}
                            title="Delete project"
                            className="btn-danger-outline px-3"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </motion.div>
            ) : (
              <div className="flex flex-col items-center px-4 py-10 text-center sm:py-14">
                <span className="chip-orange flex h-12 w-12 items-center justify-center rounded-xl">
                  <FolderKanban className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-medium text-ink-secondary">
                  {projects.length ? 'No projects match your search.' : 'No projects yet'}
                </p>
              </div>
            )}
          </div>
          </section>
        </div>
      )}

      {/* ══════════════════════════════════════════════════ */}
      {/* VIEW: DETAIL PROYEK + KURVA-S                     */}
      {/* ══════════════════════════════════════════════════ */}
      {activeView === 'detail' && !selectedId && (
        <div className="anim-content-enter surface p-10 text-center">
          <FolderKanban className="mx-auto h-10 w-10 text-ink-muted" />
          <h3 className="mt-3 text-section text-ink">No project selected</h3>
          <button
            type="button"
            onClick={() => setActiveView('projects')}
            className="btn-primary mt-4 px-4"
          >
            <ArrowLeft className="h-4 w-4" />
            View All Projects
          </button>
        </div>
      )}

      {activeView === 'detail' && selectedId && (
        <div key={`project-detail-${selectedId}`} className="anim-content-enter space-y-5">
          {/* Top navigation & Delete Project button */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                if (selectedWorkItem) setSelectedWorkItemId(null);
                else {
                  selectProject(null);
                  setActiveView('projects');
                }
              }}
              className="btn-secondary px-3.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {selectedWorkItem ? 'Back to Work Items' : 'Back to Projects'}
            </button>
            {!selectedWorkItem && activeProject && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditProjectModal(activeProject)}
                  className="btn-secondary px-3.5"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Project
                </button>
                <button
                  type="button"
                  onClick={() => setProjectToDelete(activeProject)}
                  className="btn-danger-outline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Project
                </button>
              </div>
            )}
          </div>

          {/* ── Stat Cards ── */}
          {!selectedWorkItem && (
            <>
            <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <StatCard
                icon={<Wallet className="w-4 h-4" />}
                tone="sky"
                label="Cost Estimate Weight"
                value={loading ? '—' : `${totalBobot.toFixed(1)}%`}
              />
              <StatCard
                icon={<TrendingUp className="w-4 h-4" />}
                tone="teal"
                label={currentWeekNumber ? `Planned (W${currentWeekNumber})` : 'Planned Target'}
                value={loading ? '—' : (plannedAtCutoff != null ? `${plannedAtCutoff}%` : (totalRencana != null ? `${totalRencana}%` : '—'))}
              />
              <StatCard
                icon={<Activity className="w-4 h-4" />}
                tone="orange"
                label={currentWeekNumber ? `Actual (W${currentWeekNumber})` : 'Actual (latest)'}
                value={loading ? '—' : lastRealisasi != null ? `${lastRealisasi}%` : '—'}
              />
              <StatCard
                icon={<Clock className="w-4 h-4" />}
                label="Schedule Variance"
                value={
                  loading
                    ? '—'
                    : delayStatus === 'no_data'
                    ? 'No Data'
                    : delayStatus === 'delayed'
                    ? timeDelayWeeks > 0 ? `Behind -${timeDelayWeeks}W` : `Behind -${timeDelayDays}D`
                    : delayStatus === 'ahead'
                    ? timeDelayWeeks > 0 ? `Ahead +${timeDelayWeeks}W` : `Ahead +${timeDelayDays}D`
                    : 'On Schedule'
                }
                hint={
                  loading
                    ? undefined
                    : deviasi != null
                    ? `${deviasi > 0 ? '+' : ''}${deviasi}%`
                    : 'Awaiting reports'
                }
                tone={
                  delayStatus === 'delayed'
                    ? 'rose'
                    : delayStatus === 'ahead'
                    ? 'emerald'
                    : delayStatus === 'on_track'
                    ? 'amber'
                    : 'slate'
                }
              />
            </motion.div>

            {/* ── Schedule Status: Actual vs Planned ── */}
            <section className="anim-content-enter overflow-hidden surface">
              <div className="flex flex-col gap-3 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="min-w-0">
                  <h3 className="text-section text-ink">Actual vs Planned Status</h3>
                  {currentWeekNumber ? <p className="mt-0.5 text-xs text-ink-secondary">As of Week {currentWeekNumber}</p> : null}
                </div>
                <span className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-xs font-semibold ${scheduleTone.chip}`}>
                  {scheduleTone.icon}
                  {loading ? 'Loading...' : delayBadgeLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 divide-y divide-line lg:grid-cols-3 lg:divide-x lg:divide-y-0">
                {/* Actual */}
                <div className="p-4 sm:p-5" title="Work completed so far">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-ink-secondary">Actual progress</p>
                    <Activity className="h-4 w-4 text-orange-500" />
                  </div>
                  <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                    {loading ? '—' : lastRealisasi != null ? <AnimatedCounter value={lastRealisasi} suffix="%" /> : '—'}
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-canvas">
                    <div className="h-full rounded-full bg-orange-500 transition-all duration-700 ease-out" style={{ width: `${clampPct(lastRealisasi)}%` }} />
                  </div>
                </div>

                {/* Planned */}
                <div className="p-4 sm:p-5" title="What should be done by now">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-ink-secondary">
                      {currentWeekNumber ? `Planned target (W${currentWeekNumber})` : 'Planned target'}
                    </p>
                    <TrendingUp className="h-4 w-4 text-navy-800" />
                  </div>
                  <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                    {loading ? '—' : plannedDisplayValue != null ? <AnimatedCounter value={plannedDisplayValue} suffix="%" /> : '—'}
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-canvas">
                    <div className="h-full rounded-full bg-navy-800 transition-all duration-700 ease-out" style={{ width: `${clampPct(plannedDisplayValue)}%` }} />
                  </div>
                </div>

                {/* Status / Variance */}
                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-ink-secondary">
                      {delayStatus === 'ahead'
                        ? 'Ahead of Schedule'
                        : delayStatus === 'delayed'
                        ? 'Delay'
                        : 'Schedule Status'}
                    </p>
                    <Clock className="h-4 w-4 text-ink-muted" />
                  </div>
                  <p className={`mt-2 text-2xl font-semibold tracking-tight ${scheduleTone.value}`}>
                    {loading ? '—' : delayBigValue}
                  </p>
                  <p className={`mt-3 inline-flex items-center gap-1.5 text-xs font-medium ${scheduleTone.value}`}>
                    {scheduleTone.icon}
                    {loading ? 'Loading...' : delayBigCaption}
                  </p>
                  <p className="mt-2 text-[11px] text-ink-secondary">
                    {deviasi != null
                      ? `${deviasi > 0 ? '+' : ''}${deviasi}% vs plan`
                      : 'No approved reports yet'}
                  </p>
                </div>
              </div>

              {!loading && delaySummaryText && (
                <p className="border-t border-line bg-canvas/60 px-4 py-3 text-xs leading-5 text-ink-secondary sm:px-5">
                  {delaySummaryText}
                </p>
              )}
            </section>
            </>
          )}

          {/* Item review records */}
          {selectedWorkItem && <section className="anim-content-enter overflow-hidden surface">
            <div className="border-b border-line px-4 py-4 sm:px-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary">
                Work Item · {selectedWorkItem.kode_pekerjaan}
              </p>
              <h3 className="mt-1 text-base font-semibold text-ink">{selectedWorkItem.nama_pekerjaan}</h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {selectedWorkItem.volume ? `${selectedWorkItem.volume} ${selectedWorkItem.satuan || ''} · ` : ''}
                Cost Estimate weight {Number(selectedWorkItem.bobot_persen).toFixed(2)}% ·{' '}
                {selectedWorkItemApprovedProgress}% approved · {selectedWorkItemReports.length} reports
              </p>
            </div>
            {/* Planned weekly schedule of this work item (from the Cost Estimate W1..Wn columns) */}
            {(() => {
              const schedule = selectedWorkItem.jadwal_mingguan || [];
              if (!schedule.length) {
                return (
                  <p className="border-b border-line px-5 py-4 text-xs text-ink-secondary">
                    No weekly planned schedule is stored for this work item.
                  </p>
                );
              }
              const approvedByWeek = new Map();
              selectedWorkItemReports
                .filter((r) => String(r.status_verifikasi).toLowerCase() === 'approved')
                .forEach((r) => {
                  const w = Number(r.minggu_ke);
                  approvedByWeek.set(w, (approvedByWeek.get(w) || 0) + Number(r.realisasi_bobot || 0));
                });
              let running = 0;
              const rows = schedule.map((s) => {
                running += Number(s.bobot);
                return { ...s, kumulatif: Number(running.toFixed(2)), approved: approvedByWeek.get(Number(s.minggu_ke)) };
              });
              const totalPlanned = rows.length ? rows[rows.length - 1].kumulatif : 0;
              return (
                <div className="border-b border-line px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-ink">Planned weekly schedule</h4>
                    <p className="text-xs text-ink-secondary">
                      Week {rows[0].minggu_ke}–{rows[rows.length - 1].minggu_ke} · {rows.length} weeks · total {totalPlanned.toFixed(2)}% of {Number(selectedWorkItem.bobot_persen).toFixed(2)}% weight
                    </p>
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[420px] text-left text-xs">
                      <thead className="text-ink-secondary">
                        <tr className="border-b border-line">
                          <th className="py-2 pr-4 font-medium">Week</th>
                          {rows.map((r) => (
                            <th key={r.minggu_ke} className="px-2 py-2 text-right font-medium">W{r.minggu_ke}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="tabular-nums">
                        <tr className="border-b border-line">
                          <td className="py-2 pr-4 text-ink-secondary">Planned weekly weight (%)</td>
                          {rows.map((r) => (
                            <td key={r.minggu_ke} className="px-2 py-2 text-right text-ink">{Number(r.bobot).toFixed(2)}</td>
                          ))}
                        </tr>
                        <tr className="border-b border-line">
                          <td className="py-2 pr-4 text-ink-secondary">Planned cumulative (%)</td>
                          {rows.map((r) => (
                            <td key={r.minggu_ke} className="px-2 py-2 text-right font-semibold text-ink">{r.kumulatif.toFixed(2)}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 text-ink-secondary">Approved actual (%)</td>
                          {rows.map((r) => (
                            <td key={r.minggu_ke} className="px-2 py-2 text-right font-semibold text-orange-700">
                              {r.approved != null ? Number(r.approved).toFixed(2) : '—'}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
            {loading ? (
              <p className="px-5 py-8 text-center text-sm text-ink-secondary">Loading reports...</p>
            ) : selectedWorkItemReports.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-ink-secondary">
                No progress reports have been submitted for this work item yet.
              </p>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="table-soft w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-canvas/80 text-xs text-ink-secondary">
                      <tr>
                        <th className="px-4 py-3 font-medium">Week / Date</th>
                        <th className="px-4 py-3 font-medium">Foreman</th>
                        <th className="px-4 py-3 text-right font-medium">Actual</th>
                        <th className="px-4 py-3 font-medium">Review</th>
                        <th className="px-4 py-3 font-medium">Evidence</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {selectedWorkItemReports.map((report) => (
                        <tr key={report.id} className="align-top">
                          <td className="px-4 py-3">
                            <p className="font-medium text-ink">Week {report.minggu_ke}</p>
                            <p className="mt-0.5 text-xs text-ink-secondary">
                              {formatDate(report.tgl_laporan)}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-ink-secondary">
                            <p>{report.mandor_nama || 'Foreman'}</p>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink">
                            {Number(report.realisasi_bobot)}%
                          </td>
                          <td className="max-w-[260px] px-4 py-3">
                            <StatusBadge status={report.status_verifikasi} />
                            {report.pengawas_nama && (
                              <p className="mt-1 text-xs text-ink-secondary">Reviewed by {report.pengawas_nama}</p>
                            )}
                            {report.catatan_pengawas ? (
                              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-ink-secondary">
                                {report.catatan_pengawas}
                              </p>
                            ) : (
                              <p className="mt-1 text-xs text-ink-secondary">No review note</p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {report.foto_bukti ? (
                              <button
                                type="button"
                                onClick={() => setLightboxPhoto({
                                  src: report.foto_bukti,
                                  alt: `Week ${report.minggu_ke} · ${report.nama_pekerjaan}`,
                                  subtitle: `Submitted by ${report.mandor_nama || 'Foreman'} on ${formatDate(report.tgl_laporan)} · Status: ${report.status_verifikasi}`
                                })}
                                className="group relative block overflow-hidden rounded-lg border border-line transition hover:border-orange-500 focus:outline-none"
                              >
                                <img
                                  src={report.foto_bukti}
                                  alt={`Evidence for ${report.nama_pekerjaan}, week ${report.minggu_ke}`}
                                  className="h-16 w-24 rounded-lg object-cover transition duration-200 group-hover:scale-105"
                                />
                              </button>
                            ) : (
                              <span className="text-xs text-ink-secondary">No photo attached</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="divide-y divide-line md:hidden">
                  {selectedWorkItemReports.map((report) => (
                    <article key={report.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="break-words text-sm font-semibold leading-5 text-ink">
                            Week {report.minggu_ke}
                          </h4>
                          <p className="mt-1 text-xs text-ink-secondary">{formatDate(report.tgl_laporan)}</p>
                        </div>
                        <StatusBadge status={report.status_verifikasi} />
                      </div>
                      <div className="flex items-center justify-between gap-3 text-xs text-ink-secondary">
                        <span className="truncate">{report.mandor_nama || 'Foreman'}</span>
                        <span className="shrink-0 font-semibold text-ink">
                          {Number(report.realisasi_bobot)}% actual
                        </span>
                      </div>
                      {report.pengawas_nama && (
                        <p className="text-xs text-ink-secondary">Reviewed by {report.pengawas_nama}</p>
                      )}
                      <div className="rounded-lg bg-canvas p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">Supervisor note</p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-ink">
                          {report.catatan_pengawas || 'No review note'}
                        </p>
                      </div>
                      {report.foto_bukti ? (
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto({
                            src: report.foto_bukti,
                            alt: `Week ${report.minggu_ke} · ${report.nama_pekerjaan}`,
                            subtitle: `Submitted by ${report.mandor_nama || 'Foreman'} on ${formatDate(report.tgl_laporan)} · Status: ${report.status_verifikasi}`
                          })}
                          className="group relative block overflow-hidden rounded-lg border border-line transition hover:border-orange-500 focus:outline-none"
                        >
                          <img
                            src={report.foto_bukti}
                            alt={`Evidence for ${report.nama_pekerjaan}, week ${report.minggu_ke}`}
                            className="h-28 w-40 rounded-lg object-cover transition duration-200 group-hover:scale-105"
                          />
                          <span className="mt-1 block text-left text-xs font-medium text-orange-700">Tap to enlarge photo</span>
                        </button>
                      ) : (
                        <p className="text-xs text-ink-secondary">No photo evidence attached.</p>
                      )}
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>}

          {/* ── Main 2-column grid ── */}
          {!selectedWorkItem && <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">

            {/* Left column */}
            <div className="min-w-0 space-y-5">
              {/* Kurva-S */}
              <section className="overflow-hidden surface">
                <div className="border-b border-line px-5 py-4">
                  <h3 className="flex items-center gap-1.5 text-section text-ink">
                    S-Curve (Planned vs Actual)
                    <span tabIndex={0} role="img" aria-label="Weekly cumulative comparison. Actual progress includes approved reports from this and earlier weeks." title="Weekly cumulative comparison. Actual progress includes approved reports from this and earlier weeks." className="inline-flex cursor-help rounded-full text-ink-muted hover:text-orange-500"><Info className="h-3.5 w-3.5" /></span>
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Weekly cumulative comparison. Actual progress includes approved reports from this and earlier weeks.
                  </p>
                </div>
                <div className="p-5">
                  {loading ? (
                    <div className="flex h-72 items-center justify-center">
                      <div className="flex flex-col items-center gap-2 text-ink-secondary">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand-500" />
                        <span className="text-xs">Loading data...</span>
                      </div>
                    </div>
                  ) : (
                    <SCurveChart
                      key={selectedId || 'empty'}
                      dataRencana={sCurveData.rencana}
                      dataRealisasi={sCurveData.realisasi}
                      labels={sCurveData.labels}
                      reports={laporan}
                      selectedWeek={selectedCurveWeek}
                      onWeekSelect={setSelectedCurveWeek}
                    />
                  )}
                </div>
                {selectedCurveWeek && (
                  <div className="border-t border-line bg-canvas/60 p-4 sm:p-5">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <h4 className="text-section text-ink">
                          Week {selectedCurveWeek} reported work
                        </h4>
                      </div>
                      <p className="text-xs text-ink-secondary">
                        Planned cumulative: {sCurveData.rencana[selectedCurveWeek - 1] ?? 0}% ·
                        {' '}Actual cumulative: {sCurveData.realisasi[selectedCurveWeek - 1] ?? '—'}%
                      </p>
                    </div>
                    {laporan.filter((report) => Number(report.minggu_ke) === selectedCurveWeek).length ? (
                      <div className="mt-3 divide-y divide-line overflow-hidden surface">
                        {laporan
                          .filter((report) => Number(report.minggu_ke) === selectedCurveWeek)
                          .map((report) => (
                            <article
                              key={report.id}
                              className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                            >
                              <div className="min-w-0">
                                <p className="break-words text-sm font-medium text-ink">
                                  <span className="mr-1 font-mono text-xs text-ink-secondary">
                                    {report.kode_pekerjaan}
                                  </span>
                                  {report.nama_pekerjaan}
                                </p>
                                <p className="mt-1 text-xs text-ink-secondary">
                                  {Number(report.realisasi_bobot)}% reported · {report.mandor_nama || 'Foreman'} ·{' '}
                                  {formatDate(report.tgl_laporan)}
                                </p>
                                {report.catatan_pengawas && (
                                  <p className="mt-1 whitespace-pre-wrap break-words text-xs text-ink-secondary">
                                    Supervisor note: {report.catatan_pengawas}
                                  </p>
                                )}
                              </div>
                              <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                                <StatusBadge status={report.status_verifikasi} />
                                {report.foto_bukti && (
                                  <button
                                    type="button"
                                    onClick={() => setLightboxPhoto({
                                      src: report.foto_bukti,
                                      alt: `Week ${report.minggu_ke} · ${report.nama_pekerjaan}`,
                                      subtitle: `Submitted by ${report.mandor_nama || 'Foreman'} on ${formatDate(report.tgl_laporan)} · Status: ${report.status_verifikasi}`
                                    })}
                                    className="text-xs font-medium text-orange-700 underline decoration-orange-100 underline-offset-2 hover:text-orange-700 transition"
                                  >
                                    View evidence
                                  </button>
                                )}
                              </div>
                            </article>
                          ))}
                      </div>
                    ) : (
                      <p className="mt-3 rounded-xl border border-dashed border-line bg-white px-4 py-5 text-center text-sm text-ink-secondary">
                        No reports were submitted for this week.
                      </p>
                    )}
                  </div>
                )}
              </section>

              {/* Cost Estimate items table */}
              <section className="overflow-hidden surface">
                <div className="flex items-center justify-between border-b border-line px-5 py-4">
                  <div>
                    <h3 className="text-section text-ink">Work Items</h3>
                  </div>
                  <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 ring-1 ring-orange-100/70">
                    {loading ? '—' : rabItems.length} items
                  </span>
                </div>
                {loading ? (
                  <p className="px-5 py-10 text-center text-sm text-ink-secondary">Loading...</p>
                ) : rabItems.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-14">
                    <FileText className="h-8 w-8 text-ink-muted" />
                    <p className="text-sm text-ink-secondary">No work items yet for this project.</p>
                  </div>
                ) : (
                  <>
                  <div className="hidden max-h-[380px] overflow-auto md:block">
                    <table className="table-soft w-full min-w-[760px] text-left text-sm">
                      <thead className="sticky top-0 z-[1] bg-canvas text-xs text-ink-secondary shadow-[inset_0_-1px_0_rgba(226,232,240,1)]">
                        <tr>
                          <th className="px-5 py-3 font-medium">Code</th>
                          <th className="px-5 py-3 font-medium">Work Item</th>
                          <th className="px-5 py-3 text-right font-medium">Volume</th>
                          <th className="px-5 py-3 text-right font-medium">Unit Price</th>
                          <th className="px-5 py-3 text-right font-medium">Total Price</th>
                          <th className="px-5 py-3 text-right font-medium">Weight</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {rabItems.map((item) => (
                          <tr
                            key={item.id}
                            tabIndex={0}
                            role="button"
                            onClick={() => setSelectedWorkItemId(item.id)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                setSelectedWorkItemId(item.id);
                              }
                            }}
                            className="cursor-pointer focus:bg-cream focus:outline-none"
                            aria-label={`View reports for ${item.kode_pekerjaan} ${item.nama_pekerjaan}`}
                          >
                            <td className="px-5 py-3 font-mono text-xs text-ink-secondary">{item.kode_pekerjaan}</td>
                            <td className="px-5 py-3 font-medium text-ink">
                              <span className="flex items-center justify-between gap-3">
                                <span>{item.nama_pekerjaan}</span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-ink-secondary" />
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right text-xs tabular-nums text-ink-secondary">
                              {item.volume ? `${item.volume} ${item.satuan || ''}` : '—'}
                            </td>
                            <td className="px-5 py-3 text-right text-xs tabular-nums text-ink-secondary whitespace-nowrap">
                              {formatIDR(item.harga_satuan ?? item.unit_price)}
                            </td>
                            <td className="px-5 py-3 text-right text-xs tabular-nums text-ink whitespace-nowrap">
                              {formatIDR(item.total_harga ?? item.total_price)}
                            </td>
                            <td className="px-5 py-3 text-right tabular-nums">
                              <span className="badge badge-weight tabular-nums">{item.bobot_persen}%</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="sticky bottom-0 bg-canvas text-xs">
                        <tr>
                          <td className="px-5 py-3" />
                          <td className="px-5 py-3 font-semibold text-ink" colSpan={3}>Total</td>
                          <td className="px-5 py-3 text-right font-semibold tabular-nums text-ink whitespace-nowrap">
                            {formatIDR(rabItems.reduce((sum, it) => sum + Number(it.total_harga ?? it.total_price ?? 0), 0))}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold tabular-nums text-orange-700">
                            {rabItems.reduce((sum, it) => sum + Number(it.bobot_persen || 0), 0).toFixed(2)}%
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <div className="divide-y divide-line md:hidden">
                    {rabItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedWorkItemId(item.id)}
                        className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-orange-50/60 focus:bg-orange-50 focus:outline-none"
                        aria-label={`View reports for ${item.kode_pekerjaan} ${item.nama_pekerjaan}`}
                      >
                        <span className="min-w-0">
                          <span className="block font-mono text-[11px] text-ink-secondary">{item.kode_pekerjaan}</span>
                          <span className="mt-1 block break-words text-sm font-medium leading-5 text-ink">
                            {item.nama_pekerjaan}
                          </span>
                          <span className="mt-1 block text-xs text-ink-secondary">
                            {item.volume ? `${item.volume} ${item.satuan || ''} · ` : ''}
                            Weight {Number(item.bobot_persen).toFixed(2)}%
                          </span>
                          <span className="mt-0.5 block text-xs text-ink-secondary">
                            {formatIDR(item.harga_satuan ?? item.unit_price)} / unit · Total {formatIDR(item.total_harga ?? item.total_price)}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-ink-secondary" />
                      </button>
                    ))}
                  </div>
                  </>
                )}
              </section>

              {/* Imported Cost Estimate data with weekly planned weights (W1..Wn) */}
              {!loading && rabItems.length > 0 && (() => {
                const maxWeek = rabItems.reduce(
                  (max, it) => Math.max(max, ...(it.jadwal_mingguan || []).map((s) => Number(s.minggu_ke))),
                  0
                );
                const weeks = Array.from({ length: maxWeek }, (_, i) => i + 1);
                const weekValue = (it, w) => {
                  const found = (it.jadwal_mingguan || []).find((s) => Number(s.minggu_ke) === w);
                  return found ? Number(found.bobot) : 0;
                };
                const weeklyTotals = weeks.map((w) => rabItems.reduce((sum, it) => sum + weekValue(it, w), 0));
                let run = 0;
                const cumulative = weeklyTotals.map((v) => {
                  run += v;
                  return run;
                });
                const fmt = (v) => (v ? Number(v).toFixed(2) : '');
                const downloadCsv = () => {
                  const esc = (v) => {
                    const s = String(v ?? '');
                    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
                  };
                  const header = ['Code', 'Work Item', 'Unit', 'Volume', 'Unit Price (IDR)', 'Total Price (IDR)', 'Weight (%)', ...weeks.map((w) => `W${w}`)];
                  const lines = rabItems.map((it) => [
                    it.kode_pekerjaan,
                    it.nama_pekerjaan,
                    it.satuan,
                    Number(it.volume || 0),
                    Number(it.harga_satuan ?? it.unit_price ?? 0),
                    Number(it.total_harga ?? it.total_price ?? 0),
                    Number(it.bobot_persen || 0),
                    ...weeks.map((w) => fmt(weekValue(it, w))),
                  ]);
                  const csv = [header, ...lines].map((row) => row.map(esc).join(',')).join('\n');
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `${(activeProject?.nama_proyek || 'project').replace(/[^a-z0-9]+/gi, '_')}_cost_estimate.csv`;
                  link.click();
                  URL.revokeObjectURL(url);
                };
                return (
                  <section className="overflow-hidden surface">
                    <div className="flex flex-col gap-2 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-section text-ink">Cost Estimate Data</h3>
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          Imported Cost Estimate with the planned weight (%) of each item per week (W1–W{maxWeek || 1}).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={downloadCsv}
                        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition hover:border-orange-300 hover:text-orange-700"
                      >
                        <FileText className="h-4 w-4" /> Download CSV
                      </button>
                    </div>
                    <div className="max-h-[420px] overflow-auto">
                      <table className="w-max min-w-full text-left text-xs">
                        <thead className="sticky top-0 z-[2] bg-canvas text-ink-secondary shadow-[inset_0_-1px_0_rgba(226,232,240,1)]">
                          <tr>
                            <th className="sticky left-0 z-[3] bg-canvas px-3 py-2.5 font-medium">Code</th>
                            <th className="px-3 py-2.5 font-medium">Work Item</th>
                            <th className="px-3 py-2.5 font-medium">Unit</th>
                            <th className="px-3 py-2.5 text-right font-medium">Volume</th>
                            <th className="px-3 py-2.5 text-right font-medium">Unit Price</th>
                            <th className="px-3 py-2.5 text-right font-medium">Total Price</th>
                            <th className="px-3 py-2.5 text-right font-medium">Weight (%)</th>
                            {weeks.map((w) => (
                              <th key={w} className="px-2.5 py-2.5 text-right font-medium">W{w}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line tabular-nums">
                          {rabItems.map((it) => (
                            <tr key={it.id}>
                              <td className="sticky left-0 z-[1] bg-surface px-3 py-2 font-mono text-ink-secondary">{it.kode_pekerjaan}</td>
                              <td className="whitespace-nowrap px-3 py-2 text-ink">{it.nama_pekerjaan}</td>
                              <td className="px-3 py-2 text-ink-secondary">{it.satuan}</td>
                              <td className="px-3 py-2 text-right text-ink-secondary">{it.volume}</td>
                              <td className="whitespace-nowrap px-3 py-2 text-right text-ink-secondary">{formatIDR(it.harga_satuan ?? it.unit_price)}</td>
                              <td className="whitespace-nowrap px-3 py-2 text-right text-ink">{formatIDR(it.total_harga ?? it.total_price)}</td>
                              <td className="px-3 py-2 text-right font-semibold text-orange-700">{Number(it.bobot_persen || 0).toFixed(2)}</td>
                              {weeks.map((w) => (
                                <td key={w} className="px-2.5 py-2 text-right text-ink">{fmt(weekValue(it, w))}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-canvas tabular-nums">
                          <tr className="border-t border-line">
                            <td className="sticky left-0 z-[1] bg-canvas px-3 py-2" />
                            <td className="whitespace-nowrap px-3 py-2 font-semibold text-ink" colSpan={5}>Planned weekly progress (%)</td>
                            <td className="px-3 py-2 text-right font-semibold text-ink">
                              {rabItems.reduce((sum, it) => sum + Number(it.bobot_persen || 0), 0).toFixed(2)}
                            </td>
                            {weeklyTotals.map((v, i) => (
                              <td key={i} className="px-2.5 py-2 text-right font-semibold text-ink">{fmt(v)}</td>
                            ))}
                          </tr>
                          <tr className="border-t border-line">
                            <td className="sticky left-0 z-[1] bg-canvas px-3 py-2" />
                            <td className="whitespace-nowrap px-3 py-2 font-semibold text-orange-700" colSpan={6}>Planned cumulative (%)</td>
                            {cumulative.map((v, i) => (
                              <td key={i} className="px-2.5 py-2 text-right font-semibold text-orange-700">{Number(v).toFixed(2)}</td>
                            ))}
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </section>
                );
              })()}
            </div>

            {/* Right column: Info proyek + ringkasan laporan */}
            <aside className="space-y-4">
              {/* Info Proyek */}
              <div className="overflow-hidden surface">
                <div className="border-b border-line px-5 py-3">
                  <h3 className="text-section text-ink">Project Info</h3>
                </div>
                <dl className="divide-y divide-line">
                  <InfoRow
                    icon={<FolderKanban className="h-4 w-4" />}
                    label="Project Name"
                    value={activeProject?.nama_proyek}
                  />
                  <InfoRow
                    icon={<MapPin className="h-4 w-4" />}
                    label="Location"
                    value={activeProject?.lokasi}
                  />
                  <InfoRow
                    icon={<Calendar className="h-4 w-4" />}
                    label="Start Date"
                    value={formatDate(activeProject?.tgl_mulai)}
                  />
                  {activeProject?.tgl_selesai && (
                    <InfoRow
                      icon={<Calendar className="h-4 w-4" />}
                      label="End Date"
                      value={formatDate(activeProject?.tgl_selesai)}
                    />
                  )}
                  <InfoRow
                    icon={<Layers className="h-4 w-4" />}
                    label="Cost Estimate Items"
                    value={loading ? '—' : `${rabItems.length} items`}
                  />
                </dl>
              </div>

              {/* Report summary */}
              <div className="overflow-hidden surface">
                <div className="border-b border-line px-4 py-3.5 sm:px-5">
                  <h3 className="text-section text-ink">Report summary</h3>
                </div>
                <div className="divide-y divide-line px-4 sm:px-5">
                  {[
                    { label: 'Pending review', value: pendingCount, tone: 'text-warning-text' },
                    { label: 'Approved', value: approvedCount, tone: 'text-success-text' },
                    { label: 'Rejected', value: rejectedCount, tone: 'text-danger' },
                    { label: 'Total reports', value: laporan.length, tone: 'text-ink' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 py-3">
                      <span className="text-sm text-ink-secondary">{row.label}</span>
                      <span className={`text-sm font-semibold tabular-nums ${row.tone}`}>
                        {loading ? '—' : row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Deviasi indicator */}
              {!loading && (
                <div className="surface p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink-secondary">Schedule variance</p>
                      <p className={`mt-1 text-sm font-semibold ${scheduleTone.value}`}>
                        {delayStatus === 'ahead'
                          ? 'Ahead of schedule'
                          : delayStatus === 'delayed'
                          ? 'Behind schedule'
                          : delayStatus === 'on_track'
                          ? 'On schedule'
                          : 'No progress yet'}
                      </p>
                    </div>
                    <p className={`shrink-0 text-xl font-semibold tabular-nums tracking-tight ${scheduleTone.value}`}>
                      {deviasi != null ? `${deviasi > 0 ? '+' : ''}${deviasi}%` : '—'}
                    </p>
                  </div>
                  <p className="mt-2 border-t border-line pt-2 text-xs leading-5 text-ink-secondary">
                    {deviasi != null
                      ? `Difference between actual progress (${lastRealisasi}%) and planned progress (${plannedAtCutoff}%)${currentWeekNumber ? ` at Week ${currentWeekNumber}` : ''}.`
                      : 'No approved progress reports yet for this project.'}
                  </p>
                </div>
              )}
            </aside>
          </div>}
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <ActionToast
          variant={toast.variant}
          title={toast.title}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Edit Project Modal */}
      {portalReady &&
        projectToEdit &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/40 p-4 backdrop-blur-sm anim-fade"
            onClick={() => {
              if (!savingEdit) setProjectToEdit(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-project-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-dialog border border-line bg-surface shadow-dialog anim-scale"
            >
              <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
                    <Pencil className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 id="edit-project-title" className="text-base font-semibold text-ink">
                      Edit Project Details
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setProjectToEdit(null)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-ink-secondary hover:bg-canvas hover:text-ink-secondary disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEditProject}>
                <div className="space-y-4 px-5 py-4">
                  <div>
                    <label className="field-label">
                      Project Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.nama_proyek}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, nama_proyek: e.target.value }))
                      }
                      placeholder="Enter project name"
                      className="field"
                    />
                  </div>

                  <div>
                    <label className="field-label">
                      Location
                    </label>
                    <input
                      type="text"
                      value={editForm.lokasi}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, lokasi: e.target.value }))
                      }
                      placeholder="Enter project site location"
                      className="field"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="field-label">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={editForm.tgl_mulai}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, tgl_mulai: e.target.value }))
                        }
                        className="field"
                      />
                    </div>
                    <div>
                      <label className="field-label">
                        Target End Date
                      </label>
                      <input
                        type="date"
                        value={editForm.tgl_selesai}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, tgl_selesai: e.target.value }))
                        }
                        className="field"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                        Update Cost Estimate Items (.xlsx)
                        <span tabIndex={0} role="img" aria-label="Re-upload an Excel file to replace work items and weekly planned weights." title="Re-upload an Excel file to replace work items and weekly planned weights." className="inline-flex cursor-help rounded-full text-ink-muted hover:text-orange-500"><Info className="h-3.5 w-3.5" /></span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = projectToEdit.id;
                        setProjectToEdit(null);
                        selectProject(targetId);
                        router.push('/dashboard/management/import-cost-estimate');
                      }}
                      className="btn-secondary shrink-0 px-2.5"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload Excel
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-line bg-canvas px-5 py-3.5">
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => setProjectToEdit(null)}
                    className="btn-secondary px-4 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="btn-primary px-4"
                  >
                    {savingEdit ? (
                      <>
                        <span className="spinner" />
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Project Confirmation Modal */}
      {portalReady &&
        projectToDelete &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/40 p-4 backdrop-blur-sm anim-fade"
            onClick={() => {
              if (!deletingProject) setProjectToDelete(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-project-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-dialog border border-line bg-surface shadow-dialog anim-scale"
            >
              <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
                    <Trash2 className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 id="delete-project-title" className="text-base font-semibold text-ink">
                      Delete project?
                    </h3>
                    <p className="text-xs text-ink-secondary">This action cannot be undone.</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={deletingProject}
                  onClick={() => setProjectToDelete(null)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-ink-secondary hover:bg-canvas hover:text-ink-secondary disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="px-5 py-4">
                <p className="text-sm leading-6 text-ink-secondary">
                  Are you sure you want to permanently delete{' '}
                  <span className="font-semibold text-ink">&ldquo;{projectToDelete.nama_proyek}&rdquo;</span>?
                  All associated Cost Estimate work items, weekly planned schedules, and progress reports will also be deleted.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-line bg-canvas px-5 py-3.5">
                <button
                  type="button"
                  disabled={deletingProject}
                  onClick={() => setProjectToDelete(null)}
                  className="btn-secondary px-4 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingProject}
                  onClick={handleConfirmDeleteProject}
                  className="btn-danger"
                >
                  {deletingProject ? (
                    <>
                      <span className="spinner" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Project
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Image Lightbox Portal */}
      {lightboxPhoto && (
        <ImageLightbox
          src={lightboxPhoto.src}
          alt={lightboxPhoto.alt}
          subtitle={lightboxPhoto.subtitle}
          onClose={() => setLightboxPhoto(null)}
        />
      )}
    </div>
  );
}
