import { type FC, useState } from 'react';
import { Button } from '@/components/common/ui/button';
import { TimeEntryFormModal } from '@/components/common/TimeEntryFormModal';
import { Plus } from 'lucide-react';

export const CalendarPage: FC = () => {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-t3_sub_heading_1 text-text-primary">Calendar</h2>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Time Entry
        </Button>
      </div>

      <div className="rounded-lg border border-border-primary bg-background-secondary p-12 text-center">
        <p className="text-t10_body_2 text-text-secondary">No time entries yet</p>
        <p className="mt-1 text-t12_body_4 text-text-tertiary">
          Add your first time entry to get started
        </p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => setModalOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add your first time entry
        </Button>
      </div>

      <TimeEntryFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        mode="add"
      />
    </div>
  );
};
