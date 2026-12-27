import { useMemo, useState } from 'react'
import { Activity, ArrowDownRight, ArrowUpRight, Bell, GitBranch, GitPullRequest, Github, LayoutDashboard, Search, Settings2, ShieldCheck, Users, CircleDot, Clock3, CheckCircle2, MoreHorizontal, Plus } from 'lucide-react'

const pullRequests = [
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

function App() {
  const [activeFilter, setActiveFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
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
      <div className="workspace-switch"><div className="workspace-avatar">A</div><div><strong>Acme Engineering</strong><small>Demo workspace</small></div><MoreHorizontal size={18}/></div>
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
      <div className="sidebar-bottom"><div className="sync-card"><div className="sync-icon"><ShieldCheck size={17}/></div><strong>Demo environment</strong><p>Sample data · GitHub not connected</p></div><a className="nav-item"><Settings2 size={17}/> Settings</a><div className="profile"><div className="profile-avatar">PM</div><div><strong>Parth Modase</strong><small>Workspace admin</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> <strong>Overview</strong></div><div className="top-actions"><label className="search-box"><Search size={15}/><input aria-label="Search pull requests" placeholder="Search pull requests..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} /></label><button className="icon-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">PM</div></div></header>
      <div className="page-wrap">
        <section className="welcome-row"><div><div className="eyebrow">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}</div><h1>Engineering overview<span>.</span></h1><p>Here's what's happening across your engineering workspace.</p></div><button className="primary-button"><Plus size={16}/> Connect repository</button></section>
        <section className="metrics-grid">
          <Metric label="Open pull requests" value="24" change="12.5%" icon={GitPullRequest}/>
          <Metric label="Awaiting review" value="08" change="2.4%" icon={Clock3} positive={false}/>
          <Metric label="Merged this week" value="18" change="8.2%" icon={CheckCircle2}/>
          <Metric label="Avg. time to merge" value="1.8d" change="14.3%" icon={Activity}/>
        </section>
        <section className="content-grid">
          <article className="panel pr-panel"><div className="panel-heading"><div><h2>Pull request activity</h2><p>Keep track of what needs your team's attention.</p></div><button className="text-button">View all <ArrowUpRight size={14}/></button></div><div className="filter-row">{['All', 'Needs review', 'Approved', 'Draft'].map((filter) => <button key={filter} onClick={() => setActiveFilter(filter)} className={'filter-chip ' + (activeFilter === filter ? 'selected' : '')}>{filter}</button>)}</div><div className="pr-list">{filteredPullRequests.map(pr => <div className="pr-row" key={pr.id}><div className="pr-icon"><GitPullRequest size={17}/></div><div className="pr-main"><div className="pr-title">{pr.title}</div><div className="pr-meta"><span>{pr.id}</span><span>·</span><span>{pr.repo}</span><span>·</span><span>{pr.age}</span></div></div><span className={'status-pill ' + pr.tone}>{pr.status}</span><div className="reviewer-stack">{pr.reviewers.map((r,i)=><span key={r} className={'mini-avatar avatar-' + i}>{r}</span>)}</div></div>)}</div><div className="panel-footer">Showing {filteredPullRequests.length} of {pullRequests.length} sample pull requests <button className="text-button">See all <ArrowUpRight size={13}/></button></div></article>
          <article className="panel activity-panel"><div className="panel-heading"><div><h2>Team activity</h2><p>Latest updates from your repositories.</p></div><button className="more-button" aria-label="More activity options"><MoreHorizontal size={18}/></button></div><div className="activity-list">{events.map((event,i)=><div className="event-row" key={i}><div className={'event-avatar ' + event.color}>{event.initials}</div><div className="event-copy"><p>{event.text} <strong>{event.target}</strong></p><span>{event.time}</span></div></div>)}</div><button className="activity-link">View activity log <ArrowUpRight size={14}/></button></article>
        </section>
        <section className="bottom-note"><div className="note-icon"><Github size={18}/></div><div><strong>Bring your repositories into DevFlow</strong><p>Connect GitHub to turn pull requests, reviews, and issues into actionable engineering insights.</p></div><button className="secondary-button">Connect GitHub <ArrowUpRight size={14}/></button></section>
        <footer>DevFlow <span>·</span> Engineering, in sync. <span className="footer-right">Demo workspace · Illustrative sample data</span></footer>
      </div>
    </main>
  </div>
}

export default App
