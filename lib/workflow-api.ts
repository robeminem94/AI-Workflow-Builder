import type { GenerateWorkflowResponse, WorkflowFormData, WorkflowResult } from "@/types/workflow";

const GENERIC_ERROR = "Unable to generate workflow. Please try again.";

/** Requests a workflow plan. Every error it throws has a message that can be shown to the user. */
export async function requestWorkflow(form: WorkflowFormData): Promise<WorkflowResult> {
  let response: Response;

  try {
    response = await fetch("/api/generate-workflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }

  // A proxy or host can answer with an HTML or plain-text error page.
  const data = (await response.json().catch(() => null)) as GenerateWorkflowResponse | null;

  if (!response.ok || !data?.workflow) {
    throw new Error(data?.error ?? GENERIC_ERROR);
  }

  return data.workflow;
}
