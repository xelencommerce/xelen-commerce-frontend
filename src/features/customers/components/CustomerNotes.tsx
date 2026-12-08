import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/features/auth';
import { useCustomers } from '../lib/customer-context';
import { customerDate } from '../lib/customer-data';
import { CustomerButton } from './CustomerUi';
const noteSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Enter a note.')
    .max(2000, 'Use 2,000 characters or fewer.'),
});
function AddNote({
  customerId,
  onClose,
  onAdded,
}: {
  customerId: string;
  onClose: () => void;
  onAdded: () => void;
}) {
  const { user } = useAuth(),
    { addNote } = useCustomers();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof noteSchema>>({
    resolver: zodResolver(noteSchema),
  });
  return (
    <Modal
      title="Add Note"
      description="This sample note is kept for this visit only."
      onClose={onClose}
      className="customer-note-modal"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit((values) => {
            addNote(customerId, {
              id: crypto.randomUUID(),
              text: values.text,
              author: user!.email,
              date: new Date().toISOString().slice(0, 10),
            });
            onAdded();
            onClose();
          })(event);
        }}
      >
        <label>
          Note
          <textarea
            {...register('text')}
            rows={6}
            maxLength={2000}
            aria-invalid={Boolean(errors.text)}
            aria-describedby={errors.text ? 'customer-note-error' : undefined}
          />
        </label>
        {errors.text && (
          <p id="customer-note-error" role="alert" className="customer-error">
            {errors.text.message}
          </p>
        )}
        <footer>
          <CustomerButton onClick={onClose}>Cancel</CustomerButton>
          <CustomerButton type="submit" variant="primary">
            Add Note
          </CustomerButton>
        </footer>
      </form>
    </Modal>
  );
}
export function CustomerNotes({
  customerId,
  readOnly = false,
}: {
  customerId: string;
  readOnly?: boolean;
}) {
  const { notes } = useCustomers();
  const [open, setOpen] = useState(false),
    [added, setAdded] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <section className="customer-profile-card customer-notes">
      <h2>Recent Notes</h2>
      {(notes[customerId] ?? []).map((note) => (
        <article key={note.id}>
          <p>{note.text}</p>
          <footer>
            <span>Added by {note.author}</span>
            <time dateTime={note.date}>{customerDate(note.date)}</time>
          </footer>
        </article>
      ))}
      {!notes[customerId]?.length && (
        <p className="customer-muted">No notes yet.</p>
      )}
      <CustomerButton disabled={readOnly} onClick={() => setOpen(true)}>
        <Plus size={22} />
        Add Note
      </CustomerButton>
      {added && (
        <p className="customer-sample-help" role="status">
          Sample note added for this visit.
        </p>
      )}
      {open && (
        <AddNote
          customerId={customerId}
          onClose={close}
          onAdded={() => setAdded(true)}
        />
      )}
    </section>
  );
}
