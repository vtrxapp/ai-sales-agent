"use client"

import { useState, useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Search, SlidersHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { SidePanel } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FormRow } from "@/components/ui/panel-form"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Select } from "@/components/ui/select"
import {
  activeFilters,
  applyForm,
  FILTER_GROUPS,
  filterValue,
  PANEL_NAMES,
  readSort,
  SORTS,
} from "@/lib/prospect-filters"
import { prospectHref, readProspectView, type ProspectView } from "@/lib/prospect-view"

const VIEWS = [
  { key: "table", label: "List" },
  { key: "board", label: "Board" },
] as const

/** Search, the filter panel, and the List/Board switch. All of it lives in the address. */
export function ProspectSearch() {
  const params = useSearchParams()
  const router = useRouter()
  const [searching, startSearch] = useTransition()
  const q = params.get("q") ?? ""

  return (
    <div className="flex flex-wrap items-center gap-3">
      <form
        role="search"
        className="relative min-w-0 flex-1 basis-full sm:basis-72"
        onSubmit={(event) => {
          event.preventDefault()
          const href = applyForm(params, new FormData(event.currentTarget), ["q"])
          startSearch(() => router.push(href))
        }}
      >
        <label htmlFor="prospect-search" className="sr-only">
          Search by name, industry or place
        </label>
        <input
          // Follows the address, for example after Back or a removed chip.
          key={q}
          id="prospect-search"
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          defaultValue={q}
          placeholder="Name, industry or place"
          className="field min-h-14 w-full rounded-full pr-16 pl-5 text-base text-ink placeholder:text-quiet"
        />
        <Button
          type="submit"
          size="icon"
          variant="secondary"
          aria-label="Search"
          loading={searching}
          className="absolute top-1.5 right-1.5"
        >
          {!searching && <Search aria-hidden />}
        </Button>
      </form>
      <FilterPanel />
      <SegmentedControl
        label="Show as"
        onPage
        className="ml-auto"
        options={VIEWS}
        value={readProspectView(params).view}
        onChange={(view: ProspectView) =>
          window.history.pushState(null, "", prospectHref(params, "view", view === "board" ? "board" : null))
        }
      />
    </div>
  )
}

function FilterPanel() {
  const params = useSearchParams()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  // A new form every time it opens, so it always shows what is switched on now.
  const [visit, setVisit] = useState(0)
  const [applying, startApplying] = useTransition()
  const count = activeFilters(params).length

  return (
    <>
      <Button
        type="button"
        variant="outline"
        loading={applying}
        aria-label={count ? `Filters, ${count} on` : "Filters"}
        onClick={() => {
          setVisit((now) => now + 1)
          setOpen(true)
        }}
      >
        {!applying && <SlidersHorizontal aria-hidden />}
        Filters
        {count > 0 && (
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-solid px-1.5 text-note text-on-solid tabular-nums">
            {count}
          </span>
        )}
      </Button>
      <SidePanel open={open} onClose={() => setOpen(false)} title="Filters">
        <form
          key={visit}
          className="flex min-h-full flex-col gap-7 pt-2"
          onSubmit={(event) => {
            event.preventDefault()
            const href = applyForm(params, new FormData(event.currentTarget), PANEL_NAMES)
            setOpen(false)
            startApplying(() => router.push(href))
          }}
        >
          <FormRow>
            <Label htmlFor="filter-sort">Order</Label>
            <Select id="filter-sort" name="sort" defaultValue={readSort(params)}>
              {Object.entries(SORTS).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </FormRow>

          {FILTER_GROUPS.map((group) => (
            <fieldset key={group.title} className="min-w-0">
              <legend className="text-heading font-semibold">{group.title}</legend>
              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4">
                {group.fields.map((field) => {
                  const id = `filter-${field.name}`
                  const value = filterValue(params, field) ?? ""
                  if (field.kind === "yes") {
                    return (
                      <label key={field.name} className="col-span-2 -my-1 flex min-h-11 items-center gap-3 text-body">
                        <Checkbox name={field.name} defaultChecked={value === "on"} />
                        {field.label}
                      </label>
                    )
                  }
                  return (
                    <div key={field.name} className={field.kind === "score" ? "min-w-0" : "col-span-2 min-w-0"}>
                      <Label htmlFor={id} className="mb-2">
                        {field.label}
                      </Label>
                      {field.kind === "choice" ? (
                        <Select id={id} name={field.name} defaultValue={value}>
                          <option value="">{field.any}</option>
                          {Object.entries(field.options).map(([option, label]) => (
                            <option key={option} value={option}>
                              {label}
                            </option>
                          ))}
                        </Select>
                      ) : field.kind === "score" ? (
                        <Input
                          id={id}
                          name={field.name}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={100}
                          placeholder="At least"
                          defaultValue={value}
                        />
                      ) : (
                        <Input id={id} name={field.name} autoComplete="off" defaultValue={value} />
                      )}
                    </div>
                  )
                })}
              </div>
            </fieldset>
          ))}

          <div className="sticky bottom-0 mt-auto bg-card py-3">
            <Button type="submit" size="lg" className="w-full">
              Show businesses
            </Button>
          </div>
        </form>
      </SidePanel>
    </>
  )
}
