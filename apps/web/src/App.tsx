import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Activity, ArrowDownRight, ArrowUpRight, Bell, GitBranch, GitPullRequest, Github, LayoutDashboard, Search, Settings2, ShieldCheck, Users, CircleDot, Clock3, CheckCircle2, MoreHorizontal, Plus } from 'lucide-react'

const samplePullRequests = [
  { id: '#248', title: 'Add webhook retry handling for GitHub events', repo: 'devflow/api', author: 'AM', name: 'Alex Morgan', age: '2h ago', status: 'Review needed', tone: 'amber', reviewers: ['AM', 'SK'] },
  { id: '#246', title: 'Refactor workspace membership permissions', repo: 'devflow/api', author: 'SK', name: 'Sarah Kim', age: '5h ago', status: 'Changes requested', tone: 'rose', reviewers: ['SK', 'JD'] },
  { id: '#241', title: 'Build repository activity timeline', repo: 'devflow/web', author: 'JD', name: 'Jordan Davis', age: 'Yesterday', status: 'Approved', tone: 'green', reviewers: ['JD', 'AM'] },
  { id: '#239', title: 'Update API error response contract', repo: 'devflow/api', author: 'ML', name: 'Maya Lee', age: 'Yesterday', status: 'Draft', tone: 'slate', reviewers: ['ML'] },
]

const events = [
  { initials: 'SK', color: 'violet', text: 'Sarah Kim requested changes on', target: 'PR #246', time: '18 min ago' },
  { initials: 'AM', color: 'blue', text: 'Alex Morgan opened', target: 'PR #248', time: '42 min ago' },
  { initials: 'JD', color: 'green', text: 'Jordan Davis merged', target: 'PR #237', time: '2 hours ago' },
  { initials: 'ML', color: 'orange', text: 'Maya Lee pushed 3 commits to', target: 'feature/activity-feed', time: '3 hours ago' },
]

function Metric({ label, value, change, icon: Icon, positive = true }: { label: string; value: string; change: string; icon: typeof GitPullRequest; positive?: boolean }) {
  return <article className="metric-card">
    <div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={17} /></span></div>
    <div className="metric-value">{value}</div>
    <div className={positive ? 'metric-change positive' : 'metric-change negative'}>{positive ? <ArrowUpRight size={14}/> : <ArrowDownRight size={14}/>} {change} <span>vs last week</span></div>
  </article>
}

type ApiIssue = { id: string; number: number; title: string; state: 'OPEN' | 'CLOSED'; authorLogin: string; url: string; repository: { fullName: string }; updatedAt: string };
type ApiRepository = { id: string; fullName: string; defaultBranch: string; url: string; createdAt: string };
type ApiPullRequest = {
  id: string; number: number; title: string; url: string; state: 'OPEN' | 'CLOSED' | 'MERGED';
  authorLogin: string; url: string; isDraft: boolean; updatedAt: string;
  reviews: { state: string; reviewerLogin: string }[];
  repository: { fullName: string };
};
const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api';

function App() {
  const [pullRequests, setPullRequests] = useState<Array<{ id: string; title: string; url: string; repo: string; author: string; name: string; age: string; status: string; tone: string; reviewers: string[] }>>(samplePullRequests);
  const [metrics, setMetrics] = useState<{ openPullRequests: number; awaitingReview: number; mergedThisWeek: number; averageTimeToMergeHours: number | null; connectedRepositories: number }>({ openPullRequests: 0, awaitingReview: 0, mergedThisWeek: 0, averageTimeToMergeHours: null, connectedRepositories: 0 });
  const [apiStatus, setApiStatus] = useState('Connecting to API…');
  const [issues, setIssues] = useState<ApiIssue[]>([]);
  const [repositories, setRepositories] = useState<ApiRepository[]>([]);
  const [activity, setActivity] = useState<{ initials: string; color: string; text: string; target: string; time: string }[]>([]);
  const [activeView, setActiveView] = useState('overview');
  const [showWorkspaceForm, setShowWorkspaceForm] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceSlug, setWorkspaceSlug] = useState('');
  const [workspaceError, setWorkspaceError] = useState('');
  const [workspaceSaving, setWorkspaceSaving] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  useEffect(() => {
    let cancelled = false;
    async function loadWorkspace() {
      try {
        const workspaceResponse = await fetch(`${API_BASE}/workspaces`);
        if (!workspaceResponse.ok) throw new Error('Could not load workspaces');
        const workspaces = await workspaceResponse.json();
        if (!Array.isArray(workspaces) || workspaces.length === 0) { setApiStatus('API connected · No workspace seeded'); return; }
        const workspaceId = workspaces[0].id;
        const responses = await Promise.all([
          fetch(`${API_BASE}/workspaces/${workspaceId}/analytics/overview`),
          fetch(`${API_BASE}/workspaces/${workspaceId}/pull-requests?limit=20`),
          fetch(`${API_BASE}/workspaces/${workspaceId}/issues?limit=50`),
          fetch(`${API_BASE}/workspaces/${workspaceId}/repositories`),
          fetch(`${API_BASE}/workspaces/${workspaceId}/activity?limit=20`),
        ]);
        if (responses.some((response) => !response.ok)) throw new Error('Could not load workspace data');
        const analytics = await responses[0].json();
        const prResult = await responses[1].json();
        const issueResult = await responses[2].json();
        const repositoryResult = await responses[3].json();
        const activityResult = await responses[4].json();
        if (cancelled) return;
        setMetrics(analytics);
        const mapped = (prResult.data as ApiPullRequest[]).map((pr) => {
          const reviewState = pr.reviews?.[0]?.state;
          const status = pr.isDraft ? 'Draft' : pr.state === 'MERGED' ? 'Merged' : pr.state === 'CLOSED' ? 'Closed' : reviewState === 'APPROVED' ? 'Approved' : reviewState === 'CHANGES_REQUESTED' ? 'Changes requested' : 'Review needed';
          const hours = Math.max(0, Math.floor((Date.now() - new Date(pr.updatedAt).getTime()) / 3600000));
          const age = hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
          return { id: `#${pr.number}`, title: pr.title, url: pr.url, repo: pr.repository.fullName, author: pr.authorLogin.slice(0, 2).toUpperCase(), name: pr.authorLogin, age, status, tone: status === 'Approved' || status === 'Merged' ? 'green' : status === 'Changes requested' ? 'rose' : status === 'Draft' ? 'slate' : 'amber', reviewers: (pr.reviews ?? []).slice(0, 2).map((review) => review.reviewerLogin.slice(0, 2).toUpperCase()) };
        });
        setPullRequests(mapped);
        setIssues(issueResult.data as ApiIssue[]);
        setRepositories(repositoryResult as ApiRepository[]);
        setActivity((activityResult.data as { actor: string; verb: string; subject: string; number: number | null; title: string | null; repository: string; receivedAt: string }[]).map((event) => ({ initials: event.actor.slice(0, 2).toUpperCase(), color: event.subject === 'issue' ? 'orange' : 'violet', text: `${event.actor} ${event.verb.replaceAll('_', ' ')} ${event.subject}`, target: event.number ? `#${event.number} · ${event.title ?? ''}` : event.repository, time: new Date(event.receivedAt).toLocaleString() })));
        setApiStatus(`Live API · ${workspaces[0].name}`);
      } catch { if (!cancelled) setApiStatus('Demo preview · Start API and seed database for live data'); }
    }
    void loadWorkspace();
    return () => { cancelled = true; };
  }, []);
  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorkspaceSaving(true);
    setWorkspaceError('');
    try {
      const response = await fetch(`${API_BASE}/workspaces`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: workspaceName.trim(), slug: workspaceSlug.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Could not create workspace');
      window.location.reload();
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Could not create workspace');
    } finally { setWorkspaceSaving(false); }
  }

  const filteredPullRequests = useMemo(() => {
    return pullRequests.filter((pr) => {
      const matchesFilter =
        activeFilter === 'All' ||
        (activeFilter === 'Needs review' && pr.status === 'Review needed') ||
        (activeFilter === 'Approved' && pr.status === 'Approved') ||
        (activeFilter === 'Draft' && pr.status === 'Draft')
      const query = searchQuery.trim().toLowerCase()
      const matchesSearch =
        query.length === 0 ||
        pr.title.toLowerCase().includes(query) ||
        pr.repo.toLowerCase().includes(query) ||
        pr.id.toLowerCase().includes(query)
      return matchesFilter && matchesSearch
    })
  }, [activeFilter, searchQuery])

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><GitBranch size={19}/></div><span>devflow</span><span className="brand-beta">BETA</span></div>
      <div className="workspace-switch"><div className="workspace-avatar">A</div><div><strong>DevFlow workspace</strong><small>{apiStatus}</small></div><MoreHorizontal size={18}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        <a className="nav-item active"><LayoutDashboard size={17}/> Overview</a>
        <a className="nav-item"><GitPullRequest size={17}/> Pull requests <span className="nav-count">12</span></a>
        <a className="nav-item"><CircleDot size={17}/> Issues <span className="nav-count">8</span></a>
        <a className="nav-item"><GitBranch size={17}/> Repositories</a>
        <a className="nav-item"><Users size={17}/> Team</a>
      </nav>
      <div className="nav-label insights-label">INSIGHTS</div>
      <nav><a className="nav-item"><Activity size={17}/> Analytics</a><a className="nav-item"><Clock3 size={17}/> Cycle time</a></nav>
      <div className="sidebar-bottom"><div className="sync-card"><div className="sync-icon"><ShieldCheck size={17}/></div><strong>{apiStatus.startsWith('Live API') ? 'Connected to API' : 'Demo preview'}</strong><p>{apiStatus}</p></div><a className="nav-item"><Settings2 size={17}/> Settings</a><div className="profile"><div className="profile-avatar">PM</div><div><strong>Parth Modase</strong><small>Workspace admin</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> <strong>Overview</strong></div><div className="top-actions"><label className="search-box"><Search size={15}/><input aria-label="Search pull requests" placeholder="Search pull requests..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} /></label><button className="icon-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">PM</div></div></header>
      <div className="page-wrap">
        <section className="welcome-row"><div><div className="eyebrow">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}</div><h1>Engineering overview<span>.</span></h1><p>Here's what's happening across your engineering workspace.</p></div><button className="primary-button" onClick={() => setShowWorkspaceForm(true)}><Plus size={16}/> Create workspace</button></section>
        <div className="view-tabs">{[{id:'overview',label:'Overview'},{id:'pull-requests',label:'Pull requests'},{id:'issues',label:'Issues'},{id:'repositories',label:'Repositories'},{id:'activity',label:'Activity'}].map((view) => <button key={view.id} className={activeView === view.id ? 'view-tab selected' : 'view-tab'} onClick={() => setActiveView(view.id)}>{view.label}</button>)}</div>
        {activeView === 'overview' ? <>
        <section className="metrics-grid">
          <Metric label="Open pull requests" value={String(metrics.openPullRequests)} change={apiStatus.startsWith('Live API') ? 'Live count' : 'Waiting for API'} icon={GitPullRequest}/>
          <Metric label="Awaiting review" value={String(metrics.awaitingReview)} change={apiStatus.startsWith('Live API') ? 'Live count' : 'Waiting for API'} icon={Clock3} positive={false}/>
          <Metric label="Merged this week" value={String(metrics.mergedThisWeek)} change={apiStatus.startsWith('Live API') ? 'Last 7 days' : 'Waiting for API'} icon={CheckCircle2}/>
          <Metric label="Avg. time to merge" value={metrics.averageTimeToMergeHours === null ? "—" : `${(metrics.averageTimeToMergeHours / 24).toFixed(1)}d`} change={apiStatus.startsWith('Live API') ? 'Historical average' : 'Waiting for API'} icon={Activity}/>
        </section>
        <section className="content-grid">
          <article className="panel pr-panel"><div className="panel-heading"><div><h2>Pull request activity</h2><p>Keep track of what needs your team's attention.</p></div><button className="text-button">View all <ArrowUpRight size={14}/></button></div><div className="filter-row">{['All', 'Needs review', 'Approved', 'Draft'].map((filter) => <button key={filter} onClick={() => setActiveFilter(filter)} className={'filter-chip ' + (activeFilter === filter ? 'selected' : '')}>{filter}</button>)}</div><div className="pr-list">{filteredPullRequests.map(pr => <div className="pr-row" key={pr.id}><div className="pr-icon"><GitPullRequest size={17}/></div><div className="pr-main"><div className="pr-title">{pr.title}</div><div className="pr-meta"><span>{pr.id}</span><span>·</span><span>{pr.repo}</span><span>·</span><span>{pr.age}</span></div></div><span className={'status-pill ' + pr.tone}>{pr.status}</span><div className="reviewer-stack">{pr.reviewers.map((r,i)=><span key={r} className={'mini-avatar avatar-' + i}>{r}</span>)}</div></div>)}</div><div className="panel-footer">Showing {filteredPullRequests.length} of {pullRequests.length} pull requests <button className="text-button">See all <ArrowUpRight size={13}/></button></div></article>
          <article className="panel activity-panel"><div className="panel-heading"><div><h2>Team activity</h2><p>Latest updates from your repositories.</p></div><button className="more-button" aria-label="More activity options"><MoreHorizontal size={18}/></button></div><div className="activity-list">{(activity.length ? activity : apiStatus.startsWith('Live API') ? [] : events).map((event,i)=><div className="event-row" key={i}><div className={'event-avatar ' + event.color}>{event.initials}</div><div className="event-copy"><p>{event.text} <strong>{event.target}</strong></p><span>{event.time}</span></div></div>)}</div><button className="activity-link" onClick={() => setActiveView('activity')}>View activity log <ArrowUpRight size={14}/></button></article>
        </section>
        <section className="bottom-note"><div className="note-icon"><Github size={18}/></div><div><strong>Bring your repositories into DevFlow</strong><p>Connect GitHub to turn pull requests, reviews, and issues into actionable engineering insights.</p></div><button className="secondary-button">Connect GitHub <ArrowUpRight size={14}/></button></section>
        </> : activeView === 'pull-requests' ? <section className="panel data-panel"><div className="panel-heading"><div><h2>Pull requests</h2><p>Latest pull requests across your workspace.</p></div><span className="data-count">{pullRequests.length} records</span></div>{pullRequests.map((pr) => <a className="data-row" href={pr.url || '#'} target={pr.url ? '_blank' : undefined} rel={pr.url ? 'noreferrer' : undefined} key={pr.id}><div className="pr-icon"><GitPullRequest size={17}/></div><div className="data-main"><strong>{pr.title}</strong><small>{pr.id} · {pr.repo} · {pr.name}</small></div><span className={'status-pill ' + pr.tone}>{pr.status}</span></a>)}</section> : activeView === 'issues' ? <section className="panel data-panel"><div className="panel-heading"><div><h2>Issues</h2><p>Track open and closed work items from connected repositories.</p></div><span className="data-count">{issues.length} records</span></div>{issues.length ? issues.map((issue) => <a className="data-row" href={issue.url} target="_blank" rel="noreferrer" key={issue.id}><div className="pr-icon"><CircleDot size={17}/></div><div className="data-main"><strong>{issue.title}</strong><small>#{issue.number} · {issue.repository.fullName} · {issue.authorLogin}</small></div><span className={'status-pill ' + (issue.state === 'OPEN' ? 'amber' : 'green')}>{issue.state === 'OPEN' ? 'Open' : 'Closed'}</span></a>) : <p className="empty-state">No issues are available yet. Connect a repository or seed the demo workspace.</p>}</section> : activeView === 'repositories' ? <section className="panel data-panel"><div className="panel-heading"><div><h2>Repositories</h2><p>Repositories connected to this workspace.</p></div><span className="data-count">{repositories.length} connected</span></div>{repositories.length ? repositories.map((repository) => <a className="data-row" href={repository.url} target="_blank" rel="noreferrer" key={repository.id}><div className="pr-icon"><GitBranch size={17}/></div><div className="data-main"><strong>{repository.fullName}</strong><small>Default branch: {repository.defaultBranch}</small></div><span className="status-pill green">Connected</span></a>) : <p className="empty-state">No repositories are connected to this workspace yet.</p>}</section> : activeView === 'activity' ? <section className="panel data-panel"><div className="panel-heading"><div><h2>Workspace activity</h2><p>Recent events received from GitHub webhooks.</p></div><span className="data-count">{activity.length} recent events</span></div>{activity.length ? activity.map((event,i) => <div className="event-row activity-feed-row" key={i}><div className={'event-avatar ' + event.color}>{event.initials}</div><div className="event-copy"><p>{event.text} <strong>{event.target}</strong></p><span>{event.time}</span></div></div>) : <p className="empty-state">No GitHub activity has been received yet. Configure a webhook for a connected repository.</p>}</section> : null}
        {showWorkspaceForm && <div className="modal-backdrop" role="presentation" onClick={() => setShowWorkspaceForm(false)}><form className="workspace-modal" onSubmit={createWorkspace} onClick={(event) => event.stopPropagation()}><div className="panel-heading"><div><h2>Create a workspace</h2><p>Start a separate space for a team or project.</p></div><button type="button" className="text-button" onClick={() => setShowWorkspaceForm(false)}>Close</button></div><label className="form-field">Workspace name<input required minLength={2} maxLength={60} value={workspaceName} onChange={(event) => { const value = event.target.value; setWorkspaceName(value); setWorkspaceSlug(value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')); }} placeholder="Engineering team"/></label><label className="form-field">Workspace slug<input required minLength={2} maxLength={40} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={workspaceSlug} onChange={(event) => setWorkspaceSlug(event.target.value)} placeholder="engineering-team"/></label>{workspaceError && <p className="form-error">{workspaceError}</p>}<button className="primary-button" type="submit" disabled={workspaceSaving}>{workspaceSaving ? 'Creating…' : 'Create workspace'}</button></form></div>}
      <footer>DevFlow <span>·</span> Engineering, in sync. <span className="footer-right">{apiStatus}</span></footer>
      </div>
    </main>
  </div>
}

export default App
