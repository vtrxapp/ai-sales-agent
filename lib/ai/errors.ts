// Typed AI errors so callers (server actions, UI) can distinguish "not
// configured yet" from a transient failure from a genuine bug, and never
// have to guess from a string message.

export class AIError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message)
    this.name = "AIError"
  }
}

export class AINotConfiguredError extends AIError {
  constructor(message = "AI features are not configured. Set GEMINI_API_KEY or ANTHROPIC_API_KEY to enable them.") {
    super(message)
    this.name = "AINotConfiguredError"
  }
}

export class AIRateLimitError extends AIError {
  constructor(message = "The AI provider rate-limited this request. Try again shortly.", cause?: unknown) {
    super(message, cause)
    this.name = "AIRateLimitError"
  }
}

export class AIInvalidOutputError extends AIError {
  constructor(message = "The AI response did not match the expected structure.", cause?: unknown) {
    super(message, cause)
    this.name = "AIInvalidOutputError"
  }
}

// The request was stopped by our own time limit (not by the provider).
// Hosting on Vercel's Hobby plan kills any request after 60 seconds, so
// long AI calls are cut off a little earlier on purpose - that way the
// user gets a clear message and a retry button instead of a crash page.
export class AITimeoutError extends AIError {
  constructor(
    message = "The AI took too long to respond, so the request was stopped before the hosting time limit.",
    cause?: unknown
  ) {
    super(message, cause)
    this.name = "AITimeoutError"
  }
}
