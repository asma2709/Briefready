import { useState } from "react";
import { Icon } from "../components/Icons";
import { useToast } from "../hooks/toast-context";
import { KEYS, load, save } from "../lib/storage";

export default function SettingsPage({ theme, onToggleTheme, profile, onUpdateProfile, projectCount, onClearAllProjects }) {
  const toast = useToast();
  const [name, setName] = useState(profile?.name || "");
  const [role, setRole] = useState(profile?.role || "Freelance Developer");
  const [email, setEmail] = useState(profile?.email || "");
  const [voiceLang, setVoiceLang] = useState(() => load(KEYS.lang, "en-US"));
  const [confirmClear, setConfirmClear] = useState(false);

  function handleSaveProfile(e) {
    e.preventDefault();
    onUpdateProfile({ name: name.trim(), role: role.trim(), email: email.trim() });
    save(KEYS.lang, voiceLang);
    toast("Settings saved locally");
  }

  return (
    <div className="page-stack">
      <header className="page-head">
        <div>
          <h1>Settings &amp; Profile</h1>
          <p>Manage your workspace preferences, appearance, and local session storage.</p>
        </div>
      </header>

      <div className="settings-grid">
        <section className="panel" aria-labelledby="profile-heading">
          <div className="panel-head">
            <h2 id="profile-heading">Profile</h2>
            <p>Personalize your workspace. Cloud account sync will activate once authentication is connected.</p>
          </div>
          <form onSubmit={handleSaveProfile}>
            <div className="field">
              <label className="field-label" htmlFor="prof-name">Display name</label>
              <input
                id="prof-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Morgan"
                maxLength={60}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="prof-role">Role</label>
              <input
                id="prof-role"
                className="input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Product Engineer / Freelancer"
                maxLength={60}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="prof-email">Email</label>
              <input
                id="prof-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                maxLength={100}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="prof-lang">Default voice assistant language</label>
              <select
                id="prof-lang"
                className="select-input select-full"
                value={voiceLang}
                onChange={(e) => setVoiceLang(e.target.value)}
              >
                <option value="en-US">English (US)</option>
                <option value="en-GB">English (UK)</option>
                <option value="en-IN">English (India)</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">
              <Icon name="check" size={16} /> Save Preferences
            </button>
          </form>
        </section>

        <div className="page-stack">
          <section className="panel" aria-labelledby="appearance-heading">
            <div className="panel-head">
              <h2 id="appearance-heading">Appearance</h2>
              <p>Switch between the ivory daylight theme and deep navy dark mode.</p>
            </div>
            <div className="setting-row">
              <div>
                <strong>Color theme</strong>
                <p className="detail">Currently using {theme === "dark" ? "Dark" : "Light"} mode.</p>
              </div>
              <button type="button" className="btn btn-secondary" onClick={onToggleTheme}>
                <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
                Switch to {theme === "dark" ? "Light" : "Dark"}
              </button>
            </div>
          </section>

          <section className="panel" aria-labelledby="account-heading">
            <div className="panel-head">
              <h2 id="account-heading">Account &amp; Storage</h2>
              <p>Local browser persistence is active ({projectCount} saved project{projectCount === 1 ? "" : "s"}).</p>
            </div>
            <div className="info-callout">
              <Icon name="info" size={17} />
              <p>
                Authentication and MongoDB Atlas cloud sync are scheduled for the next phase. Your projects are
                currently stored safely in this browser&rsquo;s <code>localStorage</code>.
              </p>
            </div>
            <div className="setting-row" style={{ marginTop: "16px" }}>
              <div>
                <strong>Clear local projects</strong>
                <p className="detail">Remove all saved analyses from this browser.</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={projectCount === 0}
                onClick={() => setConfirmClear(true)}
              >
                <Icon name="trash" size={15} /> Clear All
              </button>
            </div>
          </section>
        </div>
      </div>

      {confirmClear && (
        <div className="modal-backdrop" role="presentation" onClick={() => setConfirmClear(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="clear-title" onClick={(e) => e.stopPropagation()}>
            <header className="modal-head">
              <h3 id="clear-title">Clear all local projects?</h3>
              <button type="button" className="btn btn-icon btn-sm" onClick={() => setConfirmClear(false)} aria-label="Close modal">
                <Icon name="x" size={16} />
              </button>
            </header>
            <p className="modal-body-text">
              This will permanently remove all {projectCount} saved project{projectCount === 1 ? "" : "s"} from this browser.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmClear(false)}>Cancel</button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  onClearAllProjects();
                  setConfirmClear(false);
                  toast("All local projects cleared");
                }}
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
