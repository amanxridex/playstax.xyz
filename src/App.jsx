import { useState } from 'react';
import './App.css';
import skyBg from './assets/sky-bg.jpg';
import bubblesImg from './assets/bubbles.png';
import navWithdraw from './assets/nav-withdraw.png';
import navLeagues from './assets/nav-leagues.png';
import navHome from './assets/nav-home.png';
import navSupport from './assets/nav-support.png';
import navBonuses from './assets/nav-bonuses.png';

const NAV_ITEMS = [
  { id: 'withdraw', label: 'Вывод', icon: navWithdraw, size: 'sm', outer: true },
  { id: 'leagues', label: 'Лиги', icon: navLeagues, size: 'md', outer: false },
  { id: 'home', label: 'Главная', icon: navHome, size: 'lg', outer: false },
  { id: 'support', label: 'Поддержка', icon: navSupport, size: 'md', outer: false },
  { id: 'bonuses', label: 'Бонусы', icon: navBonuses, size: 'sm', outer: true },
];

export function App() {
  const [activeTab, setActiveTab] = useState('home');

  return (
    <main
      className="page-backdrop"
      style={{ backgroundImage: `url(${skyBg})` }}
    >
      <section className="phone-screen" aria-label="Главный экран">
        {/* Status Bar */}
        <header className="status-bar" aria-hidden="true">
          <div className="status-left">
            <span className="status-time">9:41</span>
            <svg className="status-location" viewBox="0 0 12 12" fill="none">
              <path
                d="M10.7 1.3L1.4 5.4L5.8 6.4L6.8 10.8L10.7 1.3Z"
                fill="#FFFFFF"
              />
            </svg>
          </div>

          <div className="status-right">
            {/* Signal bars */}
            <svg width="16" height="11" viewBox="0 0 16 11" fill="none">
              <rect x="0.5" y="7" width="2.5" height="3.5" rx="0.8" fill="#FFFFFF" />
              <rect x="4.5" y="5" width="2.5" height="5.5" rx="0.8" fill="#FFFFFF" />
              <rect x="8.5" y="3" width="2.5" height="7.5" rx="0.8" fill="#FFFFFF" fillOpacity="0.45" />
              <rect x="12.5" y="0.5" width="2.5" height="10" rx="0.8" fill="#FFFFFF" fillOpacity="0.45" />
            </svg>
            {/* Wi-Fi */}
            <svg width="14" height="11" viewBox="0 0 15 11" fill="none">
              <path
                d="M7.5 8.8C8.1 8.8 8.6 9.3 8.6 9.9C8.6 10.5 8.1 11 7.5 11C6.9 11 6.4 10.5 6.4 9.9C6.4 9.3 6.9 8.8 7.5 8.8ZM4.4 6.7C5.2 5.9 6.3 5.5 7.5 5.5C8.7 5.5 9.8 5.9 10.6 6.7L9.5 7.8C9 7.3 8.3 7 7.5 7C6.7 7 6 7.3 5.5 7.8L4.4 6.7ZM2.1 4.4C3.5 3 5.4 2.2 7.5 2.2C9.6 2.2 11.5 3 12.9 4.4L11.8 5.5C10.7 4.4 9.2 3.7 7.5 3.7C5.8 3.7 4.3 4.4 3.2 5.5L2.1 4.4ZM0 2.3C2 0.8 4.6 0 7.5 0C10.4 0 13 0.8 15 2.3L13.9 3.4C12.2 2.1 9.9 1.4 7.5 1.4C5.1 1.4 2.8 2.1 1.1 3.4L0 2.3Z"
                fill="#FFFFFF"
              />
            </svg>
            {/* Battery 32 */}
            <svg width="24" height="11" viewBox="0 0 24 11" fill="none">
              <rect
                x="0.5"
                y="0.5"
                width="20.5"
                height="10"
                rx="3"
                stroke="#FFFFFF"
                strokeOpacity="0.6"
              />
              <rect x="2" y="2" width="17.5" height="7" rx="1.8" fill="#FDE047" />
              <path
                d="M22.2 3.7V7.3C22.8 7 23.2 6.3 23.2 5.5C23.2 4.7 22.8 4 22.2 3.7Z"
                fill="#FFFFFF"
                fillOpacity="0.6"
              />
              <text
                x="10.7"
                y="7.8"
                textAnchor="middle"
                fill="#111827"
                fontSize="6.8"
                fontWeight="700"
                fontFamily="Inter, -apple-system, sans-serif"
              >
                32
              </text>
            </svg>
          </div>
        </header>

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

        {/* Center Headline, Balance & Primary CTA */}
        <div className="hero-content">
          <h1 className="hero-title">
            Зарабатывайте
            <br />
            выполняя задания
          </h1>

          <p className="hero-balance">Баланс: 156 ₽</p>

          <button type="button" className="cta-button">
            <svg className="cta-bolt" viewBox="0 0 14 17" fill="none" aria-hidden="true">
              <path
                d="M8.3 0.5L1.2 9.4H6.7L5.6 16.5L12.8 7.6H7.2L8.3 0.5Z"
                fill="#0B0F17"
              />
            </svg>
            <span>Мои задания</span>
          </button>
        </div>

        {/* Bottom Navigation */}
        <nav className="bottom-nav" aria-label="Навигация">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`nav-item${isActive ? ' nav-item--active' : ''}${
                  item.outer ? ' nav-item--outer' : ''
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className={`nav-icon-wrap nav-icon-wrap--${item.size}`}>
                  <img
                    src={item.icon}
                    alt=""
                    className="nav-icon-img"
                    draggable={false}
                  />
                </span>
                <span className="nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Home Indicator */}
        <div className="home-indicator" aria-hidden="true" />
      </section>
    </main>
  );
}

export default App;
