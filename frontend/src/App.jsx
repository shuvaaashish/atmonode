import { useCallback, useEffect, useMemo, useState } from 'react'
import { Cpu, LayoutDashboard, LogOut, Share2 } from 'lucide-react'
import './App.css'
import api from './api'
import Auth from './auth'
import Brand from './components/Brand'
import AccessPage from './pages/AccessPage'
import DashboardPage from './pages/DashboardPage'
import NodesPage from './pages/NodesPage'

const NODES_API_URL = '/api/nodes/'
const READINGS_API_URL = '/api/readings/'
const USERS_API_URL = '/api/users/'

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem('authToken')),
  )
  const [user, setUser] = useState(() => {
    const email = localStorage.getItem('userEmail')
    return email ? { email } : null
  })

  const [readings, setReadings] = useState([])
  const [nodes, setNodes] = useState([])
  const [users, setUsers] = useState([])
  const [currentUserId, setCurrentUserId] = useState(null)

  const [selectedLocation, setSelectedLocation] = useState('')
  const [selectedNodeId, setSelectedNodeId] = useState('')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedRole, setSelectedRole] = useState('viewer')

  const [activeTab, setActiveTab] = useState('dashboard')
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('authToken')))
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  const [lastSyncedAt, setLastSyncedAt] = useState(null)

  // Node form state
  const [newNodeName, setNewNodeName] = useState('')
  const [newNodeUid, setNewNodeUid] = useState('')
  const [newNodeLocation, setNewNodeLocation] = useState('')
  const [creatingNode, setCreatingNode] = useState(false)
  const [nodeMsg, setNodeMsg] = useState('')
  const [nodeMsgType, setNodeMsgType] = useState('error')

  // Access grant state
  const [submittingGrant, setSubmittingGrant] = useState(false)
  const [grantMessage, setGrantMessage] = useState('')
  const [grantMsgType, setGrantMsgType] = useState('error')

  const handleLogout = useCallback(() => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('userEmail')
    setIsAuthenticated(false)
    setUser(null)
    setReadings([])
    setNodes([])
    setUsers([])
    setCurrentUserId(null)
    setSelectedLocation('')
    setSelectedNodeId('')
    setSelectedUserId('')
    setActiveTab('dashboard')
    setError('')
    setLastSyncedAt(null)
    setNodeMsg('')
    setGrantMessage('')
    setLoading(false)
    setSyncing(false)
  }, [])

  const loadDashboardMeta = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const [profileRes, nodesRes, usersRes] = await Promise.all([
        api.get('/auth/users/me/'),
        api.get(NODES_API_URL),
        api.get(USERS_API_URL),
      ])

      const nodeData = Array.isArray(nodesRes.data)
        ? nodesRes.data
        : Array.isArray(nodesRes.data?.results)
          ? nodesRes.data.results
          : []

      const userData = Array.isArray(usersRes.data)
        ? usersRes.data
        : Array.isArray(usersRes.data?.results)
          ? usersRes.data.results
          : []

      setCurrentUserId(profileRes.data?.id ?? null)
      setNodes(nodeData)
      setUsers(userData)

      const availableLocations = [...new Set(nodeData.map((node) => node.location).filter(Boolean))]
      if (availableLocations.length > 0) {
        setSelectedLocation((prev) =>
          availableLocations.includes(prev) ? prev : availableLocations[0],
        )
      }
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout()
        return
      }
      setError('Failed to load system metadata.')
    } finally {
      setLoading(false)
    }
  }, [handleLogout])

  const fetchReadings = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAuthenticated || !selectedLocation) return
      try {
        if (!silent) setSyncing(true)
        const response = await api.get(READINGS_API_URL, {
          params: { location: selectedLocation },
        })
        const data = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.results)
            ? response.data.results
            : []

        setReadings(data)
        setLastSyncedAt(Date.now())
        setError('')
      } catch (err) {
        if (err.response?.status === 401) {
          handleLogout()
          return
        }
        if (!silent) setError('Failed to fetch telemetry data.')
      } finally {
        if (!silent) setSyncing(false)
      }
    },
    [isAuthenticated, selectedLocation, handleLogout],
  )

  useEffect(() => {
    if (!isAuthenticated) return
    loadDashboardMeta()
  }, [isAuthenticated, loadDashboardMeta])

  useEffect(() => {
    if (!isAuthenticated || !selectedLocation) {
      setReadings([])
      return
    }

    fetchReadings({ silent: false })

    const pollTimer = setInterval(() => {
      fetchReadings({ silent: true })
    }, 10000)

    return () => clearInterval(pollTimer)
  }, [isAuthenticated, selectedLocation, fetchReadings])

  const ownerNodes = useMemo(
    () =>
      nodes.filter((node) => {
        if (!currentUserId) return false
        if (node.owner === currentUserId) return true
        return (node.access_entries ?? []).some(
          (entry) => entry.user === currentUserId && entry.role === 'owner',
        )
      }),
    [nodes, currentUserId],
  )

  const ownerNodeIds = useMemo(() => new Set(ownerNodes.map((node) => node.id)), [ownerNodes])

  const locationOptions = useMemo(
    () => [...new Set(nodes.map((node) => node.location).filter(Boolean))],
    [nodes],
  )

  useEffect(() => {
    if (ownerNodes.length > 0) {
      setSelectedNodeId((prev) =>
        ownerNodes.some((node) => String(node.id) === prev) ? prev : String(ownerNodes[0].id),
      )
    } else {
      setSelectedNodeId('')
    }
  }, [ownerNodes])

  useEffect(() => {
    if (users.length > 0) {
      setSelectedUserId((prev) =>
        users.some((option) => String(option.id) === prev) ? prev : String(users[0].id),
      )
    } else {
      setSelectedUserId('')
    }
  }, [users])

  const handleAuthSuccess = ({ token, email }) => {
    localStorage.setItem('authToken', token)
    localStorage.setItem('userEmail', email)
    setUser({ email })
    setLoading(true)
    setIsAuthenticated(true)
    setActiveTab('dashboard')
  }

  const handleLocationChange = (location) => {
    setSelectedLocation(location)
    setReadings([])
    setLastSyncedAt(null)
  }

  const handleCreateNode = async (e) => {
    e.preventDefault()
    if (!newNodeName || !newNodeUid || !newNodeLocation) return

    try {
      setCreatingNode(true)
      setNodeMsg('')
      const { data } = await api.post(NODES_API_URL, {
        name: newNodeName,
        device_uid: newNodeUid,
        location: newNodeLocation,
      })

      setNodeMsg(`Registered node "${data.name}" successfully.`)
      setNodeMsgType('success')
      setNewNodeName('')
      setNewNodeUid('')
      setNewNodeLocation('')
      await loadDashboardMeta()
      handleLocationChange(data.location)
    } catch {
      setNodeMsg('Error registering node.')
      setNodeMsgType('error')
    } finally {
      setCreatingNode(false)
    }
  }

  const handleGrantAccess = async (e) => {
    e.preventDefault()
    if (!selectedNodeId || !selectedUserId) return

    try {
      setSubmittingGrant(true)
      setGrantMessage('')
      await api.post(`/api/nodes/${selectedNodeId}/grant-access/`, {
        user: Number(selectedUserId),
        role: selectedRole,
      })

      setGrantMessage('Permissions granted successfully.')
      setGrantMsgType('success')
      await loadDashboardMeta()
    } catch {
      setGrantMessage('Failed to grant access.')
      setGrantMsgType('error')
    } finally {
      setSubmittingGrant(false)
    }
  }

  if (!isAuthenticated) {
    return <Auth onAuthSuccess={handleAuthSuccess} />
  }

  const selectedNodeObj = ownerNodes.find((n) => String(n.id) === selectedNodeId)
  const userInitial = (user?.email || '?').trim().charAt(0).toUpperCase()

  const tabs = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard size={16} aria-hidden="true" />,
    },
    { id: 'nodes', label: 'Nodes', icon: <Cpu size={16} aria-hidden="true" />, count: nodes.length },
    { id: 'grant', label: 'Access', icon: <Share2 size={16} aria-hidden="true" /> },
  ]

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Brand />

          <nav className="main-nav" aria-label="Primary">
            {tabs.map(({ id, label, icon, count }) => (
              <button
                key={id}
                type="button"
                className={`nav-tab ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
              >
                {icon}
                <span>{label}</span>
                {count !== undefined && <span className="nav-count">{count}</span>}
              </button>
            ))}
          </nav>

          <div className="user-area">
            <span className="user-chip" title={user?.email}>
              <span className="user-avatar" aria-hidden="true">
                {userInitial}
              </span>
              <span className="user-email">{user?.email}</span>
            </span>
            <button
              type="button"
              className="btn btn-ghost logout-btn"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={15} aria-hidden="true" />
              <span className="logout-label">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        {activeTab === 'dashboard' && (
          <DashboardPage
            selectedLocation={selectedLocation}
            onLocationChange={handleLocationChange}
            locationOptions={locationOptions}
            readings={readings}
            loading={loading}
            error={error}
            lastSyncedAt={lastSyncedAt}
            syncing={syncing}
            onRefresh={() => fetchReadings({ silent: false })}
            onRetry={() => {
              loadDashboardMeta()
              if (selectedLocation) fetchReadings({ silent: false })
            }}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'nodes' && (
          <NodesPage
            nodes={nodes}
            ownerNodeIds={ownerNodeIds}
            newNodeName={newNodeName}
            setNewNodeName={setNewNodeName}
            newNodeUid={newNodeUid}
            setNewNodeUid={setNewNodeUid}
            newNodeLocation={newNodeLocation}
            setNewNodeLocation={setNewNodeLocation}
            creatingNode={creatingNode}
            nodeMsg={nodeMsg}
            nodeMsgType={nodeMsgType}
            onCreateNode={handleCreateNode}
          />
        )}

        {activeTab === 'grant' && (
          <AccessPage
            ownerNodes={ownerNodes}
            users={users}
            selectedNodeId={selectedNodeId}
            setSelectedNodeId={setSelectedNodeId}
            selectedUserId={selectedUserId}
            setSelectedUserId={setSelectedUserId}
            selectedRole={selectedRole}
            setSelectedRole={setSelectedRole}
            submittingGrant={submittingGrant}
            grantMessage={grantMessage}
            grantMsgType={grantMsgType}
            selectedNodeObj={selectedNodeObj}
            onGrantAccess={handleGrantAccess}
            onNavigate={setActiveTab}
          />
        )}
      </main>
    </div>
  )
}
