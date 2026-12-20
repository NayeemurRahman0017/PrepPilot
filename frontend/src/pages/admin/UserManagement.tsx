import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { superAdminService } from '../../services/superAdminService';
import ErrorMessage from '../../components/common/ErrorMessage';
import { ROLES, STATUSES } from '../../utils/roles';
import { LuBan, LuCheck, LuKeyRound, LuPencil, LuPlus, LuSearch, LuTrash2, LuUserRound, LuUsers, LuX } from 'react-icons/lu';
import { TableSkeleton } from '../../components/common/SkeletonBlock';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [tempPassword, setTempPassword] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await superAdminService.getUsers({
        page,
        search,
        role: roleFilter,
        status: statusFilter,
        limit: 15,
      });
      setUsers(res.data?.data || []);
      setPagination(res.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      fetchUsers();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchUsers]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      setActionLoading(true);
      await superAdminService.deleteUser(id);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      setActionLoading(true);
      await superAdminService.toggleStatus(id, { status });
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTempPassword = async (id) => {
    if (!window.confirm('Generate a temporary password for this user?')) return;
    try {
      setActionLoading(true);
      const res = await superAdminService.generateTempPassword(id);
      setTempPassword(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate password');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-sm font-medium text-teal-700">Account management</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">User Management</h1>
          <p className="mt-2 text-sm text-slate-500">Manage all registered users and their roles.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm">
            <LuUsers className="h-4 w-4 text-slate-400" aria-hidden="true" />
            {(pagination.total || 0).toLocaleString()} total users
          </div>
          <Link to="/admin/users/add" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 sm:w-auto">
            <LuPlus className="h-4 w-4" aria-hidden="true" /> Add User
          </Link>
        </div>
      </header>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {/* Users Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100">
          <div className="px-4 py-4 sm:px-5">
            <h2 className="font-semibold text-slate-900">All users</h2>
            <p className="mt-1 text-xs text-slate-500">Search and filter registered accounts.</p>
          </div>
          <div className="grid gap-3 border-t border-slate-100 bg-slate-50/50 p-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-4">
            <label className="relative block">
              <LuSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search name or email"
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                aria-label="Search users by name or email"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </label>
            <select
              value={roleFilter}
              onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }}
              aria-label="Filter users by role"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="">All roles</option>
              {Object.entries(ROLES).map(([key, role]) => (
                <option key={key} value={key}>{role.label}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
              aria-label="Filter users by status"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="">All statuses</option>
              {Object.entries(STATUSES).map(([key, status]) => (
                <option key={key} value={key}>{status.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => { setSearch(''); setRoleFilter(''); setStatusFilter(''); setPage(1); }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Reset filters
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-220 divide-y divide-slate-100 text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Last login</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="p-4"><TableSkeleton rows={5} columns={6} /></td></tr>
              ) : users.length ? users.map((user) => {
                const roleInfo = ROLES[user.role] || { label: user.role };
                const statusInfo = STATUSES[user.status] || { label: user.status };
                const RoleIcon = roleInfo.icon || LuUserRound;
                const roleColor = {
                  superadmin: 'bg-rose-50 text-rose-700',
                  moderator: 'bg-amber-50 text-amber-700',
                  jobposter: 'bg-teal-50 text-teal-700',
                  user: 'bg-slate-100 text-slate-600',
                }[user.role] || 'bg-slate-100 text-slate-600';
                const statusColor = {
                  active: 'bg-emerald-50 text-emerald-700',
                  inactive: 'bg-slate-100 text-slate-600',
                  suspended: 'bg-rose-50 text-rose-700',
                }[user.status] || 'bg-slate-100 text-slate-600';

                return (
                  <tr key={user._id} className="transition-colors hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-teal-700">
                          {user.name?.charAt(0)?.toUpperCase() || 'U'}
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-56 truncate text-sm font-semibold text-slate-900">{user.name || 'Unnamed user'}</span>
                          <span className="mt-1 block max-w-56 truncate text-xs text-slate-500">{user.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${roleColor}`}>
                        <RoleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {roleInfo.label}
                      </span>
                      {user.roleRequestStatus === 'pending' && (
                        <span className="ml-2 rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                          Pending job poster
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor}`}>{statusInfo.label}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                      {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700"
                          title="Edit user"
                          aria-label={`Edit ${user.name || 'user'}`}
                        >
                          <LuPencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTempPassword(user._id)}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-amber-50 hover:text-amber-700 disabled:opacity-40"
                          title="Reset password"
                          aria-label={`Reset password for ${user.name || 'user'}`}
                          disabled={actionLoading}
                        >
                          <LuKeyRound className="h-4 w-4" />
                        </button>
                        {user.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(user._id, 'suspended')}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                            title="Suspend user"
                            aria-label={`Suspend ${user.name || 'user'}`}
                            disabled={actionLoading}
                          >
                            <LuBan className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(user._id, 'active')}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40"
                            title="Activate user"
                            aria-label={`Activate ${user.name || 'user'}`}
                            disabled={actionLoading}
                          >
                            <LuCheck className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(user._id, user.name)}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                          title="Delete user"
                          aria-label={`Delete ${user.name || 'user'}`}
                          disabled={actionLoading}
                        >
                          <LuTrash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan="6" className="px-5 py-14 text-center text-sm text-slate-500">No users found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pagination.pages > 1 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-sm text-slate-500">
              Page {page} of {pagination.pages} · {pagination.total} users
            </p>
            <div className="flex gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setPage((current) => current - 1)}
                disabled={page <= 1 || loading}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={page >= pagination.pages || loading}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Edit Modal */}
      {selectedUser && (
        <EditUserModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onSuccess={() => { setSelectedUser(null); fetchUsers(); }}
        />
      )}

      {/* Temp Password Modal */}
      {tempPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold tracking-tight text-slate-950">
              <LuKeyRound className="h-5 w-5" aria-hidden="true" />
              Temporary Password
            </h2>
            <div className="alert alert-warning mb-4">
              <span>Share this securely. User must change password on login.</span>
            </div>
            <div className="mb-4 space-y-2">
              <div>
                <label className="text-sm font-medium text-gray-600">Email</label>
                <div className="break-all rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-sm text-slate-700">{tempPassword.email}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Temporary Password</label>
                <div className="break-all rounded-lg border border-amber-200 bg-amber-50 p-3 font-mono text-lg text-amber-900">
                  {tempPassword.temporaryPassword}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(tempPassword.temporaryPassword);
                  alert('Copied!');
                }}
                className="btn btn-primary flex-1"
              >
                Copy
              </button>
              <button
                onClick={() => setTempPassword(null)}
                className="btn btn-ghost flex-1"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Edit User Modal
const EditUserModal = ({ user, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    permissions: user.permissions || [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    try {
      setLoading(true);
      await superAdminService.updateUser(user._id, formData);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <div className="my-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight text-slate-950">Edit user</h2>
          <button onClick={onClose} className="btn btn-ghost btn-sm" aria-label="Close edit user">
            <LuX />
          </button>
        </div>

        {error && <div className="alert alert-error mb-4">{error}</div>}

        <div className="space-y-4">
          {user.roleRequestStatus === 'pending' && (
            <div className="alert alert-warning">
              <span>
                This user requested a Job Poster account
                {user.company ? ` for ${user.company}` : ''}.
                Approve by selecting Job Poster below.
              </span>
            </div>
          )}
          <div>
            <label className="label"><span className="label-text">Name</span></label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input input-bordered w-full"
            />
          </div>
          <div>
            <label className="label"><span className="label-text">Email</span></label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="input input-bordered w-full"
            />
          </div>
          <div>
            <label className="label"><span className="label-text">Role</span></label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="select select-bordered w-full"
            >
              {Object.entries(ROLES).map(([key, val]) => (
                <option key={key} value={key}>{val.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label"><span className="label-text">Status</span></label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="select select-bordered w-full"
            >
              {Object.entries(STATUSES).map(([key, val]) => (
                <option key={key} value={key}>{val.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button onClick={onClose} className="btn btn-ghost flex-1">Cancel</button>
          <button onClick={handleSave} disabled={loading} className="btn btn-primary flex-1">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;