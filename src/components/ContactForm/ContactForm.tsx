import { useId, useRef, useState, type FormEvent } from 'react';
import { BUDGET_RANGES, PROJECT_TYPES } from '@/data/contact';
import { contactApiConfigured, submitContact, type ContactPayload } from '@/lib/contact-api';
import { ArrowIcon } from '@/components/ui/Icons';
import styles from './ContactForm.module.css';

type Field = keyof Omit<ContactPayload, 'website'>;
type Errors = Partial<Record<Field, string>>;
type Status = 'idle' | 'submitting' | 'success' | 'error';

const EMPTY: ContactPayload = {
  name: '',
  email: '',
  company: '',
  projectType: '',
  budget: '',
  message: '',
  website: '',
};

const LIMITS = { name: 100, email: 254, company: 120, message: 3000 } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Client-side validation. The Lambda re-validates everything server-side. */
function validate(values: ContactPayload): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = 'Please add your name.';
  else if (values.name.length > LIMITS.name)
    errors.name = `Keep it under ${LIMITS.name} characters.`;

  if (!values.email.trim()) errors.email = 'Please add your email so I can reply.';
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = 'That email doesn’t look right.';

  if (values.company.length > LIMITS.company)
    errors.company = `Keep it under ${LIMITS.company} characters.`;
  if (!values.projectType) errors.projectType = 'Pick the closest project type.';
  if (!values.budget) errors.budget = 'A rough range is fine.';

  const msg = values.message.trim();
  if (msg.length < 10)
    errors.message = 'Tell me a little about the project (at least 10 characters).';
  else if (msg.length > LIMITS.message)
    errors.message = `Keep it under ${LIMITS.message} characters.`;
  return errors;
}

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  return message ? (
    <p id={id} className={styles.error}>
      {message}
    </p>
  ) : null;
}

export function ContactForm() {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<ContactPayload>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [serverMessage, setServerMessage] = useState('');

  const set =
    (field: keyof ContactPayload) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [field]: e.target.value }));
      if (field in errors) setErrors((prev) => ({ ...prev, [field]: undefined }));
    };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    const firstInvalid = (Object.keys(nextErrors) as Field[])[0];
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setStatus('submitting');
    const result = await submitContact({
      ...values,
      name: values.name.trim(),
      email: values.email.trim(),
      company: values.company.trim(),
      message: values.message.trim(),
    });

    if (result.ok) {
      setStatus('success');
      setValues(EMPTY);
    } else {
      setStatus('error');
      setServerMessage(result.message);
    }
  };

  if (status === 'success') {
    return (
      <div className={styles.success} role="status" aria-live="polite">
        <p className="muted">Message sent</p>
        <p className={styles.successTitle}>Thanks — I’ll reply within a couple of days.</p>
        <button type="button" className="link" onClick={() => setStatus('idle')}>
          Send another message
        </button>
      </div>
    );
  }

  const fieldProps = (field: Field) => ({
    id: `${id}-${field}`,
    name: field,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-${field}-error` : undefined,
    disabled: status === 'submitting',
  });

  return (
    <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={`${id}-name`}>Name</label>
          <input
            {...fieldProps('name')}
            type="text"
            autoComplete="name"
            maxLength={LIMITS.name}
            value={values.name}
            onChange={set('name')}
            required
          />
          <FieldError id={`${id}-name-error`} message={errors.name} />
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-email`}>Email</label>
          <input
            {...fieldProps('email')}
            type="email"
            autoComplete="email"
            maxLength={LIMITS.email}
            value={values.email}
            onChange={set('email')}
            required
          />
          <FieldError id={`${id}-email-error`} message={errors.email} />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-company`}>
          Company <span className={styles.optional}>(optional)</span>
        </label>
        <input
          {...fieldProps('company')}
          type="text"
          autoComplete="organization"
          maxLength={LIMITS.company}
          value={values.company}
          onChange={set('company')}
        />
        <FieldError id={`${id}-company-error`} message={errors.company} />
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={`${id}-projectType`}>Project type</label>
          <select
            {...fieldProps('projectType')}
            value={values.projectType}
            onChange={set('projectType')}
            required
          >
            <option value="">Select…</option>
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <FieldError id={`${id}-projectType-error`} message={errors.projectType} />
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-budget`}>Budget range</label>
          <select {...fieldProps('budget')} value={values.budget} onChange={set('budget')} required>
            <option value="">Select…</option>
            {BUDGET_RANGES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <FieldError id={`${id}-budget-error`} message={errors.budget} />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-message`}>Message</label>
        <textarea
          {...fieldProps('message')}
          rows={6}
          maxLength={LIMITS.message}
          value={values.message}
          onChange={set('message')}
          placeholder="Dates, location, deliverables, references — whatever you have so far."
          required
        />
        <FieldError id={`${id}-message-error`} message={errors.message} />
      </div>

      {/* Honeypot: hidden from people, filled by bots. The API rejects submissions with a value. */}
      <div className={styles.honeypot} aria-hidden="true">
        <label htmlFor={`${id}-website`}>Website</label>
        <input
          id={`${id}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={set('website')}
        />
      </div>

      {status === 'error' && (
        <div className={styles.serverError} role="alert">
          <p>{serverMessage}</p>
          <p>Please try again in a moment.</p>
        </div>
      )}

      {!contactApiConfigured && status !== 'error' && (
        <p className={styles.note}>The form isn’t connected yet — please check back soon.</p>
      )}

      <button
        type="submit"
        className={styles.submit}
        disabled={status === 'submitting'}
        aria-busy={status === 'submitting'}
      >
        <span>{status === 'submitting' ? 'sending…' : 'send message'}</span>
        <ArrowIcon />
      </button>
    </form>
  );
}
