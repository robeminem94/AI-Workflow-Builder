import { NextResponse } from "next/server";
import { checkRateLimit, getRateLimitKey } from "@/lib/rate-limit";
import { readLimitedText } from "@/lib/read-body";
import { normalizeWorkflowResult } from "@/lib/workflow-normalizer";
import { hasValidationErrors, validateWorkflowInput } from "@/lib/workflow-validation";
import type { WorkflowFormData } from "@/types/workflow";

// Hosts that read this setting must allow more time than the OpenAI timeout below.
export const maxDuration = 60;

const OPENAI_TIMEOUT_MS = 45 * 1000;
const MAX_OUTPUT_TOKENS = 3000;
const MAX_BODY_BYTES = 64 * 1024;

export async function POST(request: Request) {
  // Other websites can only send JSON after a CORS preflight, which this route does not allow.
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  }

  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return NextResponse.json({ error: "Send the request as application/json." }, { status: 415 });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing OPENAI_API_KEY. Add it to .env.local and restart the dev server." },
      { status: 500 }
    );
  }

  let input: WorkflowFormData;

  try {
    const body = await readLimitedText(request, MAX_BODY_BYTES);

    if (body === null) {
      return NextResponse.json({ error: "The request is too large." }, { status: 413 });
    }

    input = JSON.parse(body) as WorkflowFormData;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const validationErrors = validateWorkflowInput(input);

  if (hasValidationErrors(validationErrors)) {
    return NextResponse.json({ error: Object.values(validationErrors).find(Boolean) }, { status: 400 });
  }

  if (!checkRateLimit(getRateLimitKey(request))) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a while before generating another workflow." },
      { status: 429 }
    );
  }

  try {
    const aiResult = await generateWorkflowWithOpenAI(input, apiKey);
    const workflow = normalizeWorkflowResult(aiResult, input);

    return NextResponse.json({ workflow });
  } catch (error) {
    console.error("OpenAI workflow generation failed", error);
    return NextResponse.json(
      { error: "The AI service could not generate a workflow right now. Please try again." },
      { status: 502 }
    );
  }
}

async function generateWorkflowWithOpenAI(input: WorkflowFormData, apiKey: string) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS),
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      temperature: 0.25,
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a practical AI automation consultant for small businesses. Return only valid JSON. Be realistic, business-friendly, and do not overpromise. Do not claim that any workflow has been built or deployed."
        },
        {
          role: "user",
          content: buildPrompt(input)
        }
      ]
    })
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${details}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenAI response did not include content.");
  }

  try {
    return JSON.parse(content) as unknown;
  } catch {
    throw new Error("OpenAI response was not valid JSON.");
  }
}

function buildPrompt(input: WorkflowFormData) {
  return `Analyze this business process and return a realistic automation plan as JSON.

Input:
- Business type: ${input.businessType}
- Process name: ${input.processName}
- Current process description: ${input.processDescription}
- Tools currently used: ${input.toolsUsed}
- Main pain point: ${input.painPoint}
- Approximate number of times this process happens per week: ${input.frequencyPerWeek}
- Average minutes spent per task: ${input.minutesPerTask}

Rules:
- Time savings must be based on frequency per week and minutes per task.
- minutesSavedPerTask should be less than the current minutes per task and realistic for partial automation.
- recommendedTools, workflowSteps, implementationPlan and risks are lists of plain text strings, never objects.
- Keep language clear, professional, and easy for a non-technical business owner to understand.
- The n8nStyleBlueprint must be conceptual only, not a real export.
- Include practical risks and checks.
- Recommended tools can include existing tools if relevant plus automation platforms like n8n, Zapier, Make, or native integrations.

Return exactly this JSON shape:
{
  "summary": "",
  "automationOpportunity": "",
  "recommendedTools": [""],
  "workflowSteps": [""],
  "estimatedTimeSavings": {
    "minutesSavedPerTask": 0,
    "hoursSavedPerWeek": 0,
    "hoursSavedPerMonth": 0
  },
  "complexity": "Low | Medium | High",
  "implementationPlan": [""],
  "risks": [""],
  "clientFriendlyExplanation": "",
  "n8nStyleBlueprint": {
    "trigger": "",
    "steps": [
      {
        "name": "",
        "action": "",
        "tool": "",
        "notes": ""
      }
    ]
  }
}`;
}
