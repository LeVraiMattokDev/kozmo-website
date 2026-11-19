"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import type { Profile, Role } from "../../../lib/account/api";
import {
  formatDate,
  formatDateTime,
  isoTime,
} from "../../../lib/account/format";
import {
  adminApi,
  type AdminUser,
  type AuditEntry,
} from "../../../lib/admin/api";
import {
  accessLabel,
  auditActionLabel,
  describeAccessChange,
  roleLabel,
} from "../../../lib/admin/format";
import { FormError, FormStatus, SubmitButton } from "../../account/Form";
import { AdminPage, RequireAdmin } from "../AdminLayout";
import { Dialog, Id, LoadState, MoreButton, useAction, usePaged } from "../ui";

function AccessDialog({
  user,
  self,
  onClose,
  onSaved,
}: {
  user: AdminUser;
  self: boolean;
  onClose: () => void;
  onSaved: (user: AdminUser) => void;
}) {
  const [role, setRole] = useState<Role>(user.role);
  const [status, setStatus] = useState(user.disabled ? "disabled" : "active");
  const action = useAction();
  const disabled = status === "disabled";
  const changed = role !== user.role || disabled !== user.disabled;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action.pending) return;
    if (!changed) {
      onClose();
      return;
    }
    const changes: { role?: Role; disabled?: boolean } = {};
    if (role !== user.role) changes.role = role;
    if (disabled !== user.disabled) changes.disabled = disabled;
    const outcome = await action.run(() =>
      adminApi.updateUser(user.id, changes),
    );
    if (outcome.ok) onSaved(outcome.result);
  }

  return (
    <Dialog open title={`Edit access for ${user.email}`} onClose={onClose}>
      <form
        className="form-stack"
        onSubmit={submit}
        aria-busy={action.pending || undefined}
      >
        <dl className="detail-list compact">
          <div>
            <dt>Account ID</dt>
            <dd>
              <Id>{user.id}</Id>
            </dd>
          </div>
          {user.name && (
            <div>
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
          )}
        </dl>
        {action.failure && <FormError>{action.failure}</FormError>}
        <div className="form-row">
          <div className="field">
            <label htmlFor="access-role">Role</label>
            <select
              id="access-role"
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              <option value="user">Member</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="access-status">Access status</label>
            <select
              id="access-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
        </div>
        {changed && (
          <p className="admin-warning">
            {[
              disabled && !user.disabled
                ? `${user.email} will be signed out of every browser and desktop app and cannot sign in until re-enabled.`
                : null,
              role !== user.role
                ? `Changing the role signs ${user.email} out everywhere.`
                : null,
              role === "admin" && user.role !== "admin"
                ? "Administrators can see every account and move credits."
                : null,
              self
                ? "This is your own account: you will lose access to the console."
                : null,
            ]
              .filter(Boolean)
              .join(" ")}
          </p>
        )}
        <div className="actions">
          <SubmitButton
            pending={action.pending}
            label="Save access"
            pendingLabel="Saving…"
            variant={disabled && !user.disabled ? "danger" : "primary"}
          />
          <button type="button" className="site-button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function Directory({
  profile,
  onChanged,
}: {
  profile: Profile;
  onChanged: () => void;
}) {
  const load = useCallback(
    async (after: string | null, signal?: AbortSignal) => {
      const page = await adminApi.users(after, signal);
      return { items: page.users, next: page.next_cursor };
    },
    [],
  );
  const users = usePaged<AdminUser, string>(load);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [status, setStatus] = useState("");
  const [round, setRound] = useState(0);

  return (
    <section className="account-section" aria-labelledby="users-title">
      <h2 id="users-title">User directory</h2>
      <p>
        Every account, in order of account ID. Disabling an account or changing
        its role signs it out everywhere. Keep at least one active
        administrator.
      </p>
      <FormStatus>{status}</FormStatus>
      <LoadState
        state={users.state}
        onRetry={users.reload}
        loading="Loading accounts…"
      >
        {(data) => (
          <>
            <div
              className="table-scroll"
              role="region"
              aria-label="User directory, table"
              tabIndex={0}
            >
              <table className="data-table stack-table admin-users">
                <caption className="sr-only">Accounts and their access</caption>
                <thead>
                  <tr>
                    <th scope="col">Account</th>
                    <th scope="col">Role</th>
                    <th scope="col">Access</th>
                    <th scope="col">Created</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((user) => (
                    <tr key={user.id}>
                      <th scope="row">
                        <span className="admin-wrap">{user.email}</span>
                        {user.id === profile.id && (
                          <span className="tag">You</span>
                        )}
                        {user.name && (
                          <span className="cell-note">{user.name}</span>
                        )}
                        <Id>{user.id}</Id>
                      </th>
                      <td data-label="Role">{roleLabel(user.role)}</td>
                      <td data-label="Access">
                        <span className={user.disabled ? "tag muted" : "tag"}>
                          {accessLabel(user.disabled)}
                        </span>
                      </td>
                      <td data-label="Created">
                        <time dateTime={isoTime(user.created_at)}>
                          {formatDate(user.created_at)}
                        </time>
                      </td>
                      <td data-label="" className="action admin-actions">
                        <button
                          type="button"
                          className="site-button compact"
                          onClick={() => {
                            setStatus("");
                            setRound((value) => value + 1);
                            setEditing(user);
                          }}
                        >
                          Edit access
                          <span className="sr-only">{` for ${user.email}`}</span>
                        </button>
                        <Link
                          className="site-button compact"
                          href={`/admin/adjustments/?account=${user.id}`}
                        >
                          Adjust wallet
                          <span className="sr-only">{` of ${user.email}`}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {users.moreError && <FormError>{users.moreError}</FormError>}
            {data.next !== null && (
              <MoreButton
                label="Show more accounts"
                pending={users.more}
                onClick={users.loadMore}
              />
            )}
          </>
        )}
      </LoadState>
      {editing && (
        <AccessDialog
          key={round}
          user={editing}
          self={editing.id === profile.id}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            users.update((items) =>
              items.map((item) => (item.id === saved.id ? saved : item)),
            );
            setStatus(`Access updated for ${saved.email}.`);
            onChanged();
          }}
        />
      )}
    </section>
  );
}

function AuditLog({ profile }: { profile: Profile }) {
  const load = useCallback(
    async (before: number | null, signal?: AbortSignal) => {
      const page = await adminApi.audit(before, signal);
      return { items: page.entries, next: page.next_cursor };
    },
    [],
  );
  const log = usePaged<AuditEntry, number>(load);
  return (
    <section className="account-section" aria-labelledby="audit-title">
      <h2 id="audit-title">Access changes</h2>
      <p>
        Role and access changes, newest first. Deleting an account removes its
        ID from these entries.
      </p>
      <LoadState
        state={log.state}
        onRetry={log.reload}
        loading="Loading access changes…"
      >
        {(data) =>
          data.items.length ? (
            <>
              <div
                className="table-scroll"
                role="region"
                aria-label="Access changes, table"
                tabIndex={0}
              >
                <table className="data-table">
                  <caption className="sr-only">
                    Access changes, newest first
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">When</th>
                      <th scope="col">Account</th>
                      <th scope="col">Change</th>
                      <th scope="col">By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((entry) => (
                      <tr key={entry.id}>
                        <th scope="row">
                          <time dateTime={isoTime(entry.created_at)}>
                            {formatDateTime(entry.created_at)}
                          </time>
                        </th>
                        <td>
                          {entry.user_id ? (
                            <Id>{entry.user_id}</Id>
                          ) : (
                            "Deleted account"
                          )}
                        </td>
                        <td>{describeAccessChange(entry)}</td>
                        <td>
                          {entry.action === "grant_admin" ? (
                            auditActionLabel(entry.action)
                          ) : entry.actor_id === null ? (
                            "Deleted account"
                          ) : entry.actor_id === profile.id ? (
                            "You"
                          ) : (
                            <Id>{entry.actor_id}</Id>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {log.moreError && <FormError>{log.moreError}</FormError>}
              {data.next !== null && (
                <MoreButton
                  label="Show older changes"
                  pending={log.more}
                  onClick={log.loadMore}
                />
              )}
            </>
          ) : (
            <p>No access changes yet.</p>
          )
        }
      </LoadState>
    </section>
  );
}

function Users({ profile }: { profile: Profile }) {
  const [version, setVersion] = useState(0);
  return (
    <>
      <Directory
        profile={profile}
        onChanged={() => setVersion((value) => value + 1)}
      />
      {/* A new key loads the log again after an access change. */}
      <AuditLog key={version} profile={profile} />
    </>
  );
}

export function UsersPage() {
  return (
    <AdminPage
      title="Users."
      lead="Accounts, their roles and access, and who changed them."
    >
      <RequireAdmin returnPath="/admin/users/">
        {(profile) => <Users profile={profile} />}
      </RequireAdmin>
    </AdminPage>
  );
}
