import type { WorkflowFormData } from "@/types/workflow";

type WorkflowErrors = Partial<Record<keyof WorkflowFormData, string>>;
type TextField = "businessType" | "processName" | "processDescription" | "toolsUsed" | "painPoint";
type NumberField = "frequencyPerWeek" | "minutesPerTask";

const textFields: Record<TextField, { required: string; label: string; maxLength: number }> = {
  businessType: { required: "Business type is required.", label: "Business type", maxLength: 200 },
  processName: { required: "Process name is required.", label: "Process name", maxLength: 200 },
  processDescription: {
    required: "Current process description is required.",
    label: "Current process description",
    maxLength: 5000
  },
  toolsUsed: { required: "Current tools are required.", label: "Current tools", maxLength: 500 },
  painPoint: { required: "Main pain point is required.", label: "Main pain point", maxLength: 2000 }
};

const numberFields: Record<NumberField, { label: string; max: number }> = {
  frequencyPerWeek: { label: "Frequency", max: 100000 },
  minutesPerTask: { label: "Minutes per task", max: 10080 }
};

/** Accepts any value, because the API route passes in an unchecked request body. */
export function validateWorkflowInput(input: unknown): WorkflowErrors {
  const values = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const errors: WorkflowErrors = {};

  for (const field of Object.keys(textFields) as TextField[]) {
    const { required, label, maxLength } = textFields[field];
    const value = values[field];

    if (typeof value !== "string" || !value.trim()) {
      errors[field] = required;
    } else if (value.length > maxLength) {
      errors[field] = `${label} must be ${maxLength} characters or fewer.`;
    }
  }

  for (const field of Object.keys(numberFields) as NumberField[]) {
    const { label, max } = numberFields[field];
    const value = values[field];

    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      errors[field] = `${label} must be greater than 0.`;
    } else if (value > max) {
      errors[field] = `${label} must be ${max} or less.`;
    }
  }

  return errors;
}

export function hasValidationErrors(errors: WorkflowErrors) {
  return Object.values(errors).some(Boolean);
}
