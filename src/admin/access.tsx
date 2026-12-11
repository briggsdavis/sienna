import { useMutation, useQuery } from "convex/react"
import { useState } from "react"
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorText,
  Field,
  IconButton,
  Input,
  Loading,
  PageHeader,
  Select,
  useAsync,
} from "@/admin/ui"
import { api } from "../../convex/_generated/api"

type Role = "super" | "admin"

const ROLE_LABEL: Record<Role, string> = { super: "Super admin", admin: "Admin" }

export function AccessAdmin() {
  const me = useQuery(api.access.me)
  const rows = useQuery(api.access.list)
  const add = useMutation(api.access.add)
  const remove = useMutation(api.access.remove)
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<Role>("admin")
  const { busy, error, run } = useAsync()

  if (me === undefined || rows === undefined) return <Loading />
  if (!me || me.role === "admin") return <Empty>You don't have access to this page.</Empty>

  return (
    <div className="space-y-6">
      <PageHeader
        title="Access"
        description="Approve an email so that person can create an admin account at /admin. Super admins can also approve other admins."
      />
      <Card className="p-5">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await run(() => add({ email, role }))) setEmail("")
          }}
        >
          <div className="min-w-56 flex-1">
            <Field label="Email">
              <Input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Role">
            <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="admin">Admin</option>
              <option value="super">Super admin</option>
            </Select>
          </Field>
          <Button type="submit" variant="primary" disabled={busy || !email}>
            Add access
          </Button>
        </form>
        <div className="mt-3">
          <ErrorText message={error} />
        </div>
      </Card>
      {rows.length === 0 ? (
        <Empty>
          {me.role === "master" ? "No one has access yet." : "You haven't added anyone yet."}
        </Empty>
      ) : (
        <Card>
          <ul className="divide-y divide-ink/5">
            {rows.map((row) => (
              <li key={row._id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{row.email}</div>
                  {me.role === "master" && (
                    <div className="truncate text-xs text-ink-soft">Added by {row.addedBy}</div>
                  )}
                </div>
                <Badge tone={row.role === "super" ? "amber" : "neutral"}>
                  {ROLE_LABEL[row.role]}
                </Badge>
                {row.canRemove ? (
                  <IconButton
                    icon="ph-trash"
                    label="Remove access"
                    onClick={() =>
                      window.confirm(`Remove access for ${row.email}? They'll be signed out.`) &&
                      run(() => remove({ id: row._id }))
                    }
                  />
                ) : (
                  <span className="w-8" />
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
