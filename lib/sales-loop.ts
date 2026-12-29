// The whole job, in order. Shown as one slim line on the pages where you do
// it, and in full behind "How this works".
export const LOOP = [
  { key: "find", label: "Find", what: "Describe the businesses you want. The app searches the web for them (uses AI credit)." },
  { key: "review", label: "Review", what: "Look through what it found and save the ones you like. Nobody is contacted." },
  { key: "study", label: "Study", what: "Research a business, check its website and score it, to see whether it's a good fit (uses AI credit)." },
  { key: "write", label: "Write", what: "Have a message written from what was found, then read it and change what you like (uses AI credit)." },
  { key: "approve", label: "Approve", what: "Say you're happy with it. Approving never sends it." },
  { key: "send", label: "Send", what: "See exactly what will go out and to whom, then send it. This can't be undone." },
  { key: "reply", label: "Reply", what: "Their answers arrive in Replies. Write back the same way: write, approve, send." },
  { key: "win", label: "Win", what: "Move the business along as you meet, propose and agree, until you mark it Won." },
] as const

export type LoopStep = (typeof LOOP)[number]["key"]
