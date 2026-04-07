import { useState } from 'react';
import { FiSearch, FiEdit2, FiTrash2, FiShield } from 'react-icons/fi';
import { userAdminApi, extractError } from '../../../api/index.js';
import { useFetch, useAsync, useDebounce } from '../../../hooks/index.js';
import { formatDate } from '../../../utils/index.js';
import { Spinner, Alert, Modal, Pagination } from '../../../components/ui/index.jsx';
import { toast } from 'react-toastify';

export default function AdminUsers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', isAdmin: false, isActive: true });
  const [formErr, setFormErr] = useState('');

  const dSearch = useDebounce(search, 400);
  const { data, loading, error, refetch } = useFetch(
    () => userAdminApi.getAll({ page, search: dSearch, role: roleFilter, limit: 15 }),
    [page, dSearch, roleFilter]
  );

  const { execute: update, loading: saving } = useAsync((id, d) => userAdminApi.update(id, d));
  const { execute: del } = useAsync((id) => userAdminApi.delete(id));

  const openEdit = (u) => {
    setEditing(u);
    setForm({ name: u.name, email: u.email, isAdmin: u.isAdmin, isActive: u.isActive !== false });
    setFormErr('');
    setModal(true);
  };

  const handleUpdate = async () => {
    try {
      setFormErr('');
      await update(editing._id, form);
      toast.success('User updated');
      setModal(false);
      refetch();
    } catch (err) {
      setFormErr(extractError(err));
    }
  };

  const handleDelete = async (u) => {
    if (!confirm(`Delete user "${u.name}"? This cannot be undone.`)) return;
    try {
      await del(u._id);
      toast.success('User removed');
      refetch();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const users = data?.users || [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <div className="relative">
            <FiSearch size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..." className="input pl-9 py-2 w-64 text-sm" />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="input py-2 w-40 text-sm"
          >
            <option value="">All roles</option>
            <option value="customer">Customers</option>
            <option value="vendor">Vendors</option>
            <option value="admin">Admins</option>
          </select>
        </div>
        <p className="text-sm text-gray-400">{data?.total || 0} users total</p>
      </div>

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['User', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map((h) => (
                    <th key={h} className="th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.length === 0 && (
                  <tr><td colSpan={6} className="td text-center text-gray-400 py-10">No users found</td></tr>
                )}
                {users.map((u) => (
                  <tr key={u._id} className="table-row">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-action-primary/10 text-action-primary font-bold text-sm flex items-center justify-center flex-shrink-0">
                          {u.name[0].toUpperCase()}
                        </div>
                        <span className="font-medium">{u.name}</span>
                      </div>
                    </td>
                    <td className="td text-gray-500">{u.email}</td>
                    <td className="td">
                      <span className={`badge ${u.role === 'vendor' ? 'bg-purple-100 text-purple-700' : u.isAdmin ? 'bg-action-primary/10 text-action-primary' : 'bg-gray-100 text-gray-600'}`}>
                        {u.role === 'vendor'
                          ? 'Vendor'
                          : u.isAdmin
                            ? <span className="flex items-center gap-1"><FiShield size={10} /> Admin</span>
                            : 'Customer'}
                      </span>
                    </td>
                    <td className="td">
                      <span className={`badge ${u.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                        {u.isActive !== false ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="td text-gray-400 text-xs">{formatDate(u.createdAt)}</td>
                    <td className="td">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(u)}
                          className="p-2 text-gray-400 hover:text-action-primary hover:bg-action-primary/10 rounded-lg transition-colors">
                          <FiEdit2 size={14} />
                        </button>
                        {!u.isAdmin && (
                          <button onClick={() => handleDelete(u)}
                            className="p-2 text-gray-400 hover:text-danger hover:bg-red-50 rounded-lg transition-colors">
                            <FiTrash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={data?.pages || 1} onPage={setPage} />
        </>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Edit User">
        {formErr && <Alert type="error" className="mb-4">{formErr}</Alert>}
        <div className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isAdmin} onChange={(e) => setForm({ ...form, isAdmin: e.target.checked })} className="w-4 h-4 accent-action-primary" />
              <span className="text-sm font-medium">Admin privileges</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="w-4 h-4 accent-action-primary" />
              <span className="text-sm font-medium">Account active</span>
            </label>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={handleUpdate} disabled={saving} className="btn-primary flex-1 py-2.5">
            {saving ? 'Saving...' : 'Update User'}
          </button>
          <button onClick={() => setModal(false)} className="btn-ghost px-5">Cancel</button>
        </div>
      </Modal>
    </div>
  );
}

