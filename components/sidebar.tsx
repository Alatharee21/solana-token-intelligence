import { Icon } from "@/components/icon";

const navigation = [
  { label: "Overview", href: "#overview", icon: "overview" as const, active: true },
  { label: "Explore Tokens", href: "#tokens", icon: "explore" as const },
  { label: "Compare Tokens", href: "#compare", icon: "compare" as const },
  { label: "About", href: "#about", icon: "about" as const },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <a className="brand" href="#overview" aria-label="Solana Token Intelligence home">
        <span className="brand-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="brand-copy">
          <strong>solintel</strong>
          <small>TOKEN INTELLIGENCE</small>
        </span>
      </a>

      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {navigation.map((item) => (
          <a
            className={`nav-link${item.active ? " active" : ""}`}
            href={item.href}
            key={item.label}
            aria-current={item.active ? "page" : undefined}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
            {item.active && <span className="nav-indicator" />}
          </a>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="network-card">
          <img
            alt=""
            aria-hidden="true"
            className="solana-network-logo"
            src="/solana-logo.svg"
          />
          <span>
            <strong>Solana ecosystem</strong>
            <small><span className="network-dot" /> Network overview</small>
          </span>
          <Icon className="network-arrow" name="arrow" />
        </div>
        <div className="sidebar-footnote">
          <span className="footer-orbit" aria-hidden="true">◎</span>
          <span>Built for curious minds.</span>
        </div>
      </div>
    </aside>
  );
}
