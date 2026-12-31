import { useEffect, useId, useRef, useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import closeIcon from '@/assets/icons/add-merchant/close.svg';
import stepCheck from '@/assets/icons/add-merchant/step-check.svg';
import { AddMerchantSelect } from './AddMerchantSelect';
import {
  invitationCountries,
  invitationIndustries,
  invitationPlans,
} from '../../data/merchant-invitation';
import {
  merchantBusinessSchema,
  merchantContactSchema,
} from '../../schemas/merchant-invitation';
import { merchantInvitationGateway } from '../../services/merchant-invitation';
import {
  emptyMerchantInvitation,
  MerchantEmailConflict,
  type MerchantInvitationDraft,
  type MerchantInvitationGateway,
} from '../../types/merchant-invitation';
import '../../styles/add-merchant.css';

const stepNames = ['Business details', 'Primary contact', 'Subscription plan'];

export function AddMerchantDialog({
  onClose,
  onInvited,
  gateway = merchantInvitationGateway,
}: {
  onClose: () => void;
  onInvited: (draft: MerchantInvitationDraft, id: string) => void;
  gateway?: MerchantInvitationGateway;
}) {
  const [draft, setDraft] = useState({ ...emptyMerchantInvitation });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const request = useRef<AbortController | null>(null);
  const id = useId();
  useEffect(() => () => request.current?.abort(), []);
  const businessValid = merchantBusinessSchema.safeParse(draft).success;
  const contactValid = merchantContactSchema.safeParse(draft).success;
  const enabled =
    (step === 0
      ? businessValid
      : step === 1
        ? contactValid && !errors.email
        : Boolean(draft.plan)) && !pending;

  function update<Key extends keyof MerchantInvitationDraft>(
    key: Key,
    value: MerchantInvitationDraft[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      if (key === 'phoneCountry') delete next.phone;
      return next;
    });
    setFailure('');
  }
  function validateField(key: keyof MerchantInvitationDraft) {
    const result = (
      step === 0 ? merchantBusinessSchema : merchantContactSchema
    ).safeParse(draft);
    const issue = result.success
      ? undefined
      : result.error.issues.find((i) => i.path[0] === key);
    if (issue) setErrors((current) => ({ ...current, [key]: issue.message }));
  }
  async function advance() {
    if (!enabled) return;
    setFailure('');
    if (step === 0) {
      setDraft((d) => ({ ...d, businessName: d.businessName.trim() }));
      setStep(1);
      return;
    }
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setPending(true);
    try {
      const normalized = {
        ...draft,
        fullName: draft.fullName.trim(),
        email: draft.email.trim().toLowerCase(),
        phone: draft.phone.trim(),
      };
      if (step === 1) {
        if (await gateway.checkEmail(normalized.email, controller.signal)) {
          if (!controller.signal.aborted)
            setErrors({ email: 'A merchant with this email already exists.' });
        } else if (!controller.signal.aborted) {
          setDraft(normalized);
          setStep(2);
        }
      } else {
        const result = await gateway.send(normalized, controller.signal);
        if (!controller.signal.aborted) onInvited(normalized, result.id);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        if (error instanceof MerchantEmailConflict) {
          setStep(1);
          setErrors({ email: error.message });
        } else
          setFailure(
            'Invitations are currently unavailable. Please try again later.',
          );
      }
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }
  const input = (
    key: 'businessName' | 'fullName' | 'email',
    label: string,
    placeholder: string,
    autoComplete: string,
  ) => (
    <div className="am-field">
      <label htmlFor={`${id}-${key}`}>{label}</label>
      <input
        id={`${id}-${key}`}
        value={draft[key]}
        placeholder={placeholder}
        autoComplete={autoComplete}
        type={key === 'email' ? 'email' : 'text'}
        maxLength={key === 'email' ? 254 : 200}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${id}-${key}-error` : undefined}
        disabled={pending}
        onChange={(e) => update(key, e.target.value)}
        onBlur={() => validateField(key)}
      />
      {errors[key] && (
        <p className="am-error" role="alert" id={`${id}-${key}-error`}>
          {errors[key]}
        </p>
      )}
    </div>
  );
  return (
    <Modal
      title="Add Merchant"
      onClose={onClose}
      className="am-modal"
      initialFocus="dialog"
      closeIcon={<img src={closeIcon} alt="" />}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void advance();
        }}
        aria-busy={pending}
      >
        <ol className="am-stepper" aria-label="Add Merchant steps">
          {stepNames.map((name, index) => (
            <li
              key={name}
              data-state={
                index < step
                  ? 'complete'
                  : index === step
                    ? 'current'
                    : 'upcoming'
              }
              aria-current={index === step ? 'step' : undefined}
            >
              <div className="am-step-track">
                <span className="am-step-marker">
                  {index < step ? (
                    <img src={stepCheck} alt="Completed" />
                  ) : (
                    index + 1
                  )}
                </span>
                {index < 2 && <span className="am-step-connector" />}
              </div>
              <span>{name}</span>
            </li>
          ))}
        </ol>
        <p className="sr-only" aria-live="polite">
          Step {step + 1} of 3: {stepNames[step]}
        </p>
        {step === 0 && (
          <div className="am-fields">
            {input(
              'businessName',
              'Business name',
              'Enter the business name',
              'organization',
            )}
            <AddMerchantSelect
              label="Industry"
              value={draft.industry}
              options={invitationIndustries.map((label) => ({
                value: label,
                label,
              }))}
              placeholder="Select the industry"
              onChange={(v) => update('industry', v)}
            />
            <AddMerchantSelect
              label="Country"
              value={draft.country}
              options={invitationCountries}
              placeholder="Select a country"
              help="Decides which Super Admins can see this merchant."
              onChange={(v) => update('country', v)}
            />
          </div>
        )}
        {step === 1 && (
          <div className="am-fields">
            {input('fullName', 'Full name', 'Enter the full name', 'name')}
            {input('email', 'Email', 'Enter the email', 'email')}
            <div className="am-field">
              <label htmlFor={`${id}-phone`}>Phone number</label>
              <div className="am-phone" data-invalid={Boolean(errors.phone)}>
                <AddMerchantSelect
                  compact
                  label="Phone country"
                  disabled={pending}
                  value={draft.phoneCountry}
                  options={invitationCountries.map((c) => ({
                    value: c.value,
                    label: c.short,
                  }))}
                  onChange={(v) =>
                    update(
                      'phoneCountry',
                      v as MerchantInvitationDraft['phoneCountry'],
                    )
                  }
                />
                <input
                  id={`${id}-phone`}
                  type="tel"
                  autoComplete="tel"
                  placeholder="Enter the phone number"
                  value={draft.phone}
                  disabled={pending}
                  maxLength={40}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={
                    errors.phone ? `${id}-phone-error` : undefined
                  }
                  onChange={(e) => update('phone', e.target.value)}
                  onBlur={() => validateField('phone')}
                />
              </div>
              {errors.phone && (
                <p className="am-error" id={`${id}-phone-error`} role="alert">
                  {errors.phone}
                </p>
              )}
            </div>
          </div>
        )}
        {step === 2 && (
          <fieldset className="am-plans">
            <legend className="sr-only">Subscription plan</legend>
            {invitationPlans.map((plan) => (
              <label
                key={plan.id}
                className="am-plan"
                data-selected={draft.plan === plan.id}
              >
                <input
                  type="radio"
                  name={`${id}-plan`}
                  value={plan.id}
                  checked={draft.plan === plan.id}
                  onChange={() => update('plan', plan.id)}
                  disabled={pending}
                />
                <span className="am-plan-content">
                  <span className="am-plan-top">
                    <strong>{plan.label}</strong>
                    <span>{plan.price}</span>
                  </span>
                  <small>{plan.features} features</small>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {failure && (
          <p className="am-error" role="alert">
            {failure}
          </p>
        )}
        <footer className="am-footer">
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => {
              if (step === 0) onClose();
              else {
                setStep((v) => v - 1);
                setErrors({});
                setFailure('');
              }
            }}
          >
            {step === 0 ? 'Cancel' : 'Back'}
          </Button>
          <Button type="submit" disabled={!enabled} loading={pending}>
            {step === 2 ? 'Send Invitation' : 'Continue'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
