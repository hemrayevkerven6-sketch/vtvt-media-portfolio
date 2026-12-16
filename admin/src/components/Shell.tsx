import { useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Icon, type IconName } from './Icon';
import { NotesModule } from './notes/NotesModule';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/useTheme';

type View = 'notes' | 'projects' | 'experience' | 'about' | 'skills';

const NAV: { id: View; label: string; icon: IconName }[] = [
  { id: 'notes', label: 'Notes', icon: 'note' },
  { id: 'projects', label: 'Projects', icon: 'briefcase' },
  { id: 'experience', label: 'Experience', icon: 'archive' },
  { id: 'about', label: 'About & skills', icon: 'user' },
];

const PLACEHOLDERS: Record<Exclude<View, 'notes'>, { title: string; body: string }> = {
  projects: {
    title: 'Projects',
    body: 'Create, edit and publish portfolio projects with covers, technologies and links.',
  },
  experience: {
    title: 'Experience',
    body: 'Positions, education and certifications shown on the public experience page.',
  },
  about: {
    title: 'About & skills',
    body: 'Biography, photographs and the skills list used across the portfolio.',
  },
  skills: {
    title: 'Skills',
    body: 'Skills and levels.',
  },
};

interface Props {
  session: Session;
}

export function Shell({ session }: Props) {
  const [view, setView] = useState<View>('notes');
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, cycle } = useTheme();

  const email = session.user.email ?? '';
  const initials = email.slice(0, 2).toUpperCase();

  async function signOut() {
    await supabase.auth.signOut();
  }

  return (
    <div className="app">
      <aside className={`sidebar${mobileOpen ? ' sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <div className="sidebar__logo">KH</div>
          <div>
            <div className="sidebar__name">KERVEN</div>
            <div className="sidebar__tag">Admin</div>
          </div>
          <button
            className="icon-btn mobile-only"
            style={{ marginLeft: 'auto' }}
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="nav" aria-label="Main">
          <div className="nav__label">Workspace</div>
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav__item${view === item.id ? ' nav__item--active' : ''}`}
              onClick={() => {
                setView(item.id);
                setMobileOpen(false);
              }}
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="user">
            <div className="user__avatar">{initials}</div>
            <div className="user__meta">
              <div className="user__email">{email}</div>
              <div className="small muted">Owner</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
            <button className="btn btn--ghost btn--sm" onClick={cycle} title={`Theme: ${theme}`}>
              <Icon name={theme === 'dark' ? 'moon' : 'sun'} size={15} />
              {theme === 'system' ? 'Auto' : theme === 'dark' ? 'Dark' : 'Light'}
            </button>
            <button className="btn btn--ghost btn--sm" onClick={signOut} title="Sign out">
              <Icon name="logout" size={15} />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        {view === 'notes' ? (
          <NotesModule session={session} onOpenMenu={() => setMobileOpen(true)} />
        ) : (
          <>
            <header className="topbar">
              <button
                className="icon-btn mobile-only"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
              >
                <Icon name="menu" />
              </button>
              <div>
                <div className="topbar__title">{PLACEHOLDERS[view].title}</div>
                <div className="topbar__sub">Coming next</div>
              </div>
            </header>
            <div className="content">
              <div className="empty">
                <Icon name="sparkles" size={26} />
                <strong>{PLACEHOLDERS[view].title}</strong>
                <div className="small">{PLACEHOLDERS[view].body}</div>
                <div className="small" style={{ marginTop: 8 }}>
                  Notes are the priority — this module is wired after the journal is finished.
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
