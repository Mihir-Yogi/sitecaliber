export function BrandMark() {
  return (
    <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
      <path fill="currentColor" d="M1 1h14v3H4v3.5h11V17H1v-3h11v-3.5H1z" />
    </svg>
  );
}

export default function Nav({ brand, links }) {
  return (
    <nav>
      <a className="brand" href="/" aria-label={`${brand} home`}>
        <BrandMark />
        {brand}
      </a>
      {links.map((l) => (
        <a key={l} className="link" href={`#${l.toLowerCase()}`}>
          {l}
        </a>
      ))}
      <a className="signin" href="#signin">
        Sign In
      </a>
    </nav>
  );
}
