import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { ArrowLeft, ArrowUpRight, Search, X } from 'lucide-react'
import { projects } from '../../data/projects'
import {
  slugifyToolName,
  techStackPageData,
  type TechLevel,
  type TechPageItem,
} from '../../data/techStack'
import { useReducedMotion } from '../../lib/motion'
import { sfx } from '../../lib/sfx'

type CustomStyle = CSSProperties & Record<string, string | number>
type TechStackPageProps = {
  onNavigateHome: () => void
  onNavigateSection: () => void
  onNavigateProject: (id: string) => void
}

function handleInternalLink(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.currentTarget.target === '_blank'
  ) return
  event.preventDefault()
  navigate()
}

function TechIcon({ item, size = 44 }: { item: TechPageItem; size?: number }) {
  if (item.icon === 'lucide' && item.lucideIcon) {
    const Icon = item.lucideIcon
    return <Icon size={size} aria-hidden="true" />
  }
  if (item.icon === 'simple' && item.simpleIcon) {
    const Icon = item.simpleIcon
    return <Icon size={size} aria-hidden="true" />
  }
  return null
}

function DetailCard({ item, category, onNavigateProject, mobile = false }: {
  item: TechPageItem
  category: string
  onNavigateProject: (id: string) => void
  mobile?: boolean
}) {
  const projectNames = (item.projects ?? [])
    .map((id) => projects.find((project) => project.id === id))
    .filter((project): project is (typeof projects)[number] => Boolean(project))

  return (
    <aside
      className={mobile ? 'tkp-detail tkp-detail-mobile' : 'tkp-detail tkp-detail-desktop'}
      style={{ '--b': item.color } as CustomStyle}
      aria-label={`${item.name} details`}
    >
      <div className="tkp-detail-icon"><TechIcon item={item} size={70} /></div>
      <p className="tkp-detail-category">{category}</p>
      <h3>{item.name}</h3>
      <span className={`tkp-level tkp-level-${item.level}`}>{item.level}</span>
      <p className="tkp-detail-description">{item.description}</p>
      {item.usedFor && (
        <div className="tkp-detail-used">
          <p>Used for</p>
          <span>{item.usedFor}</span>
        </div>
      )}
      {projectNames.length > 0 && (
        <div className="tkp-projects">
          <p>Used in</p>
          <div>
            {projectNames.map((project) => (
              <a
                key={project.id}
                href={`/projects/${project.id}/`}
                onClick={(event) => handleInternalLink(event, () => onNavigateProject(project.id))}
              >
                {project.name}
              </a>
            ))}
          </div>
        </div>
      )}
      {item.url && (
        <a
          className="tkp-site"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Official site <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      )}
    </aside>
  )
}

export const TechStackPage = ({ onNavigateHome, onNavigateSection, onNavigateProject }: TechStackPageProps) => {
  const reducedMotion = useReducedMotion()
  const [category, setCategory] = useState('All')
  const [level, setLevel] = useState<TechLevel | 'All'>('All')
  const [search, setSearch] = useState('')
  const [selectedName, setSelectedName] = useState(techStackPageData[0]?.items[0]?.name ?? '')
  const [hoveredName, setHoveredName] = useState<string | null>(null)
  const [entered, setEntered] = useState(false)
  const gridRef = useRef<HTMLDivElement>(null)

  const allItems = techStackPageData.flatMap((group) =>
    group.items.map((item) => ({ item, category: group.category, groupId: group.id })),
  )
  const query = search.trim().toLowerCase()
  const filtered = allItems.filter(({ item, category: itemCategory }) =>
    (category === 'All' || itemCategory === category) &&
    (level === 'All' || item.level === level) &&
    (!query || item.name.toLowerCase().includes(query) || item.usedFor?.toLowerCase().includes(query)),
  )

  const total = allItems.length
  const groups = techStackPageData.map((group) => ({
    ...group,
    matches: filtered.filter(({ item }) => group.items.includes(item)).map(({ item }) => item),
  })).filter((group) => group.matches.length > 0)

  const activeEntry =
    allItems.find(({ item }) => item.name === (hoveredName ?? selectedName)) ??
    allItems.find(({ item }) => filtered.some((match) => match.item === item)) ??
    allItems[0]

  useEffect(() => {
    const hash = window.location.hash
    if (!hash.startsWith('#tool-')) return
    const slug = decodeURIComponent(hash.slice(1).replace(/^tool-/, ''))
    const match = allItems.find(({ item }) => slugifyToolName(item.name) === slug)
    if (!match) return
    setSelectedName(match.item.name)
    setHoveredName(null)
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`tool-${slug}`)?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    if (reducedMotion || !gridRef.current || !('IntersectionObserver' in window)) {
      if (reducedMotion) setEntered(true)
      return
    }
    const observer = new IntersectionObserver((entries, obs) => {
      if (!entries[0].isIntersecting) return
      setEntered(true)
      obs.disconnect()
    }, { threshold: 0.15 })
    observer.observe(gridRef.current)
    return () => observer.disconnect()
  }, [reducedMotion])

  const pinTool = (item: TechPageItem) => {
    setSelectedName(item.name)
    setHoveredName(null)
    const slug = slugifyToolName(item.name)
    window.history.replaceState(null, '', `${window.location.pathname}#tool-${slug}`)
    sfx.click()
  }

  const aim = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch') return
    const el = event.currentTarget
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    el.style.setProperty('--x', `${event.clientX - rect.left}px`)
    el.style.setProperty('--y', `${event.clientY - rect.top}px`)
    el.style.setProperty('--ry', `${(px - 0.5) * 36}deg`)
    el.style.setProperty('--rx', `${(0.5 - py) * 36}deg`)
  }

  const rest = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const el = event.currentTarget
    el.style.setProperty('--x', '-300px')
    el.style.setProperty('--y', '-300px')
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  const clearFilters = () => {
    setCategory('All')
    setLevel('All')
    setSearch('')
  }

  return (
    <main className="tkp-page">
      <div className="tkp-shell">
        <a className="tkp-return" href="/" onClick={(event) => handleInternalLink(event, onNavigateHome)}>
          <ArrowLeft size={16} aria-hidden="true" /> Return to portfolio
        </a>

        <header className="tkp-intro" aria-labelledby="tkp-title">
          <p className="tkp-eyebrow">FULL STACK INVENTORY</p>
          <h1 id="tkp-title">Tech Stack</h1>
          <p className="tkp-lede">Tools I use to design, build, ship, and troubleshoot websites and booking systems.</p>
          <p className="tkp-count">{total} tools across {techStackPageData.length} areas</p>
        </header>

        <section className="tkp-controls" aria-label="Tech stack filters">
          <div className="tkp-filter-row" aria-label="Category filter">
            {['All', ...techStackPageData.map((group) => group.category)].map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={category === name}
                onClick={() => {
                  setCategory(name)
                  sfx.swap()
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="tkp-filter-row" aria-label="Level filter">
            {(['All', 'daily', 'regular', 'learning'] as const).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={level === name}
                onClick={() => {
                  setLevel(name)
                  sfx.swap()
                }}
              >
                {name === 'All' ? 'All levels' : name[0].toUpperCase() + name.slice(1)}
              </button>
            ))}
          </div>
          <label className="tkp-search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Search tools</span>
            <input
              type="search"
              value={search}
              placeholder="Search tools"
              onChange={(event) => {
                setSearch(event.target.value)
                sfx.tick()
              }}
            />
            {search && (
              <button type="button" aria-label="Clear search" onClick={() => setSearch('')}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </label>
        </section>

        <p className="tkp-live sr-only" aria-live="polite">{filtered.length} tools shown</p>

        {activeEntry && (
          <>
            {<DetailCard
              item={activeEntry.item}
              category={activeEntry.category}
              onNavigateProject={onNavigateProject}
              mobile
            />}
          </>
        )}

        {groups.length > 0 ? (
          <div className="tkp-layout" ref={gridRef} data-entered={entered ? 'yes' : 'no'}>
            <div className="tkp-results">
              {groups.map((group) => (
                <section className="tkp-group" key={group.id} aria-labelledby={`tkp-${group.id}`}>
                  <header className="tkp-group-head">
                    <h2 id={`tkp-${group.id}`}>{group.category}</h2>
                    {group.blurb && <p>{group.blurb}</p>}
                  </header>
                  <div className="tkp-grid">
                    {group.matches.map((item, index) => (
                      <button
                        key={item.name}
                        id={`tool-${slugifyToolName(item.name)}`}
                        type="button"
                        className="tkp-tile"
                        style={{ '--b': item.color, '--i': index } as CustomStyle}
                        aria-label={item.name}
                        aria-pressed={selectedName === item.name}
                        onPointerEnter={() => setHoveredName(item.name)}
                        onPointerMove={aim}
                        onPointerLeave={(event) => {
                          rest(event)
                          setHoveredName(null)
                        }}
                        onFocus={() => setHoveredName(item.name)}
                        onBlur={() => setHoveredName(null)}
                        onClick={() => pinTool(item)}
                        onKeyDown={(event) => {
                          if (event.key !== 'Enter' && event.key !== ' ') return
                          event.preventDefault()
                          pinTool(item)
                        }}
                      >
                        <TechIcon item={item} size={44} />
                        <span>{item.name}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            {activeEntry && (
              <DetailCard item={activeEntry.item} category={activeEntry.category} onNavigateProject={onNavigateProject} />
            )}
          </div>
        ) : (
          <section className="tkp-empty" aria-label="No matching tools">
            <h2>No tools match those filters</h2>
            <p>Try another level, category, or search term.</p>
            <button type="button" onClick={clearFilters}>Clear filters</button>
          </section>
        )}

        <section className="tkp-legend" aria-label="Experience level legend">
          {(['daily', 'regular', 'learning'] as const).map((name) => (
            <div key={name}>
              <span className={`tkp-level tkp-level-${name}`}>{name}</span>
              <p>{name === 'daily' ? 'Used regularly in current builds' : name === 'regular' ? 'Used for specific projects or labs' : 'Learning and using in school work'}</p>
            </div>
          ))}
        </section>

        <footer className="tkp-footer">
          <a href="/" onClick={(event) => handleInternalLink(event, onNavigateHome)}>
            <ArrowLeft size={16} aria-hidden="true" /> Return to portfolio
          </a>
          <a href="/#stack" onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onNavigateSection()
          }}>
            Back to the Tech-Stack section
          </a>
        </footer>
      </div>
    </main>
  )
}
