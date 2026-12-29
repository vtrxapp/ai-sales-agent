import { createManualBusinessAction } from "@/app/actions/businesses"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FormRow, PanelForm } from "@/components/ui/panel-form"

/** For a business you already know. Saving it opens its page. */
export function QuickAddForm() {
  return (
    <PanelForm title="Add a business" open="Add a business" submit="Add business" action={createManualBusinessAction}>
      <p className="text-body text-quiet">
        For one you already know. Nothing is spent and nobody is contacted. You can research it afterwards from its own
        page.
      </p>
      <FormRow>
        <Label htmlFor="quick-name">Business name (required)</Label>
        <Input id="quick-name" name="name" required autoComplete="off" />
      </FormRow>
      <FormRow>
        <Label htmlFor="quick-website">Website address</Label>
        <Input
          id="quick-website"
          name="website"
          type="url"
          placeholder="https://"
          autoComplete="off"
          aria-describedby="quick-website-note"
        />
        <p id="quick-website-note" className="text-note text-quiet">
          The whole address, starting with https://
        </p>
      </FormRow>
    </PanelForm>
  )
}
