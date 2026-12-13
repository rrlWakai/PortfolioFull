import { projects } from '../../data/projects'
import { getSeoRoute, normalizePath } from '../../data/seo'

const faqItems = [
  {
    question: 'What does a booking website cost?',
    answer:
      'The cost depends on the features and integrations you need. I’ll provide a written quote after we discuss your property and scope.',
  },
  {
    question: 'How long does it take?',
    answer:
      'The timeline depends on the agreed scope. I’ll put the timeline in writing before work begins.',
  },
  {
    question: 'Can guests pay online?',
    answer:
      'Online payment can be included when a suitable provider supports your business and the required setup.',
  },
  {
    question: 'How can a booking system prevent double bookings?',
    answer:
      'A booking system can check availability and hold dates while a guest completes a booking. Calendar synchronization depends on the channels and integrations selected.',
  },
  {
    question: 'Do you provide maintenance?',
    answer:
      'Yes. Support after launch can cover fixes and updates; the scope should be agreed for each project.',
  },
]

function PageNavigation() {
  return (
    <header className="seo-nav">
      <a className="seo-brand" href="/">
        Rhen-Rhen Lumbo
      </a>
      <nav aria-label="Page navigation">
        <a href="/services/">Services</a>
        <a href="/projects/">Projects</a>
        <a href="/about/">About</a>
        <a href="/faq/">FAQ</a>
        <a href="/contact/">Contact</a>
      </nav>
    </header>
  )
}

function PageFooter() {
  return (
    <footer className="seo-footer">
      <a href="/">Rhen-Rhen Lumbo</a>
      <a href="/contact/">Discuss a project</a>
    </footer>
  )
}

function ProjectsIndex() {
  return (
    <>
      <p className="seo-eyebrow">SELECTED WORK</p>
      <h1>Projects</h1>
      <p className="seo-lede">
        Selected web projects, with the goal, my role, the build, and a link to the
        live site or demo.
      </p>
      <div className="seo-card-grid">
        {projects.map((project) => (
          <article className="seo-card" key={project.id}>
            <p className="seo-eyebrow">
              {project.id === 'techelite' ? 'OTHER WORK · E-COMMERCE' : 'PROJECT'}
            </p>
            <p className="seo-eyebrow">{project.stack.slice(0, 3).join(' · ')}</p>
            <h2>{project.name}</h2>
            <p>{project.description}</p>
            <p className="seo-placeholder">
              Project type: [PLACEHOLDER: confirm whether this is client work, a
              demo, or a concept.]
            </p>
            <a className="seo-text-link" href={`/projects/${project.id}/`}>
              Read the case study
            </a>
          </article>
        ))}
      </div>
    </>
  )
}

function ProjectCaseStudy({ projectId }: { projectId: string }) {
  const project = projects.find((item) => item.id === projectId)

  if (!project) {
    return (
      <>
        <p className="seo-eyebrow">PROJECT</p>
        <h1>Project not found</h1>
        <a className="seo-text-link" href="/projects/">
          Browse projects
        </a>
      </>
    )
  }

  return (
    <>
      <p className="seo-eyebrow">
        {project.id === 'techelite' ? 'OTHER WORK · E-COMMERCE CASE STUDY' : 'PROJECT CASE STUDY'}
      </p>
      <h1>{project.name}</h1>
      <p className="seo-lede">{project.description}</p>
      <p className="seo-placeholder">
        Project type: [PLACEHOLDER: confirm whether this is client work, a demo,
        or a concept.]
      </p>
      <div className="seo-detail-grid">
        <section>
          <h2>Problem</h2>
          <p>[PLACEHOLDER: confirm the original property or guest problem.]</p>
        </section>
        <section>
          <h2>Solution</h2>
          <p>{project.description}</p>
        </section>
        <section>
          <h2>My role</h2>
          <p>[PLACEHOLDER: confirm your role and the work you completed.]</p>
        </section>
        <section>
          <h2>Technology</h2>
          <ul className="seo-stack">
            {project.stack.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Result</h2>
          <p>[PLACEHOLDER: add a verified result, or remove this section.]</p>
        </section>
        <section>
          <h2>Screenshots</h2>
          <p>[PLACEHOLDER: add screenshots from this project with descriptive alt text.]</p>
        </section>
      </div>
      <section className="seo-project-links" aria-label="Project links">
        <h2>Project link</h2>
        {project.liveUrl ? (
          <a
            className="seo-text-link"
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open linked project site
          </a>
        ) : (
          <p>[PLACEHOLDER: add a live link, or remove this section.]</p>
        )}
      </section>
      <a className="seo-text-link" href="/projects/">
        Back to all projects
      </a>
    </>
  )
}

function PageContent({ path }: { path: string }) {
  const currentPath = normalizePath(path)

  if (currentPath === '/projects') return <ProjectsIndex />
  if (currentPath.startsWith('/projects/')) {
    return <ProjectCaseStudy projectId={currentPath.slice('/projects/'.length)} />
  }

  if (currentPath === '/services') {
    return (
      <>
        <p className="seo-eyebrow">SERVICES</p>
        <h1>Websites and booking systems for independent stays</h1>
        <p className="seo-lede">
          Practical web development for independent resorts, villas, and hotels—from
          a clear property website to a booking flow that fits how you work.
        </p>
        <div className="seo-card-grid">
          <article className="seo-card">
            <h2>Booking systems for resorts and villas</h2>
            <p>
              Show availability, collect reservation details, and hold dates during
              booking. Payment and calendar integrations depend on the tools selected.
            </p>
          </article>
          <article className="seo-card">
            <h2>Resort and villa websites</h2>
            <p>
              Present your rooms or villas, rates, policies, and photos with clear
              enquiry and booking links.
            </p>
          </article>
          <article className="seo-card">
            <h2>Website redesigns</h2>
            <p>
              Refresh an existing property website so guests can find the important
              details and next step more easily.
            </p>
          </article>
        </div>
        <p className="seo-placeholder">
          Payment, SMS, and channel-calendar integrations depend on your chosen
          services and setup.
        </p>
        <p>
          <a className="seo-cta" href="/contact/">
            Discuss your property
          </a>
        </p>
      </>
    )
  }

  if (currentPath === '/about') {
    return (
      <>
        <p className="seo-eyebrow">ABOUT</p>
        <h1>About Rhen-Rhen Lumbo</h1>
        <p className="seo-lede">
          I’m Rhen-Rhen Lumbo, a freelance full-stack web developer in the
          Philippines. I build websites and booking systems for small, independent
          resorts, villas, and hotels.
        </p>
        <p>
          I work with property owners to shape a guest-friendly booking experience
          around how their property operates.
        </p>
        <p>
          <a className="seo-cta" href="/contact/">
            Discuss a project
          </a>
        </p>
      </>
    )
  }

  if (currentPath === '/faq') {
    return (
      <>
        <p className="seo-eyebrow">OWNER QUESTIONS</p>
        <h1>Resort website and booking system FAQ</h1>
        <p className="seo-lede">
          Direct answers to common questions from independent resort, villa, and
          hotel owners.
        </p>
        <div className="seo-faq">
          {faqItems.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </>
    )
  }

  if (currentPath === '/contact') {
    return (
      <>
        <p className="seo-eyebrow">CONTACT</p>
        <h1>Tell me about your property</h1>
        <p className="seo-lede">
          Tell me how guests book today and what you want to improve. I’ll follow up
          to discuss the scope, quote, and timeline.
        </p>
        <p className="seo-placeholder">
          The inquiry chat is currently a frontend-only preview; it does not send
          or store submissions. [PLACEHOLDER: add a working contact email or form
          endpoint before publishing.]
        </p>
        <p>
          <a className="seo-cta" href="/#connect">
            Open the project inquiry
          </a>
        </p>
      </>
    )
  }

  return (
    <>
      <p className="seo-eyebrow">CERTIFICATES</p>
      <h1>Certificates</h1>
      <p className="seo-lede">
        View verified software development, networking, and technology certificates.
      </p>
      <a className="seo-text-link" href="/certifications/">
        Browse certificates
      </a>
    </>
  )
}

export function ContentPage({ path }: { path: string }) {
  const route = getSeoRoute(path)

  return (
    <div className="seo-layout">
      <PageNavigation />
      <main className="seo-content wrap">
        <PageContent path={path} />
      </main>
      <PageFooter />
      <span className="sr">{route.title}</span>
    </div>
  )
}
