export default function Nav({ brand, links }) {
  return (
    <nav>
      <a className="brand" href="/" aria-label={`${brand} home`}>
        {/* Agency logo (source: C:/Sitecaliber/logo/final/svg). */}
        <img src="/logo/sitecaliber-horizontal.svg" alt="" width="132" height="29" />
      </a>
      {links.map((l) => (
        <a key={l} className="link" href={`#${l.toLowerCase()}`}>
          {l}
        </a>
      ))}
      {/* Jumps to the website cost estimator. */}
      <a className="nav-est" href="#services">
        <span className="nav-est-ico" aria-hidden="true">
          {/* A drawn ₹, centred exactly in its disc (a font glyph sits off-centre). */}
          <svg viewBox="0 0 16 16" width="12" height="12">
            <path d="M4.5 3h7M4.5 6h7M4.5 3h2.5a3 3 0 0 1 0 6H4.5l6 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        Get an estimate
      </a>
    </nav>
  );
}
