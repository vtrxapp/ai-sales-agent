import { describe, expect, it } from "vitest"

import { Constants } from "@/lib/types/database.types"
import {
  PIPELINE_STATUS_LABELS,
  LEAD_CLASSIFICATION_LABELS,
  humanize,
  leadClassificationLabel,
  pipelineStatusLabel,
} from "./labels"

describe("labels", () => {
  it("has a label for every pipeline status and lead classification", () => {
    for (const s of Constants.public.Enums.pipeline_status) expect(PIPELINE_STATUS_LABELS[s]).toBeTruthy()
    for (const c of Constants.public.Enums.lead_classification) expect(LEAD_CLASSIFICATION_LABELS[c]).toBeTruthy()
  })

  it("maps stored values to plain English", () => {
    expect(pipelineStatusLabel("QUALIFIED")).toBe("Good fit")
    expect(leadClassificationLabel("VERY_LOW")).toBe("Very low priority")
  })

  it("falls back safely for empty or unknown values", () => {
    expect(pipelineStatusLabel(null)).toBe("-")
    expect(pipelineStatusLabel("SOMETHING_NEW")).toBe("Something new")
    expect(humanize("READY_TO_SEND")).toBe("Ready to send")
  })
})
