import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { ApiError } from '../../shared/api/apiClient';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { TextArea } from '../../ui/TextArea';
import { TextField } from '../../ui/TextField';
import { formatCoursePrice } from '../catalogue/catalogueFormat';
import {
  describeRequestError,
  fieldFromErrorCode,
  type CourseFormField,
  type RequestErrorCopy,
} from './instructorErrors';
import { formatPriceInput, parsePriceToMinorUnits } from './instructorFormat';

export interface CourseFormValues {
  title: string;
  shortDescription: string;
  priceMinorUnits: number;
  currency: string;
  level: string;
  language: string;
}

export interface CourseFormInitial {
  title: string;
  shortDescription: string | null;
  price: number;
  currency: string;
  level: string;
  language: string;
}

interface CourseFormProps {
  mode: 'create' | 'edit';
  initial?: CourseFormInitial;
  submitLabel: string;
  successMessage?: string;
  disabled?: boolean;
  onSubmit: (values: CourseFormValues) => Promise<void>;
}

type FieldErrors = Partial<Record<CourseFormField, string>>;

const FIELD_ORDER: CourseFormField[] = [
  'title',
  'shortDescription',
  'price',
  'currency',
  'level',
  'language',
];

export function CourseForm({
  mode,
  initial,
  submitLabel,
  successMessage = 'Saved.',
  disabled = false,
  onSubmit,
}: CourseFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [shortDescription, setShortDescription] = useState(
    initial?.shortDescription ?? ''
  );
  const [price, setPrice] = useState(
    initial ? formatPriceInput(initial.price) : '0'
  );
  const [currency, setCurrency] = useState(initial?.currency ?? 'NGN');
  const [level, setLevel] = useState(initial?.level ?? '');
  const [language, setLanguage] = useState(initial?.language ?? 'English');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<RequestErrorCopy | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const alertRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const shortDescriptionRef = useRef<HTMLTextAreaElement | null>(null);
  const priceRef = useRef<HTMLInputElement | null>(null);
  const currencyRef = useRef<HTMLInputElement | null>(null);
  const levelRef = useRef<HTMLInputElement | null>(null);
  const languageRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (formError) {
      alertRef.current?.focus();
    }
  }, [formError]);

  const focusField = (field: CourseFormField) => {
    const target = {
      title: titleRef,
      shortDescription: shortDescriptionRef,
      price: priceRef,
      currency: currencyRef,
      level: levelRef,
      language: languageRef,
    }[field];

    target.current?.focus();
  };

  const parsedPrice = parsePriceToMinorUnits(price);
  const normalisedCurrency = currency.trim().toUpperCase();
  const currencyIsValid = /^[A-Z]{3}$/.test(normalisedCurrency);
  const pricePreview =
    parsedPrice !== null && currencyIsValid
      ? formatCoursePrice(parsedPrice, normalisedCurrency)
      : null;

  const validate = (): {
    errors: FieldErrors;
    values: CourseFormValues | null;
  } => {
    const errors: FieldErrors = {};

    const trimmedTitle = title.trim();

    if (!trimmedTitle || trimmedTitle.length > 200) {
      errors.title = 'Enter a title between 1 and 200 characters.';
    }

    const trimmedDescription = shortDescription.trim();

    if (mode === 'edit' && trimmedDescription.length > 500) {
      errors.shortDescription =
        'Keep the short description to 500 characters or fewer.';
    }

    if (parsedPrice === null) {
      errors.price =
        'Enter an amount of zero or more, with up to 2 decimal places.';
    }

    if (!currencyIsValid) {
      errors.currency = 'Use a three-letter currency code, such as NGN.';
    }

    const trimmedLevel = level.trim();

    if (!trimmedLevel || trimmedLevel.length > 32) {
      errors.level =
        'Enter a level of 1 to 32 characters, such as Beginner.';
    }

    const trimmedLanguage = language.trim();

    if (!trimmedLanguage || trimmedLanguage.length > 32) {
      errors.language =
        'Enter a language of 1 to 32 characters, such as English.';
    }

    if (Object.keys(errors).length > 0 || parsedPrice === null) {
      return { errors, values: null };
    }

    return {
      errors,
      values: {
        title: trimmedTitle,
        shortDescription: trimmedDescription,
        priceMinorUnits: parsedPrice,
        currency: normalisedCurrency,
        level: trimmedLevel,
        language: trimmedLanguage,
      },
    };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting || disabled) return;

    setFieldErrors({});
    setFormError(null);
    setSuccess(null);

    const { errors, values } = validate();

    if (!values) {
      setFieldErrors(errors);

      for (const field of FIELD_ORDER) {
        if (errors[field]) {
          focusField(field);
          break;
        }
      }

      return;
    }

    setIsSubmitting(true);

    try {
      await onSubmit(values);
      setSuccess(successMessage);
    } catch (error) {
      const copy = describeRequestError(
        error,
        mode === 'create' ? 'Could not create the course' : 'Could not save the course'
      );
      const field =
        error instanceof ApiError ? fieldFromErrorCode(error.code) : null;

      if (field && (field !== 'shortDescription' || mode === 'edit')) {
        setFieldErrors({ [field]: copy.message });
        focusField(field);
      } else {
        setFormError(copy);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="instructor-form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <Alert
          ref={alertRef}
          tone="error"
          title={formError.title}
          tabIndex={-1}
          className="instructor-form__alert"
        >
          {formError.message}
        </Alert>
      )}

      {success && (
        <Alert tone="success" className="instructor-form__alert">
          {success}
        </Alert>
      )}

      <TextField
        ref={titleRef}
        label="Course title"
        name="title"
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          if (fieldErrors.title) {
            setFieldErrors((current) => ({ ...current, title: undefined }));
          }
        }}
        error={fieldErrors.title}
        hint="Up to 200 characters."
        disabled={disabled || isSubmitting}
        required
      />

      {mode === 'edit' && (
        <TextArea
          ref={shortDescriptionRef}
          label="Short description"
          name="shortDescription"
          value={shortDescription}
          onChange={(event) => {
            setShortDescription(event.target.value);
            if (fieldErrors.shortDescription) {
              setFieldErrors((current) => ({
                ...current,
                shortDescription: undefined,
              }));
            }
          }}
          error={fieldErrors.shortDescription}
          hint={`Shown in the catalogue. ${shortDescription.length}/500 characters.`}
          maxLength={500}
          disabled={disabled || isSubmitting}
        />
      )}

      <div className="instructor-form__row">
        <TextField
          ref={priceRef}
          label="Price"
          name="price"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          value={price}
          onChange={(event) => {
            setPrice(event.target.value);
            if (fieldErrors.price) {
              setFieldErrors((current) => ({ ...current, price: undefined }));
            }
          }}
          error={fieldErrors.price}
          hint={
            pricePreview
              ? `Buyers will see ${pricePreview}.`
              : 'Enter the amount in the chosen currency, such as 2500.00.'
          }
          disabled={disabled || isSubmitting}
          required
        />

        <TextField
          ref={currencyRef}
          label="Currency"
          name="currency"
          value={currency}
          onChange={(event) => {
            setCurrency(event.target.value.toUpperCase());
            if (fieldErrors.currency) {
              setFieldErrors((current) => ({ ...current, currency: undefined }));
            }
          }}
          error={fieldErrors.currency}
          hint="Three-letter ISO 4217 code, such as NGN."
          maxLength={3}
          disabled={disabled || isSubmitting}
          required
        />
      </div>

      <div className="instructor-form__row">
        <TextField
          ref={levelRef}
          label="Level"
          name="level"
          value={level}
          onChange={(event) => {
            setLevel(event.target.value);
            if (fieldErrors.level) {
              setFieldErrors((current) => ({ ...current, level: undefined }));
            }
          }}
          error={fieldErrors.level}
          hint="For example: Beginner, Intermediate, Advanced."
          maxLength={32}
          disabled={disabled || isSubmitting}
          required
        />

        <TextField
          ref={languageRef}
          label="Language"
          name="language"
          value={language}
          onChange={(event) => {
            setLanguage(event.target.value);
            if (fieldErrors.language) {
              setFieldErrors((current) => ({ ...current, language: undefined }));
            }
          }}
          error={fieldErrors.language}
          hint="For example: English, Yoruba, Hausa, Igbo."
          maxLength={32}
          disabled={disabled || isSubmitting}
          required
        />
      </div>

      <div className="instructor-form__actions">
        <Button
          type="submit"
          variant="primary"
          busy={isSubmitting}
          disabled={disabled}
        >
          {submitLabel}
        </Button>
        {isSubmitting && (
          <p className="instructor-form__status" role="status" aria-live="polite">
            Saving…
          </p>
        )}
      </div>
    </form>
  );
}
