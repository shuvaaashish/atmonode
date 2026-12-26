import { Cpu } from 'lucide-react'

export default function NodesPage({
  nodes,
  ownerNodeIds,
  newNodeName,
  setNewNodeName,
  newNodeUid,
  setNewNodeUid,
  newNodeLocation,
  setNewNodeLocation,
  creatingNode,
  nodeMsg,
  nodeMsgType,
  onCreateNode,
}) {
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Sensor nodes</h1>
          <p>Register new hardware and review every node you have access to.</p>
        </div>
      </header>

      <div className="stack">
        <section className="panel" aria-labelledby="register-node-title">
          <div className="section-head">
            <h2 id="register-node-title">Register new sensor node</h2>
          </div>

          <form className="node-form" onSubmit={onCreateNode}>
            <div className="field">
              <label htmlFor="node-name">Node name</label>
              <input
                id="node-name"
                className="input"
                type="text"
                placeholder="e.g. Balcony sensor"
                value={newNodeName}
                onChange={(e) => setNewNodeName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="node-uid">Device UID (MAC / Hardware ID)</label>
              <input
                id="node-uid"
                className="input"
                type="text"
                placeholder="e.g. NODE-ESP32-101"
                value={newNodeUid}
                onChange={(e) => setNewNodeUid(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="node-location">Location name</label>
              <input
                id="node-location"
                className="input"
                type="text"
                placeholder="e.g. Living Room"
                value={newNodeLocation}
                onChange={(e) => setNewNodeLocation(e.target.value)}
                required
              />
            </div>

            <div className="field-action">
              <button type="submit" className="btn btn-primary" disabled={creatingNode}>
                {creatingNode ? 'Registering...' : 'Register node'}
              </button>
            </div>
          </form>

          {nodeMsg && (
            <div
              className={`banner ${nodeMsgType === 'success' ? 'success' : 'error'} form-feedback`}
              role={nodeMsgType === 'success' ? 'status' : 'alert'}
            >
              {nodeMsg}
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="registered-nodes-title">
          <div className="section-head">
            <h2 id="registered-nodes-title">Registered sensor nodes</h2>
            <span className="chip">
              {nodes.length} {nodes.length === 1 ? 'node' : 'nodes'}
            </span>
          </div>

          {nodes.length === 0 ? (
            <div className="empty-state compact">
              <p>No sensor nodes yet. Use the form above to register your first node.</p>
            </div>
          ) : (
            <div className="node-grid">
              {nodes.map((node) => {
                const isOwner = ownerNodeIds.has(node.id)
                return (
                  <article className="node-card" key={node.id}>
                    <div className="node-card-head">
                      <span className="icon-tile" aria-hidden="true">
                        <Cpu size={17} strokeWidth={1.9} />
                      </span>
                      <div className="node-card-title">
                        <h3>{node.name}</h3>
                      </div>
                      <span className={`role-pill ${isOwner ? 'owner' : 'shared'}`}>
                        {isOwner ? 'Owner' : 'Shared'}
                      </span>
                    </div>

                    <div className="node-meta">
                      <div className="node-meta-row">
                        <span>Device UID</span>
                        <code className="node-uid">{node.device_uid}</code>
                      </div>
                      <div className="node-meta-row">
                        <span>Location</span>
                        <strong>{node.location}</strong>
                      </div>
                      <div className="node-meta-row">
                        <span>Access role</span>
                        <strong className={isOwner ? 'role-text-owner' : undefined}>
                          {isOwner ? 'Owner' : 'Shared'}
                        </strong>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
