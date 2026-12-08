import { type FormEvent, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { type FormDefinition, type FormField } from '../../../src/schema/form-schema.js';

interface PreviewFormProps {
  definition: FormDefinition;
}

type FieldErrors = Record<string, string>;

function stringValue(data: FormData, field: FormField): string {
  return String(data.get(field.id) ?? '').trim();
}

function validateField(data: FormData, field: FormField): string | undefined {
  const value = stringValue(data, field);

  if (field.required && field.domainType === 'checkbox' && !data.has(field.id)) {
    return `${field.label} é obrigatório.`;
  }
  if (field.required && field.domainType !== 'checkbox' && value.length === 0) {
    return `${field.label} é obrigatório.`;
  }
  if (!value && !field.required) return undefined;

  if (field.domainType === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Informe um endereço de e-mail válido.';
  }
  if (field.domainType === 'cpf' && value.replace(/\D/g, '').length !== 11) {
    return 'O CPF deve conter 11 números.';
  }
  if (field.domainType === 'cnpj' && value.replace(/\D/g, '').length !== 14) {
    return 'O CNPJ deve conter 14 números.';
  }
  if (field.domainType === 'numero') {
    const number = Number(value);
    if (!Number.isFinite(number)) return `${field.label} deve ser um número.`;
    if (field.min !== undefined && number < field.min) return `O valor mínimo é ${field.min}.`;
    if (field.max !== undefined && number > field.max) return `O valor máximo é ${field.max}.`;
  }
  if (field.minLength !== undefined && value.length < field.minLength) {
    return `Use pelo menos ${field.minLength} caracteres.`;
  }
  if (field.maxLength !== undefined && value.length > field.maxLength) {
    return `Use no máximo ${field.maxLength} caracteres.`;
  }

  return undefined;
}

function FieldControl({ field, error }: { field: FormField; error?: string }) {
  const controlId = `preview-${field.id}`;
  const helpId = field.helpText ? `${controlId}-help` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined;
  const common = {
    id: controlId,
    name: field.id,
    'aria-required': field.required,
    'aria-invalid': Boolean(error),
    'aria-describedby': describedBy,
  };

  return (
    <div className="preview-field mb-5">
      {field.domainType === 'checkbox' ? (
        <div className="checkbox-row flex items-start gap-2.5">
          <input
            className="mt-px size-[18px] shrink-0 accent-[#1b7460]"
            {...common}
            type="checkbox"
            defaultChecked={Boolean(field.defaultValue)}
          />
          <label className="m-0 leading-relaxed" htmlFor={controlId}>
            {field.label} {field.required && <span aria-hidden="true">*</span>}
          </label>
        </div>
      ) : (
        <>
          <label className="mb-2 block text-[13px] font-bold text-[#28332e]" htmlFor={controlId}>
            {field.label} {field.required && <span aria-hidden="true">*</span>}
          </label>
          {field.helpText && (
            <p className="field-help -mt-1 mb-2 text-xs leading-relaxed text-[#68716c]" id={helpId}>
              {field.helpText}
            </p>
          )}
          {field.domainType === 'textarea' ? (
            <textarea
              className="min-h-24 w-full rounded-[5px] border border-[#aeb6b1] bg-white px-3 py-2.5 text-[15px] text-[#202522] shadow-sm focus:border-[#1b7460] focus:outline-2 focus:outline-offset-1 focus:outline-[#1b7460] aria-invalid:border-[#b43d34] aria-invalid:outline aria-invalid:outline-[#b43d34]"
              {...common}
              defaultValue={String(field.defaultValue ?? '')}
              placeholder={field.placeholder}
              minLength={field.minLength}
              maxLength={field.maxLength}
            />
          ) : field.domainType === 'selecao' ? (
            <select
              className="min-h-[42px] w-full rounded-[5px] border border-[#aeb6b1] bg-white px-3 py-2.5 text-[15px] text-[#202522] shadow-sm focus:border-[#1b7460] focus:outline-2 focus:outline-offset-1 focus:outline-[#1b7460] aria-invalid:border-[#b43d34] aria-invalid:outline aria-invalid:outline-[#b43d34]"
              {...common}
              defaultValue={String(field.defaultValue ?? '')}
            >
              <option value="">Selecione</option>
              {field.options?.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="min-h-[42px] w-full rounded-[5px] border border-[#aeb6b1] bg-white px-3 py-2.5 text-[15px] text-[#202522] shadow-sm focus:border-[#1b7460] focus:outline-2 focus:outline-offset-1 focus:outline-[#1b7460] aria-invalid:border-[#b43d34] aria-invalid:outline aria-invalid:outline-[#b43d34]"
              {...common}
              type={field.htmlType}
              defaultValue={String(field.defaultValue ?? '')}
              placeholder={field.placeholder}
              min={field.min}
              max={field.max}
              minLength={field.minLength}
              maxLength={field.maxLength}
            />
          )}
        </>
      )}
      {error && (
        <p
          className="field-error mt-1.5 mb-0 text-xs leading-relaxed font-semibold text-[#a1322b]"
          id={errorId}
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function PreviewForm({ definition }: PreviewFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextErrors = Object.fromEntries(
      definition.fields
        .map((field) => [field.id, validateField(data, field)] as const)
        .filter((entry): entry is readonly [string, string] => Boolean(entry[1])),
    );

    setErrors(nextErrors);
    setSubmitted(Object.keys(nextErrors).length === 0);

    const firstError = definition.fields.find((field) => nextErrors[field.id]);
    if (firstError) {
      requestAnimationFrame(() => document.getElementById(`preview-${firstError.id}`)?.focus());
    }
  }

  return (
    <form
      className="preview-form mx-auto max-w-[620px]"
      onSubmit={handleSubmit}
      noValidate
      aria-label={definition.name}
    >
      <header className="form-heading mb-6 border-b border-[#dfe3e0] pb-5">
        <h1 className="m-0 text-2xl leading-tight font-bold text-[#18231e] max-sm:text-[21px]">
          {definition.name}
        </h1>
        {definition.description && (
          <p className="mt-2 mb-0 text-[13px] leading-relaxed text-[#5c6761]">
            {definition.description}
          </p>
        )}
      </header>

      {Object.keys(errors).length > 0 && (
        <section
          className="error-summary mb-[22px] border-l-4 border-[#b43d34] bg-[#fff2ef] px-4 py-3.5 text-[#792a24]"
          role="alert"
          aria-labelledby="error-summary-title"
        >
          <h2 className="mt-0 mb-2 text-sm font-bold" id="error-summary-title">
            Revise os campos indicados
          </h2>
          <ul className="m-0 pl-5 text-xs">
            {definition.fields.map(
              (field) =>
                errors[field.id] && (
                  <li key={field.id}>
                    <a className="text-inherit underline" href={`#preview-${field.id}`}>
                      {errors[field.id]}
                    </a>
                  </li>
                ),
            )}
          </ul>
        </section>
      )}

      <div className="form-fields">
        {definition.fields.map((field) => (
          <FieldControl key={field.id} field={field} error={errors[field.id]} />
        ))}
      </div>

      <button
        className="submit-button mt-1 min-h-[42px] rounded-[5px] border border-[#105443] bg-[#176b58] px-[18px] py-2.5 font-bold text-white hover:bg-[#105b49] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#e6a147]"
        type="submit"
      >
        {definition.submitButton.text}
      </button>

      {submitted && (
        <p
          className="submit-success mt-4 mb-0 flex items-center gap-2 text-[13px] font-semibold text-[#17644e]"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" size={18} /> Formulário validado com sucesso.
        </p>
      )}
    </form>
  );
}
