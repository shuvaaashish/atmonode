import { ChevronDown, Share2 } from 'lucide-react'

export default function AccessPage({
  ownerNodes,
  users,
  selectedNodeId,
  setSelectedNodeId,
  selectedUserId,
  setSelectedUserId,
  selectedRole,
  setSelectedRole,
  submittingGrant,
  grantMessage,
  grantMsgType,
  selectedNodeObj,
  onGrantAccess,
  onNavigate,
}) {
  const accessEntries = selectedNodeObj?.access_entries ?? []

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Access sharing</h1>
          <p>Grant other registered users permission to view or manage your nodes.</p>
        </div>
      </header>

      <div className="access-panel panel">
        <div className="section-head">
          <h2>Grant node access permissions</h2>
        </div>

        {ownerNodes.length === 0 ? (
          <div className="empty-state compact">
            <p>
              You do not currently own any nodes to share. Register a node first under the Nodes
              tab.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('nodes')}
            >
              Go to nodes
            </button>
          </div>
        ) : (
          <form className="form-stack" onSubmit={onGrantAccess}>
            <div className="field">
              <label htmlFor="grant-node">Select owned node</label>
              <div className="select-wrap">
                <select
                  id="grant-node"
                  className="select"
                  value={selectedNodeId}
                  onChange={(e) => setSelectedNodeId(e.target.value)}
                >
                  {ownerNodes.map((node) => (
                    <option key={node.id} value={node.id}>
                      {node.name} ({node.location})
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" className="select-chevron" />
              </div>
            </div>

            <div className="field">
              <label htmlFor="grant-user">Target user email</label>
              <div className="select-wrap">
                <select
                  id="grant-user"
                  className="select"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  disabled={users.length === 0}
                >
                  {users.length === 0 ? (
                    <option value="">No other registered users found</option>
                  ) : (
                    users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.email}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown size={16} aria-hidden="true" className="select-chevron" />
              </div>
            </div>

            <div className="field">
              <label htmlFor="grant-role">Access role level</label>
              <div className="select-wrap">
                <select
                  id="grant-role"
                  className="select"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                >
                  <option value="viewer">Viewer (Read-only dashboard)</option>
                  <option value="editor">Editor (Read + Push readings)</option>
                  <option value="owner">Owner (Full administrative control)</option>
                </select>
                <ChevronDown size={16} aria-hidden="true" className="select-chevron" />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={!selectedNodeId || !selectedUserId || submittingGrant}
            >
              {submittingGrant ? 'Updating permissions...' : 'Grant access permissions'}
            </button>

            {grantMessage && (
              <div
                className={`banner ${grantMsgType === 'success' ? 'success' : 'error'}`}
                role={grantMsgType === 'success' ? 'status' : 'alert'}
              >
                {grantMessage}
              </div>
            )}
          </form>
        )}

        {accessEntries.length > 0 && (
          <div className="access-entries">
            <h3>
              Active shared access entries
              <span className="access-entries-icon" aria-hidden="true">
                <Share2 size={14} />
              </span>
            </h3>
            {accessEntries.map((entry) => {
              const entryUser = users.find((u) => u.id === entry.user)
              return (
                <div className="access-entry" key={entry.id}>
                  <span>{entryUser ? entryUser.email : `User #${entry.user}`}</span>
                  <strong>{entry.role}</strong>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
