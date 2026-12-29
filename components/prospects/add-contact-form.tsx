import { createContactAction } from "@/app/actions/businesses"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FormRow, PanelForm } from "@/components/ui/panel-form"

export function AddContactForm({ businessId }: { businessId: string }) {
  return (
    <PanelForm title="Add a contact" open="Add contact" submit="Save contact" action={createContactAction}>
      <input type="hidden" name="business_id" value={businessId} />
      <FormRow>
        <Label htmlFor="contact-name">Name (required)</Label>
        <Input id="contact-name" name="name" required autoComplete="off" />
      </FormRow>
      <FormRow>
        <Label htmlFor="contact-title">Job title</Label>
        <Input id="contact-title" name="job_title" autoComplete="off" />
      </FormRow>
      <FormRow>
        <Label htmlFor="contact-email">Email</Label>
        <Input id="contact-email" name="email" type="email" autoComplete="off" />
      </FormRow>
      <FormRow>
        <Label htmlFor="contact-phone">Phone</Label>
        <Input id="contact-phone" name="phone" type="tel" autoComplete="off" />
      </FormRow>
    </PanelForm>
  )
}
