import { type FC, useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  format,
  addDays,
  subDays,
  startOfWeek,
  isToday,
  parseISO,
  getHours,
  getMinutes,
} from 'date-fns';
import {
  Button,
  Input,
  Dialog,
  DialogContent,
  DialogFooter,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/common/ui';
import { TimeEntrySidebar } from '@/components/common/TimeEntrySidebar';
import { Plus, ChevronLeft, ChevronRight, GripVertical, MoreVertical } from 'lucide-react';
import {
  useGetLogEntriesQuery,
  useGetWeekBubbleQuery,
  useGetProjectsQuery,
  useUpdateLogEntryMutation,
  useDeleteLogEntryMutation,
} from '@/store/api/calendarApi';
import { toast } from 'sonner';
import type { LogEntryItemApi, LogEntriesDayApi } from '@/services/api/types';
import { cn } from '@/lib/utils';

const HOURS_START = 6;
const HOURS_END = 22;
const PX_PER_HOUR = 56;
const TOTAL_PX = (HOURS_END - HOURS_START) * PX_PER_HOUR;

const LIST_DRAG_TYPE = 'application/x-time-entry-move';
const CALENDAR_DRAG_TYPE = 'application/x-time-entry-calendar';

function toMinutesFromMidnight(iso: string): number {
  const d = parseISO(iso);
  return getHours(d) * 60 + getMinutes(d);
}

function durationMinutes(startIso: string, endIso: string): number {
  const start = parseISO(startIso);
  const end = parseISO(endIso);
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60));
}

/** Flatten log entries from API days into (dayIndex, entry, projectId, projectName) for the week. */
function flattenEntriesForWeek(
  days: LogEntriesDayApi[],
  weekStart: Date
): { dayIndex: number; entry: LogEntryItemApi; dayStr: string; projectId: string; projectName: string }[] {
  const out: { dayIndex: number; entry: LogEntryItemApi; dayStr: string; projectId: string; projectName: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    const dayStr = format(d, 'yyyy-MM-dd');
    const dayData = days.find((x) => x.day === dayStr);
    if (!dayData) continue;
    for (const project of dayData.projects) {
      for (const entry of project.log_entries) {
        out.push({ dayIndex: i, entry, dayStr, projectId: project.id, projectName: project.name });
      }
    }
  }
  return out;
}

/** Flatten log entries for list view: entry + project + day. */
function flattenEntriesForList(days: LogEntriesDayApi[]): {
  entry: LogEntryItemApi;
  projectId: string;
  projectName: string;
  dayStr: string;
}[] {
  const out: { entry: LogEntryItemApi; projectId: string; projectName: string; dayStr: string }[] = [];
  for (const dayData of days) {
    for (const project of dayData.projects) {
      for (const entry of project.log_entries) {
        out.push({
          entry,
          projectId: project.id,
          projectName: project.name,
          dayStr: dayData.day,
        });
      }
    }
  }
  return out;
}

/** Top offset (px) for a block from 00:00. Scale: PX_PER_HOUR per hour, 0 at HOURS_START. */
function topPx(iso: string): number {
  const min = toMinutesFromMidnight(iso);
  const hours = min / 60;
  return (hours - HOURS_START) * PX_PER_HOUR;
}

/** Height (px) for duration in minutes. */
function heightPx(minutes: number): number {
  return (minutes / 60) * PX_PER_HOUR;
}

type EditEntryShape = {
  id: string;
  project_id: string;
  task_id: string;
  start_time: string;
  end_time: string;
  description: string;
  is_billable: boolean;
};

type DuplicateFromShape = {
  project_id: string;
  task_id: string;
  start_time: string;
  end_time: string;
  description: string;
  is_billable: boolean;
};

export const CalendarPage: FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('week');
  const [viewType, setViewType] = useState<'calendar' | 'list'>('calendar');
  const [filterProjectId, setFilterProjectId] = useState('');
  const [filterTaskId, setFilterTaskId] = useState('');
  const [selectedEditEntry, setSelectedEditEntry] = useState<EditEntryShape | null>(null);
  const [duplicateFrom, setDuplicateFrom] = useState<DuplicateFromShape | null>(null);
  const [entryToDeleteId, setEntryToDeleteId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const dateStr = format(viewDate, 'yyyy-MM-dd');
  const weekStart = startOfWeek(viewDate, { weekStartsOn: 1 });
  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const { data: logEntriesData, isLoading: entriesLoading, refetch: refetchLogEntries } =
    useGetLogEntriesQuery(dateStr);
  const { data: weekBubbleData } = useGetWeekBubbleQuery(dateStr);
  const { data: projects = [] } = useGetProjectsQuery();
  const [updateLogEntry] = useUpdateLogEntryMutation();
  const [deleteLogEntry] = useDeleteLogEntryMutation();
  const [dragOverListTarget, setDragOverListTarget] = useState<{ projectId: string; taskId: string } | null>(null);
  const [resizingEntry, setResizingEntry] = useState<{ entryId: string; startY: number; startTime: string; endTime: string } | null>(null);
  const resizeRef = useRef<{
    entryId: string;
    projectId: string;
    taskId: string;
    startTime: string;
    endTime: string;
    description: string;
    is_billable: boolean;
    startY: number;
  } | null>(null);

  const flatEntries = useMemo(() => {
    if (!logEntriesData?.days) return [];
    return flattenEntriesForWeek(logEntriesData.days, weekStart);
  }, [logEntriesData, weekStart]);

  const listEntries = useMemo(() => {
    if (!logEntriesData?.days) return [];
    let items = flattenEntriesForList(logEntriesData.days);
    if (filterProjectId) items = items.filter((i) => i.projectId === filterProjectId);
    if (filterTaskId) items = items.filter((i) => i.entry.task.id === filterTaskId);
    return items;
  }, [logEntriesData?.days, filterProjectId, filterTaskId]);

  const listGrouped = useMemo(() => {
    const byProject = new Map<string, { projectName: string; byTask: Map<string, { taskName: string; items: typeof listEntries }> }>();
    for (const item of listEntries) {
      if (!byProject.has(item.projectId)) {
        byProject.set(item.projectId, { projectName: item.projectName, byTask: new Map() });
      }
      const proj = byProject.get(item.projectId)!;
      const tid = item.entry.task.id;
      const tname = item.entry.task.name;
      if (!proj.byTask.has(tid)) proj.byTask.set(tid, { taskName: tname, items: [] });
      proj.byTask.get(tid)!.items.push(item);
    }
    return byProject;
  }, [listEntries]);

  const goPrev = () => {
    if (viewMode === 'week') setViewDate((d) => subDays(d, 7));
    else setViewDate((d) => subDays(d, 1));
  };
  const goNext = () => {
    if (viewMode === 'week') setViewDate((d) => addDays(d, 7));
    else setViewDate((d) => addDays(d, 1));
  };
  const goToday = () => setViewDate(new Date());

  const handleSidebarOpenChange = (open: boolean) => {
    if (!open) {
      setSelectedEditEntry(null);
      setDuplicateFrom(null);
    }
    setSidebarOpen(open);
  };

  const handleEditFromList = (item: (typeof listEntries)[0]) => {
    setOpenMenuId(null);
    setSelectedEditEntry({
      id: item.entry.id,
      project_id: item.projectId,
      task_id: item.entry.task.id,
      start_time: item.entry.start_time,
      end_time: item.entry.end_time,
      description: item.entry.description ?? '',
      is_billable: item.entry.is_billable,
    });
    setSidebarOpen(true);
  };

  const handleDuplicateFromList = (item: (typeof listEntries)[0]) => {
    setOpenMenuId(null);
    setDuplicateFrom({
      project_id: item.projectId,
      task_id: item.entry.task.id,
      start_time: item.entry.start_time,
      end_time: item.entry.end_time,
      description: item.entry.description ?? '',
      is_billable: item.entry.is_billable,
    });
    setSidebarOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!entryToDeleteId) return;
    deleteLogEntry(entryToDeleteId)
      .unwrap()
      .then(() => {
        toast.success('Time entry deleted successfully');
        setEntryToDeleteId(null);
        refetchLogEntries();
      })
      .catch(() => toast.error('Failed to delete time entry'));
  };

  const handleListDragStart = useCallback((e: React.DragEvent, item: (typeof listEntries)[0]) => {
    e.dataTransfer.setData(LIST_DRAG_TYPE, JSON.stringify({
      entryId: item.entry.id,
      projectId: item.projectId,
      taskId: item.entry.task.id,
      start_time: item.entry.start_time,
      end_time: item.entry.end_time,
      description: item.entry.description ?? '',
      is_billable: item.entry.is_billable,
    }));
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleListDrop = useCallback((e: React.DragEvent, targetProjectId: string, targetTaskId: string) => {
    e.preventDefault();
    setDragOverListTarget(null);
    const raw = e.dataTransfer.getData(LIST_DRAG_TYPE);
    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as { entryId: string; projectId: string; taskId: string; start_time: string; end_time: string; description: string; is_billable: boolean };
      if (payload.projectId === targetProjectId && payload.taskId === targetTaskId) return;
      updateLogEntry({
        id: payload.entryId,
        body: {
          project_id: targetProjectId,
          task_id: targetTaskId,
          start_time: payload.start_time,
          end_time: payload.end_time,
          description: payload.description,
          is_billable: payload.is_billable,
          mentioned_employees: [],
        },
      })
        .unwrap()
        .then(() => {
          toast.success('Time entry moved');
          refetchLogEntries();
        })
        .catch(() => toast.error('Failed to move time entry'));
    } catch {
      // ignore
    }
  }, [updateLogEntry, refetchLogEntries]);

  const handleCalendarDragStart = useCallback((e: React.DragEvent, item: { entry: LogEntryItemApi; projectId: string }) => {
    e.dataTransfer.setData(CALENDAR_DRAG_TYPE, JSON.stringify({
      entryId: item.entry.id,
      projectId: item.projectId,
      taskId: item.entry.task.id,
      start_time: item.entry.start_time,
      end_time: item.entry.end_time,
      description: item.entry.description ?? '',
      is_billable: item.entry.is_billable,
    }));
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleCalendarDrop = useCallback((e: React.DragEvent, dayStr: string, columnEl: HTMLElement) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData(CALENDAR_DRAG_TYPE);
    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as { entryId: string; projectId: string; taskId: string; start_time: string; end_time: string; description: string; is_billable: boolean };
      const rect = columnEl.getBoundingClientRect();
      const y = Math.max(0, e.clientY - rect.top);
      const minutesFromTop = (y / PX_PER_HOUR) * 60;
      const newStartMinutes = HOURS_START * 60 + minutesFromTop;
      const dur = durationMinutes(payload.start_time, payload.end_time);
      const [yStr, mStr, dStr] = dayStr.split('-');
      const newStart = new Date(Number(yStr), Number(mStr) - 1, Number(dStr), Math.floor(newStartMinutes / 60), newStartMinutes % 60, 0, 0);
      const newEnd = new Date(newStart.getTime() + dur * 60 * 1000);
      const startISO = newStart.toISOString();
      const endISO = newEnd.toISOString();
      updateLogEntry({
        id: payload.entryId,
        body: {
          project_id: payload.projectId,
          task_id: payload.taskId,
          start_time: startISO,
          end_time: endISO,
          description: payload.description,
          is_billable: payload.is_billable,
          mentioned_employees: [],
        },
      })
        .unwrap()
        .then(() => {
          toast.success('Time entry moved');
          refetchLogEntries();
        })
        .catch(() => toast.error('Failed to move time entry'));
    } catch {
      // ignore
    }
  }, [updateLogEntry, refetchLogEntries]);

  const handleResizeStart = useCallback((e: React.MouseEvent, p: { entryId: string; projectId: string; taskId: string; startTime: string; endTime: string; description: string; is_billable: boolean }) => {
    e.preventDefault();
    e.stopPropagation();
    resizeRef.current = { ...p, startY: e.clientY };
    setResizingEntry({ entryId: p.entryId, startY: e.clientY, startTime: p.startTime, endTime: p.endTime });
  }, []);

  const handleResizeEnd = useCallback((clientY: number) => {
    const r = resizeRef.current;
    if (!r) return;
    resizeRef.current = null;
    setResizingEntry(null);
    const deltaPx = clientY - r.startY;
    const deltaMinutes = (deltaPx / PX_PER_HOUR) * 60;
    const endDate = parseISO(r.endTime);
    const newEnd = new Date(endDate.getTime() + deltaMinutes * 60 * 1000);
    if (newEnd.getTime() <= parseISO(r.startTime).getTime()) return;
    updateLogEntry({
      id: r.entryId,
      body: {
        project_id: r.projectId,
        task_id: r.taskId,
        start_time: r.startTime,
        end_time: newEnd.toISOString(),
        description: r.description,
        is_billable: r.is_billable,
        mentioned_employees: [],
      },
    })
      .unwrap()
      .then(() => { toast.success('Time entry updated'); refetchLogEntries(); })
      .catch(() => toast.error('Failed to update time entry'));
  }, [updateLogEntry, refetchLogEntries]);

  useEffect(() => {
    if (!resizingEntry) return;
    const onMouseUp = (e: MouseEvent) => {
      handleResizeEnd(e.clientY);
    };
    window.addEventListener('mouseup', onMouseUp);
    return () => window.removeEventListener('mouseup', onMouseUp);
  }, [resizingEntry, handleResizeEnd]);

  const tasksForFilter = filterProjectId
    ? (projects.find((p) => p.id === filterProjectId)?.tasks ?? []).filter((t) => !t.is_deleted)
    : projects.flatMap((p) => p.tasks).filter((t) => !t.is_deleted);

  return (
    <div className="flex flex-col gap-6">
      {/* Header: title + view switcher + Add Time Entry */}
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-t3_sub_heading_1 text-text-primary">Time Tracker</h2>
        <div className="flex items-center gap-3">
          <div className="flex rounded-md border border-border-primary p-0.5">
            <Button
              type="button"
              variant={viewType === 'calendar' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewType('calendar')}
            >
              Calendar
            </Button>
            <Button
              type="button"
              variant={viewType === 'list' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewType('list')}
            >
              List
            </Button>
          </div>
          <Button onClick={() => { setSelectedEditEntry(null); setDuplicateFrom(null); setSidebarOpen(true); }}>
            <Plus className="h-4 w-4" />
            Add Time Entry
          </Button>
        </div>
      </div>

      {viewType === 'calendar' && (
        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="date"
            value={dateStr}
            onChange={(e) => {
              const v = e.target.value;
              if (v) setViewDate(parseISO(v));
            }}
            className="w-[10.5rem]"
          />
          <div className="flex items-center gap-1 rounded-md border border-border-primary p-1">
            <Button type="button" variant="ghost" size="sm" onClick={goPrev} aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={goNext} aria-label="Next">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={goToday}>
            Today
          </Button>
          <div className="flex rounded-md border border-border-primary p-0.5">
            {(['day', 'week', 'month'] as const).map((mode) => (
              <Button
                key={mode}
                type="button"
                variant={viewMode === mode ? 'secondary' : 'ghost'}
                size="sm"
                className="capitalize"
                onClick={() => setViewMode(mode)}
              >
                {mode}
              </Button>
            ))}
          </div>
          {weekBubbleData && (
            <span className="text-t10_body_2 text-text-secondary">
              Week total: {weekBubbleData.total_clocked_hours.toFixed(1)}h
            </span>
          )}
        </div>
      )}

      {viewType === 'list' && (
        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="date"
            value={dateStr}
            onChange={(e) => {
              const v = e.target.value;
              if (v) setViewDate(parseISO(v));
            }}
            className="w-[10.5rem]"
          />
          <span className="text-t10_body_2 text-text-tertiary">Filter by project / task (week of date)</span>
          <Select value={filterProjectId || 'all'} onValueChange={(v) => { setFilterProjectId(v === 'all' ? '' : v); setFilterTaskId(''); }}>
            <SelectTrigger className="w-[12rem]">
              <SelectValue placeholder="All projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All projects</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.project_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterTaskId || 'all'} onValueChange={(v) => setFilterTaskId(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-[12rem]">
              <SelectValue placeholder="All tasks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tasks</SelectItem>
              {tasksForFilter.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.task_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Main: unassigned + calendar grid (calendar) OR list (list) */}
      <div className="flex gap-4">
        {viewType === 'calendar' && (
          <>
            <aside className="w-52 shrink-0 rounded-lg border border-border-primary bg-background-secondary p-3">
              <h3 className="text-t10_body_2 font-medium text-text-primary">Unassigned</h3>
              <p className="mt-1 text-t12_body_4 text-text-tertiary">
                Unassigned or unscheduled items appear here. Drag onto calendar is in the drag-and-drop story.
              </p>
              <ul className="mt-2 space-y-1">
                <li className="flex items-center gap-2 rounded border border-dashed border-border-secondary py-2 pl-2 pr-2 text-t12_body_4 text-text-tertiary">
                  <GripVertical className="h-4 w-4 shrink-0" aria-hidden />
                  <span>No unassigned items</span>
                </li>
              </ul>
            </aside>

            {/* Week grid (when viewMode is week) */}
            <div className="min-w-0 flex-1 rounded-lg border border-border-primary bg-background-primary">
          {viewMode === 'week' && (
            <>
              {/* Day headers */}
              <div
                className="grid border-b border-border-primary"
                style={{
                  gridTemplateColumns: `3rem repeat(7, minmax(0, 1fr))`,
                }}
              >
                <div className="border-r border-border-primary p-2" />
                {weekDates.map((d) => (
                  <div
                    key={d.toISOString()}
                    className={cn(
                      'p-2 text-center text-t10_body_2',
                      isToday(d)
                        ? 'bg-background-brand font-medium text-text-brand'
                        : 'text-text-secondary'
                    )}
                  >
                    <div>{format(d, 'EEE')}</div>
                    <div className="text-t12_body_4">{format(d, 'd MMM')}</div>
                  </div>
                ))}
              </div>
              {/* Time axis + day columns: single grid so columns align */}
              <div
                className="grid overflow-x-auto"
                style={{
                  gridTemplateColumns: `3rem repeat(7, minmax(6rem, 1fr))`,
                  gridTemplateRows: `repeat(${HOURS_END - HOURS_START}, ${PX_PER_HOUR}px)`,
                }}
              >
                {/* Time labels (first column) */}
                {Array.from(
                  { length: HOURS_END - HOURS_START },
                  (_, i) => HOURS_START + i
                ).map((h, i) => (
                  <div
                    key={h}
                    className="border-r border-border-primary pr-2 text-right text-t12_body_4 text-text-tertiary"
                    style={{ gridRow: i + 1, gridColumn: 1 }}
                  >
                    {format(new Date(2000, 0, 1, h), 'ha')}
                  </div>
                ))}
                {/* Day columns (2–8) with blocks */}
                {weekDates.map((d, colIndex) => (
                  <div
                    key={d.toISOString()}
                    className={cn(
                      'relative border-r border-border-primary last:border-r-0',
                      isToday(d) && 'bg-background-brand/30'
                    )}
                    style={{
                      gridColumn: colIndex + 2,
                      gridRow: `1 / -1`,
                    }}
                    onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                    onDrop={(e) => handleCalendarDrop(e, format(d, 'yyyy-MM-dd'), e.currentTarget)}
                  >
                    {flatEntries
                      .filter((x) => x.dayIndex === colIndex)
                      .map(({ entry, projectId, projectName: _pn }) => {
                        const startMin = toMinutesFromMidnight(
                          entry.start_time
                        );
                        const endMin = toMinutesFromMidnight(entry.end_time);
                        const dur = durationMinutes(
                          entry.start_time,
                          entry.end_time
                        );
                        const top = topPx(entry.start_time);
                        const height = heightPx(dur);
                        if (
                          startMin < HOURS_START * 60 ||
                          endMin > HOURS_END * 60
                        )
                          return null;
                        return (
                          <div
                            key={entry.id}
                            role="button"
                            tabIndex={0}
                            draggable
                            onDragStart={(e) => handleCalendarDragStart(e, { entry, projectId })}
                            className="absolute left-1 right-1 cursor-grab active:cursor-grabbing overflow-hidden rounded border border-border-secondary bg-background-secondary py-1 px-2 shadow-elevation100 hover:ring-2 hover:ring-focusRing-primary"
                            style={{
                              top: `${Math.max(0, top)}px`,
                              height: `${Math.min(height, TOTAL_PX - Math.max(0, top))}px`,
                              minHeight: '20px',
                            }}
                            title={`${entry.description || '—'} · ${entry.task.name}`}
                            onClick={() => {
                              setSelectedEditEntry({
                                id: entry.id,
                                project_id: projectId,
                                task_id: entry.task.id,
                                start_time: entry.start_time,
                                end_time: entry.end_time,
                                description: entry.description ?? '',
                                is_billable: entry.is_billable,
                              });
                              setSidebarOpen(true);
                            }}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEditEntry({ id: entry.id, project_id: projectId, task_id: entry.task.id, start_time: entry.start_time, end_time: entry.end_time, description: entry.description ?? '', is_billable: entry.is_billable }); setSidebarOpen(true); } }}
                          >
                            <div className="flex items-start gap-1 h-full">
                              <GripVertical
                                className="h-3.5 w-3.5 shrink-0 cursor-grab text-text-tertiary"
                                aria-hidden
                              />
                              <div className="min-w-0 flex-1 truncate text-t12_body_4">
                                <span className="font-medium text-text-primary">
                                  {entry.task.name}
                                </span>
                                {entry.description && (
                                  <span className="text-text-secondary">
                                    {' · '}
                                    {entry.description}
                                  </span>
                                )}
                                <span className="block text-text-tertiary">
                                  {(dur / 60).toFixed(1)}h
                                </span>
                              </div>
                            </div>
                            <div
                              className="absolute bottom-0 left-0 right-0 h-1.5 cursor-n-resize bg-border-secondary hover:bg-text-brand rounded-b"
                              aria-label="Resize"
                              onMouseDown={(e) => handleResizeStart(e, {
                                entryId: entry.id,
                                projectId,
                                taskId: entry.task.id,
                                startTime: entry.start_time,
                                endTime: entry.end_time,
                                description: entry.description ?? '',
                                is_billable: entry.is_billable,
                              })}
                            />
                          </div>
                        );
                      })}
                  </div>
                ))}
              </div>
            </>
          )}
          {viewMode === 'day' && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-t10_body_2 text-text-secondary">
                Day view: single day column (same grid, 1 column). Not expanded in this story.
              </p>
            </div>
          )}
          {viewMode === 'month' && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-t10_body_2 text-text-secondary">
                Month view: placeholder for future implementation.
              </p>
            </div>
          )}
            </div>
          </>
        )}

        {viewType === 'list' && (
          <div className="min-w-0 flex-1 rounded-lg border border-border-primary bg-background-primary p-4">
            {entriesLoading ? (
              <p className="text-t10_body_2 text-text-tertiary">Loading entries…</p>
            ) : listGrouped.size === 0 ? (
              <p className="text-t10_body_2 text-text-tertiary">No time entries for this week.</p>
            ) : (
              <div className="space-y-6">
                {Array.from(listGrouped.entries()).map(([projectId, proj]) => (
                  <div key={projectId}>
                    <h3 className="text-t10_body_2 font-medium text-text-primary mb-2">{proj.projectName}</h3>
                    <div className="space-y-2">
                      {Array.from(proj.byTask.entries()).map(([taskId, taskGroup]) => (
                        <div
                          key={taskId}
                          className={cn(
                            'rounded-md border-2 border-dashed p-2 transition-colors',
                            dragOverListTarget?.projectId === projectId && dragOverListTarget?.taskId === taskId
                              ? 'border-text-brand bg-background-brand'
                              : 'border-transparent'
                          )}
                          onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDragOverListTarget({ projectId, taskId }); }}
                          onDragLeave={() => setDragOverListTarget((t) => (t?.projectId === projectId && t?.taskId === taskId ? null : t))}
                          onDrop={(e) => handleListDrop(e, projectId, taskId)}
                        >
                          <h4 className="text-t12_body_4 text-text-tertiary mb-1 pl-2">{taskGroup.taskName}</h4>
                          <ul className="space-y-1">
                            {taskGroup.items.map((item) => {
                              const dur = durationMinutes(item.entry.start_time, item.entry.end_time);
                              const hours = (dur / 60).toFixed(1);
                              const isMenuOpen = openMenuId === item.entry.id;
                              return (
                                <li
                                  key={item.entry.id}
                                  draggable
                                  onDragStart={(e) => handleListDragStart(e, item)}
                                  className="flex items-center gap-3 rounded-md border border-border-primary bg-background-secondary px-3 py-2 text-t10_body_2 cursor-grab active:cursor-grabbing"
                                >
                                  <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-text-tertiary" aria-hidden />
                                  <span className="w-32 shrink-0 text-text-primary">{item.projectName}</span>
                                  <span className="w-40 shrink-0 text-text-primary">{item.entry.task.name}</span>
                                  <span className="w-24 shrink-0 text-text-secondary">{format(parseISO(item.dayStr), 'd MMM yyyy')}</span>
                                  <span className="w-28 shrink-0 text-text-secondary">
                                    {format(parseISO(item.entry.start_time), 'HH:mm')} – {format(parseISO(item.entry.end_time), 'HH:mm')}
                                  </span>
                                  <span className="w-14 shrink-0 text-text-secondary">{hours}h</span>
                                  <span className="w-16 shrink-0">{item.entry.is_billable ? 'Billable' : '—'}</span>
                                  <span className="w-12 shrink-0 text-text-tertiary">—</span>
                                  <div className="relative ml-auto">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      aria-label="Actions"
                                      onClick={() => setOpenMenuId(isMenuOpen ? null : item.entry.id)}
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                    {isMenuOpen && (
                                      <>
                                        <div className="fixed inset-0 z-40" aria-hidden onClick={() => setOpenMenuId(null)} />
                                        <div className="absolute right-0 top-full z-50 mt-1 w-40 rounded-md border border-border-primary bg-background-primary py-1 shadow-elevation400">
                                          <button
                                            type="button"
                                            className="w-full px-3 py-1.5 text-left text-t10_body_2 hover:bg-background-secondary"
                                            onClick={() => handleEditFromList(item)}
                                          >
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            className="w-full px-3 py-1.5 text-left text-t10_body_2 hover:bg-background-secondary"
                                            onClick={() => handleDuplicateFromList(item)}
                                          >
                                            Duplicate
                                          </button>
                                          <button
                                            type="button"
                                            className="w-full px-3 py-1.5 text-left text-t10_body_2 text-text-alerts-error hover:bg-background-secondary"
                                            onClick={() => { setOpenMenuId(null); setEntryToDeleteId(item.entry.id); }}
                                          >
                                            Delete
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {viewType === 'calendar' && entriesLoading && (
        <p className="text-t10_body_2 text-text-tertiary">Loading entries…</p>
      )}

      <TimeEntrySidebar
        open={sidebarOpen}
        onOpenChange={handleSidebarOpenChange}
        mode={selectedEditEntry ? 'edit' : 'add'}
        editEntry={selectedEditEntry ?? undefined}
        duplicateFrom={duplicateFrom ?? undefined}
        onSuccess={() => refetchLogEntries()}
      />

      <Dialog open={entryToDeleteId !== null} onOpenChange={(open) => !open && setEntryToDeleteId(null)}>
        <DialogContent title="Confirm deletion">
          <p className="text-t10_body_2 text-text-secondary">
            Are you sure you want to delete this time entry?
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEntryToDeleteId(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
