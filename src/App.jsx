import './App.css';
import skyBg from './assets/sky-bg.jpg';
import bubblesImg from './assets/bubbles.png';

export function App() {
  return (
    <main
      className="page-backdrop"
      style={{ backgroundImage: `url(${skyBg})` }}
    >
      <section className="phone-screen" aria-label="Home">
        {/* Top Bubble Cluster */}
        <div className="bubbles-wrapper">
          <img
            src={bubblesImg}
            alt=""
            className="bubbles-image"
            draggable={false}
          />
          <button
            type="button"
            className="plus-hotspot"
            aria-label="Добавить"
          />
        </div>

        {/* Center Headline, Subtitle & Download CTAs */}
        <div className="hero-content">
          <h1 className="hero-title">
            Share moments that
            <br />
            bring you closer
          </h1>

          <p className="hero-balance">Live rooms, drops &amp; real-time chat</p>

          <div className="cta-group">
            <a
              href="/Handover.apk?v=47dc04c9886a"
              download="Handover.apk"
              className="cta-button"
            >
              <svg className="cta-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.43 11.43 0 0 0-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85l1.84 3.18C3.65 11.03 1.77 13.78 1.5 17h21c-.27-3.22-2.15-5.97-4.9-7.52zM7 14.5c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm10 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"
                  fill="#0B0F17"
                />
              </svg>
              <span>Download for Android</span>
            </a>

            <button type="button" className="cta-button">
              <svg className="cta-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M16.365 12.64c-.022-2.29 1.87-3.39 1.955-3.443-1.066-1.56-2.724-1.773-3.31-1.797-1.408-.143-2.75.83-3.465.83-.715 0-1.822-.81-2.995-.788-1.54.023-2.96.896-3.753 2.275-1.6 2.775-.409 6.885 1.15 9.138.763 1.102 1.67 2.34 2.864 2.296 1.15-.046 1.585-.744 2.974-.744 1.388 0 1.78.744 2.995.721 1.238-.022 2.02-1.124 2.775-2.23.875-1.278 1.235-2.516 1.257-2.58-.027-.012-2.423-.93-2.447-3.688zM14.085 6.086c.634-.768 1.062-1.835.945-2.902-.914.037-2.022.61-2.677 1.378-.588.68-1.103 1.766-.965 2.81 1.02.08 2.063-.518 2.697-1.286z"
                  fill="#0B0F17"
                />
              </svg>
              <span>Download for iOS</span>
            </button>
          </div>
        </div>

        {/* Bottom Brand Footer */}
        <footer className="brand-footer">
          <span className="brand-title">HANDOVER</span>
          <span className="brand-sub">by playstax media</span>
        </footer>

        {/* Home Indicator */}
        <div className="home-indicator" aria-hidden="true" />
      </section>
    </main>
  );
}

export default App;
