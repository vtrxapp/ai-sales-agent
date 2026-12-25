// WhatsApp rejects a template's text variable that contains a line break, a
// tab, or more than four spaces in a row ("Param text cannot have
// new-line/tab characters or more than 4 consecutive spaces"). Every
// outreach send fills one template variable with the approved draft, so a
// draft with paragraphs would always fail. This turns it into the single
// paragraph WhatsApp will accept; the send confirmation shows this exact
// text so what is sent is still what the user saw.
export function toWhatsAppTemplateText(body: string): string {
  return body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
}
