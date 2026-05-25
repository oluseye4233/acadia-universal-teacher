import Link from 'next/link'

const FEATURES = [
  { icon: '📚', title: 'Knowledge Ingestion', desc: 'Upload PDF, DOCX, or URL — ACADIA builds your knowledge graph automatically.' },
  { icon: '🎓', title: 'Curriculum Generation', desc: 'PIL-calibrated, Bloom\'s-mapped curriculum from any knowledge base in minutes.' },
  { icon: '📋', title: 'Scheme of Work', desc: 'Week-by-week SOW with DISC-mode activities and formative assessments.' },
  { icon: '🎬', title: 'Video Scripts', desc: 'SKRIBE generates KLARITY-scored, ElevenLabs-narrated instructional scripts.' },
  { icon: '🎤', title: 'WHISPER Classroom', desc: 'Real-time Socratic classroom assistant. Push to talk. Bloom\'s-aware responses.' },
  { icon: '🌍', title: '25 Languages', desc: 'DeepL Pro Tier 1 translation for all curriculum content and SOW materials.' },
  { icon: '⚖️', title: 'LLM Governance', desc: '3-gate policy engine: Content Safety → Pedagogical Alignment → SOCRATES Audit.' },
  { icon: '🔬', title: 'SOCRATES Audit', desc: 'Epistemic clearance certificate: Assumption Archaeology, Logic Integrity, Evidence Architecture.' },
  { icon: '👶', title: 'Homeschool Mode', desc: 'Parent-friendly daily breakdowns, COPPA-compliant, DISC personalisation.' },
]

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="border-b border-gray-100 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏛</span>
            <span className="font-bold text-xl text-primary-600">ACADIA</span>
            <span className="text-gray-400 text-sm">Universal Teacher</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-secondary text-sm">Sign in</Link>
            <Link href="/onboarding" className="btn-primary text-sm">Get started free</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary-200 text-primary-600 text-xs font-mono mb-8">
          <span className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-pulse" />
          SPARTAN Certified · SPRT-ACADIA-MVP-2026-05-001 · FFS 100%
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold leading-tight mb-6 text-gray-900">
          Intelligence for{' '}
          <span className="text-primary-600">every teacher,</span>
          <br />every learner.
        </h1>

        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          ACADIA transforms any knowledge source into FORGE-certified curriculum, schemes of work,
          video scripts, and real-time classroom intelligence — in 25 languages.
        </p>

        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link href="/onboarding" className="btn-primary text-lg px-8 py-3">
            Start building curriculum →
          </Link>
          <Link href="/onboarding/homeschool" className="btn-secondary text-lg px-8 py-3">
            Homeschool mode
          </Link>
        </div>
      </section>

      {/* Feature grid */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold text-center mb-12">Everything a curriculum intelligence needs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon, title, desc }) => (
              <div key={title} className="card hover:shadow-md transition-shadow">
                <div className="text-3xl mb-3">{icon}</div>
                <h3 className="font-bold mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 border-t border-gray-100">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { n: '12', label: 'User Features' },
              { n: '25', label: 'Languages' },
              { n: '11', label: 'PIL Levels' },
              { n: '99%', label: 'Cost Reduction' },
            ].map(({ n, label }) => (
              <div key={label}>
                <div className="text-4xl font-bold text-primary-600 mb-1">{n}</div>
                <div className="text-sm text-gray-400">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8 text-center text-sm text-gray-400">
        <p>© 2026 Junglenomics Institute / ATANDA Publications Forum</p>
        <p className="font-mono text-xs mt-1">PCODEX Registered · Secret Language X Protected · SPRT-ACADIA-MVP-2026-05-001</p>
      </footer>
    </div>
  )
}
