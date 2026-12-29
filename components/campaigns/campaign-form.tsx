"use client"

import { startTransition, useActionState, useState } from "react"

import { createCampaignAction } from "@/app/actions/campaigns"
import { useUnsavedChanges } from "@/lib/hooks/use-unsaved-changes"
import { CAMPAIGN_TYPE_LABELS } from "@/lib/labels"
import { Constants } from "@/lib/types/database.types"
import type { Tables } from "@/lib/types/database.types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ErrorText } from "@/components/ui/page"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

export function CampaignForm({
  products,
  defaultProductId,
}: {
  products: Tables<"products">[]
  defaultProductId?: string
}) {
  const [state, action, pending] = useActionState(createCampaignAction, null)
  const [typed, setTyped] = useState(false)
  useUnsavedChanges(typed && !pending)
  const errors = state?.fieldErrors

  // Ties a field to its label and, when there is one, to what is wrong with it.
  const field = (name: string) => ({
    id: name,
    name,
    "aria-invalid": errors?.[name] ? true : undefined,
    "aria-describedby": errors?.[name] ? `${name}-error` : undefined,
  })

  return (
    <form
      action={action}
      onChange={() => setTyped(true)}
      onSubmit={(event) => {
        // `action` alone empties the form even when saving failed. It is only
        // there for a tap that lands before the page has finished loading.
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        startTransition(() => action(data))
      }}
      className="flex max-w-2xl flex-col gap-3"
    >
      <Group title="What it is">
        <Row name="product_id" label="Product (required)" error={errors?.product_id}>
          <Select {...field("product_id")} defaultValue={defaultProductId ?? ""} required>
            <option value="" disabled>
              Choose a product
            </option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </Select>
        </Row>
        <Row name="name" label="Campaign name (required)" error={errors?.name}>
          <Input {...field("name")} placeholder="Harare gyms, first quarter" required />
        </Row>
        <Row name="campaign_type" label="Kind of campaign (required)" error={errors?.campaign_type}>
          <Select {...field("campaign_type")} defaultValue="" required>
            <option value="" disabled>
              Choose a kind
            </option>
            {Constants.public.Enums.campaign_type.map((type) => (
              <option key={type} value={type}>
                {CAMPAIGN_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
        </Row>
        <Row name="objective" label="Goal" error={errors?.objective}>
          <Textarea {...field("objective")} placeholder="Get 1,000 confirmed sign-ups" />
        </Row>
        <Row name="description" label="Description" error={errors?.description}>
          <Textarea {...field("description")} />
        </Row>
      </Group>

      <Group title="Who it's for">
        <Row name="target_audience" label="Audience" error={errors?.target_audience}>
          <Textarea {...field("target_audience")} placeholder="Adults 18 and over in Harare" />
        </Row>
        <Row name="target_location" label="Place" error={errors?.target_location}>
          <Input {...field("target_location")} placeholder="Harare, Zimbabwe" />
        </Row>
      </Group>

      <Group title="Money and dates">
        <Row name="budget" label="Budget in US dollars" error={errors?.budget}>
          <Input {...field("budget")} type="number" inputMode="decimal" min="0" step="0.01" />
        </Row>
        <Row name="start_date" label="Starts" error={errors?.start_date}>
          <Input {...field("start_date")} type="date" />
        </Row>
        <Row name="end_date" label="Ends" error={errors?.end_date}>
          <Input {...field("end_date")} type="date" />
        </Row>
      </Group>

      <div className="mt-2 flex flex-col items-start gap-3">
        <ErrorText>{state?.error}</ErrorText>
        <Button type="submit" size="lg" loading={pending} className="max-sm:w-full">
          {pending ? "Saving" : "Save as a draft"}
        </Button>
      </div>
    </form>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0 rounded-card bg-card p-5 sm:p-6">
      <legend className="float-left w-full text-heading font-semibold">{title}</legend>
      <div className="clear-both flex flex-col gap-5 pt-5">{children}</div>
    </fieldset>
  )
}

function Row({
  name,
  label,
  error,
  children,
}: {
  name: string
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      <ErrorText id={`${name}-error`}>{error}</ErrorText>
    </div>
  )
}
