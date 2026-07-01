import { useQuery, useMutation } from '@apollo/client';
import { GET_USERS } from '../graphql/queries';
import { UPDATE_USER_ROLE } from '../graphql/mutations';
import { useStore } from '../stores/appStore';

export default function AdminPage() {
  const { user: currentUser } = useStore();
  const { data, loading, refetch } = useQuery(GET_USERS);
  const [updateUserRole] = useMutation(UPDATE_USER_ROLE, {
    onCompleted: () => refetch(),
  });

  const handleRoleChange = (userId: string, newRole: string) => {
    updateUserRole({ variables: { userId, role: newRole } });
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="app">
        <div className="empty-state">
          <h3>Access Denied</h3>
          <p>You need admin privileges to access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="top-bar">
        <div className="top-bar-title">Admin Panel</div>
        <div className="top-bar-actions">
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {currentUser?.email}
          </span>
        </div>
      </header>

      <main style={{ padding: '40px', maxWidth: '1000px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>User Management</h1>

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            Loading users...
          </div>
        ) : (
          <div style={{
            background: 'var(--bg-primary)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border)',
            overflow: 'hidden',
          }}>
            <table className="result-table" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg-secondary)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600 }}>Name</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600 }}>Email</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600 }}>Role</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.users?.map((user: any) => (
                  <tr key={user.id} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 16px' }}>{user.name}</td>
                    <td style={{ padding: '12px 16px' }}>{user.email}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 500,
                        background: user.role === 'admin' ? 'var(--primary)' : 'var(--bg-tertiary)',
                        color: user.role === 'admin' ? 'white' : 'var(--text-primary)',
                      }}>
                        {user.role}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        disabled={user.id === currentUser?.id}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border)',
                          background: 'var(--bg-primary)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
