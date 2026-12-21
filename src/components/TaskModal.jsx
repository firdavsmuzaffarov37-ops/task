import { Pencil, Plus } from 'lucide-react';
import Modal from './Modal';
import TaskForm from './TaskForm';
import { useTasks } from '../context/TaskContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from './Toast';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Modal for quick-adding a new task or editing an existing one. */
export default function TaskModal({ open, onClose, task = null }) {
  const { addTask, updateTask } = useTasks();
  const { t } = useLanguage();
  const { toast } = useToast();
  const editing = Boolean(task);

  const handleSubmit = async (values) => {
    await wait(300);
    if (editing) {
      updateTask(task.id, values);
      toast(t('toasts.taskUpdated'), 'success', { title: t('toasts.taskUpdatedTitle') });
    } else {
      addTask(values);
      toast(t('toasts.taskCreated', { title: values.title.trim() }), 'success', { title: t('toasts.taskCreatedTitle') });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? t('form.editTaskTitle') : t('form.quickAddTitle')}
      description={editing ? t('form.editTaskDesc') : t('form.quickAddDesc')}
    >
      {open && (
        <TaskForm
          key={task?.id || 'new'}
          initialValues={task || undefined}
          onSubmit={handleSubmit}
          onCancel={onClose}
          submitLabel={editing ? t('form.saveChanges') : t('form.createTask')}
          submitIcon={editing ? Pencil : Plus}
        />
      )}
    </Modal>
  );
}
