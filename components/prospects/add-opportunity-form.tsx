import { createOpportunityAction } from "@/app/actions/businesses"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FormRow, PanelForm } from "@/components/ui/panel-form"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { OPPORTUNITY_TYPE_LABELS, PRIORITY_LABELS } from "@/lib/labels"
import { Constants } from "@/lib/types/database.types"

export function AddOpportunityForm({ businessId }: { businessId: string }) {
  return (
    <PanelForm title="Add an opportunity" open="Add opportunity" submit="Save opportunity" action={createOpportunityAction}>
      <input type="hidden" name="business_id" value={businessId} />
      <FormRow>
        <Label htmlFor="opp-type">Type (required)</Label>
        <Select id="opp-type" name="opportunity_type" defaultValue="" required>
          <option value="" disabled>
            Choose a type
          </option>
          {Constants.public.Enums.opportunity_type.map((type) => (
            <option key={type} value={type}>
              {OPPORTUNITY_TYPE_LABELS[type]}
            </option>
          ))}
        </Select>
      </FormRow>
      <FormRow>
        <Label htmlFor="opp-title">Title (required)</Label>
        <Input id="opp-title" name="title" required />
      </FormRow>
      <FormRow>
        <Label htmlFor="opp-problem">What problem do they have?</Label>
        <Textarea id="opp-problem" name="problem" />
      </FormRow>
      <FormRow>
        <Label htmlFor="opp-solution">How would you solve it?</Label>
        <Textarea id="opp-solution" name="proposed_solution" />
      </FormRow>
      <FormRow>
        <Label htmlFor="opp-priority">Priority</Label>
        <Select id="opp-priority" name="priority" defaultValue="MEDIUM">
          {Constants.public.Enums.opportunity_priority.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </Select>
      </FormRow>
    </PanelForm>
  )
}
