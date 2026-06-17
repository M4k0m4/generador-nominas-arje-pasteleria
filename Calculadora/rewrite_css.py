import os

with open('styles.css', 'r', encoding='utf-8') as f:
    styles_base = f.read()

with open('styles_temp.css', 'r', encoding='utf-8') as f:
    styles_temp = f.read()

# Add dashboard and premium grid styles
premium_additions = """
/* =========================================
   DASHBOARD 2-COLUMN LAYOUT
   ========================================= */
.app-main {
    max-width: 1400px;
    margin: 3rem auto;
    padding: 0 2rem;
}

.dashboard-grid {
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    gap: 2.5rem;
    align-items: start;
}

.dashboard-col-left {
    position: sticky;
    top: 6rem;
    max-height: calc(100vh - 8rem);
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--primary) transparent;
}
.dashboard-col-left::-webkit-scrollbar {
    width: 6px;
}
.dashboard-col-left::-webkit-scrollbar-thumb {
    background: var(--primary-alpha);
    border-radius: 10px;
}

.dashboard-col-right {
    display: flex;
    flex-direction: column;
    gap: 2.5rem;
}

/* Glassmorphism & Premium UI */
.premium-glass {
    background: rgba(255, 255, 255, 0.75);
    backdrop-filter: blur(25px);
    -webkit-backdrop-filter: blur(25px);
    border: 1px solid rgba(255, 255, 255, 0.6);
    box-shadow: 0 20px 40px rgba(107, 33, 168, 0.08), 0 1px 3px rgba(255,255,255,0.8) inset;
    border-radius: 24px;
}

.card.premium-glass {
    padding: 2.5rem;
    transition: transform 0.4s cubic-bezier(0.165, 0.84, 0.44, 1), box-shadow 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
}

.card.premium-glass:hover {
    box-shadow: 0 30px 60px rgba(107, 33, 168, 0.12), 0 1px 3px rgba(255,255,255,0.8) inset;
}

.btn-glow {
    position: relative;
    overflow: hidden;
}
.btn-glow::after {
    content: '';
    position: absolute;
    top: -50%; left: -50%;
    width: 200%; height: 200%;
    background: radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 60%);
    opacity: 0;
    transition: opacity 0.3s;
    pointer-events: none;
}
.btn-glow:hover::after {
    opacity: 1;
    animation: rotateGlow 3s linear infinite;
}

@keyframes rotateGlow {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}

@media (max-width: 992px) {
    .dashboard-grid {
        grid-template-columns: 1fr;
    }
    .dashboard-col-left {
        position: relative;
        top: 0;
        max-height: none;
    }
}
"""

# Modify some root variables in styles_base
styles_base = styles_base.replace('--bg-color: #F8F7FA;', '--bg-color: #F3EEF9;')
# Remove max-width 900px from styles_base .app-main
import re
styles_base = re.sub(r'\.app-main\s*\{[^}]*\}', '', styles_base)

final_css = styles_base + "\n" + styles_temp + "\n" + premium_additions

with open('styles.css', 'w', encoding='utf-8') as f:
    f.write(final_css)

os.remove('styles_temp.css')
