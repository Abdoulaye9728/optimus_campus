import { Link } from 'react-router-dom'

const heroStyle = `
.v-nav{position:fixed;top:0;left:0;right:0;z-index:100;backdrop-filter:blur(20px);background:rgba(10,15,30,.94);border-bottom:1px solid rgba(255,255,255,.07);padding:0 5%;display:flex;align-items:center;justify-content:space-between;height:64px;}
.v-nav a{color:rgba(255,255,255,.72);font-size:.9rem;text-decoration:none;transition:color .2s;font-weight:500;}
.v-nav a:hover{color:#fff;}
.hero{min-height:100vh;background:linear-gradient(160deg,#070c1a 0%,#0d1628 45%,#0e1f3a 100%);display:flex;flex-direction:column;justify-content:center;padding:100px 5% 80px;position:relative;overflow:hidden;}
.hero-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.02) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.02) 1px,transparent 1px);background-size:60px 60px;}
.hero::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 60% 60% at 80% 40%,rgba(232,160,32,.08) 0%,transparent 70%),radial-gradient(ellipse 40% 40% at 20% 80%,rgba(14,124,111,.07) 0%,transparent 60%);}
.stats-bar{background:#0a0f1e;display:flex;justify-content:center;flex-wrap:wrap;border-bottom:1px solid rgba(255,255,255,.06);}
.stat-item{padding:28px 44px;display:flex;flex-direction:column;align-items:center;gap:4px;border-right:1px solid rgba(255,255,255,.07);}
.stat-item:last-child{border-right:none;}
.stat-v{font-family:Syne,sans-serif;font-weight:800;font-size:2rem;color:#e8a020;}
.stat-l{font-size:.8rem;color:#8898aa;text-align:center;}
.v-sec{padding:80px 5%;}
.v-inner{max-width:1160px;margin:0 auto;}
.v-tag{display:inline-flex;align-items:center;gap:6px;background:#fef3dc;color:#d4891a;padding:5px 12px;border-radius:100px;font-size:.75rem;font-weight:700;font-family:Syne,sans-serif;text-transform:uppercase;letter-spacing:.06em;margin-bottom:16px;}
.v-title{font-family:Syne,sans-serif;font-weight:800;font-size:clamp(1.6rem,3vw,2.4rem);color:#0a0f1e;line-height:1.2;margin-bottom:14px;letter-spacing:-.02em;}
.v-sub{font-size:1rem;color:#2d3550;line-height:1.7;max-width:560px;font-weight:300;margin-bottom:48px;}
.dblock{background:linear-gradient(135deg,#0a0f1e 0%,#1a2035 100%);border-radius:20px;padding:56px 5%;display:grid;grid-template-columns:1fr auto 1fr;gap:32px;align-items:start;}
.dcol h3{font-family:Syne,sans-serif;font-weight:700;font-size:.88rem;text-transform:uppercase;letter-spacing:.06em;margin-bottom:20px;}
.before h3{color:rgba(255,255,255,.3);}
.after h3{color:#e8a020;}
.ditem{display:flex;gap:10px;align-items:flex-start;margin-bottom:12px;}
.before .ditem p{font-size:.88rem;line-height:1.55;color:rgba(255,255,255,.4);}
.after .ditem p{font-size:.88rem;line-height:1.55;color:rgba(255,255,255,.8);}
.pgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:20px;}
.pcard{background:#f0f3f8;border-radius:16px;padding:32px;border:1px solid transparent;transition:all .25s;position:relative;overflow:hidden;}
.pcard:hover{background:#fff;border-color:rgba(0,0,0,.07);box-shadow:0 12px 40px rgba(0,0,0,.08);transform:translateY(-2px);}
.portal-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;}
.portalcard{background:#0a0f1e;border-radius:16px;padding:28px;color:#fff;}
.why-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;}
.whycard{padding:22px;border-radius:14px;border:1px solid #e0e8f0;background:#fff;}
.tgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;}
.tcard{background:#f0f3f8;border-radius:14px;padding:28px;border-left:4px solid #e8a020;}
.cta-blk{background:linear-gradient(135deg,#0a0f1e 0%,#12203a 100%);border-radius:20px;padding:64px;text-align:center;position:relative;overflow:hidden;}
@media(max-width:900px){
  .v-nav .nav-links{display:none;}
  .pgrid,.portal-grid,.why-grid,.tgrid,.dblock{grid-template-columns:1fr;}
  .stat-item{padding:20px 24px;}
  .cta-blk{padding:40px 24px;}
}
`

export default function Home() {
  return (
    <>
      <style>{heroStyle}</style>

      {/* ── NAV ── */}
      <nav className="v-nav">
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: '#e8a020', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Syne', fontWeight: 800, fontSize: '.85rem', color: '#0a0f1e' }}>OC</div>
          <span style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.2rem', color: '#fff' }}>Optimus Campus</span>
        </Link>
        <div style={{ display: 'flex', gap: 32 }} className="nav-links">
          {[['Solution', '#solution'], ['Modules', '#modules'], ['Pourquoi nous', '#pourquoi'], ['Contact', '#contact']].map(([l, h]) => (
            <a key={l} href={h}>{l}</a>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Link to="/login" className="btn btn-ghost btn-sm">Connexion</Link>
          <a href="#contact" className="btn btn-primary btn-sm">Demander une démo</a>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="hero">
        <div className="hero-grid" />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 800 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(232,160,32,.12)', border: '1px solid rgba(232,160,32,.25)', color: '#e8a020', padding: '6px 14px', borderRadius: 100, fontSize: '.8rem', fontWeight: 600, fontFamily: 'Syne', marginBottom: 28, textTransform: 'uppercase', letterSpacing: '.08em' }}>
            ✦ ERP SaaS Universitaire 2026
          </div>
          <h1 style={{ fontFamily: 'Syne', fontWeight: 800, color: '#fff', fontSize: 'clamp(2.2rem,5vw,3.8rem)', lineHeight: 1.08, marginBottom: 24, letterSpacing: '-.02em' }}>
            Un seul ERP pour<br /><span style={{ color: '#e8a020' }}>tout votre campus.</span>
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,.6)', lineHeight: 1.65, maxWidth: 560, marginBottom: 40, fontWeight: 300 }}>
            Optimus Campus centralise scolarité, finances, examens et contrôle d'accès dans une seule plateforme cloud — déployée en 30 jours, sans infrastructure à gérer.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 40 }}>
            {['SaaS multi-campus & multi-tenant', 'Sécurité totale des examens', 'Mobile-money natif', 'Pilotage temps réel'].map(b => (
              <div key={b} style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)', color: 'rgba(255,255,255,.8)', padding: '7px 14px', borderRadius: 100, fontSize: '.85rem' }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#e8a020', display: 'inline-block' }} />
                {b}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <a href="#contact" className="btn btn-primary btn-lg">Demander une démo →</a>
            <a href="#solution" className="btn btn-outline-light">Découvrir la solution</a>
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <div className="stats-bar">
        {[['120+', 'Établissements clients'], ['280+', 'Campus gérés'], ['95 000+', 'Étudiants actifs'], ['< 30j', 'Délai de déploiement']].map(([v, l]) => (
          <div className="stat-item" key={v}>
            <div className="stat-v">{v}</div>
            <div className="stat-l">{l}</div>
          </div>
        ))}
      </div>

      {/* ── DIGITALISATION ── */}
      <section className="v-sec" id="solution">
        <div className="v-inner">
          <div className="v-tag">Transformation</div>
          <h2 className="v-title">La digitalisation de la gestion<br />universitaire, concrètement</h2>
          <p className="v-sub">Voici ce que vivent vos équipes aujourd'hui — et ce que change Optimus Campus dès le premier mois.</p>
          <div className="dblock">
            <div className="dcol before">
              <h3>Avant</h3>
              {["Fichiers Excel multi-versions, données contradictoires", "Accès aux examens vérifiés à la main — fraudes non détectées", "Relances d'impayés par téléphone, sans traçabilité", "Reporting financier assemblé en 3 jours chaque mois", "Direction sans visibilité sur les campus distants"].map((t, i) => (
                <div className="ditem" key={i}><span style={{ color: '#c0392b', flexShrink: 0, marginTop: 2 }}>✕</span><p>{t}</p></div>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 16px' }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#e8a020', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', color: '#0a0f1e', fontWeight: 800 }}>→</div>
            </div>
            <div className="dcol after">
              <h3>Avec Optimus Campus</h3>
              {["Dossier unique synchronisé en temps réel pour tous les profils", "Scanning QR-code en 2 secondes — présence certifiée, fraude impossible", "Relances automatiques, mobile-money, réconciliation instantanée", "Dashboard financier disponible à tout moment, en 1 clic", "Tableaux de bord multi-campus centralisés pour la direction"].map((t, i) => (
                <div className="ditem" key={i}><span style={{ color: '#e8a020', flexShrink: 0, marginTop: 2 }}>✦</span><p>{t}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── PILLARS ── */}
      <section className="v-sec" style={{ background: '#f8f9fc' }} id="modules">
        <div className="v-inner">
          <div className="v-tag">Les 4 piliers</div>
          <h2 className="v-title">Tout ce dont votre université a besoin,<br />dans un seul outil.</h2>
          <div className="pgrid">
            {[
              { icon: '🎓', title: 'Scolarité & Parcours apprenant', color: '#e8a020', pts: ['Dossiers étudiants centralisés', 'Emplois du temps en temps réel', 'Bulletins et attestations auto', 'Suivi des cohortes et taux de réussite'] },
              { icon: '💳', title: 'Finances & Paiements', color: '#0e7c6f', pts: ['Frais et échéanciers configurables', 'Mobile-money, carte, virement', 'Relances automatiques impayés', 'Reporting financier multi-campus'] },
              { icon: '🔒', title: "Contrôle d'accès & Examens sécurisés", color: '#c0392b', pts: ['Convocations QR-code infalsifiables', 'Scanning et présence en 2 secondes', 'Tableau de bord temps réel par salle', 'Rapports incidents instantanés'] },
              { icon: '📊', title: 'Analytics & Pilotage multi-campus', color: '#1a5fa8', pts: ['Tableaux de bord exécutifs', 'Indicateurs pédagogiques et financiers', 'Comparaisons inter-campus', 'Exports réglementaires en 1 clic'] },
            ].map((p, i) => (
              <div className="pcard" key={i}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: p.color }} />
                <div style={{ fontSize: '1.8rem', marginBottom: 14 }}>{p.icon}</div>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '1.05rem', color: '#0a0f1e', marginBottom: 14 }}>{p.title}</div>
                <ul style={{ listStyle: 'none' }}>
                  {p.pts.map((pt, j) => <li key={j} style={{ fontSize: '.83rem', color: '#2d3550', padding: '4px 0', display: 'flex', gap: 8, alignItems: 'flex-start' }}><span style={{ color: '#e8a020', fontWeight: 700, flexShrink: 0 }}>—</span>{pt}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PORTALS ── */}
      <section className="v-sec">
        <div className="v-inner">
          <div className="v-tag">Portails & Accès</div>
          <h2 className="v-title">Chaque profil a son espace,<br />chacun voit ce qu'il doit voir.</h2>
          <div className="portal-grid">
            {[
              { icon: '👨‍🎓', title: 'Portail Étudiant & Enseignant', desc: 'Accessible 24h/24, sur mobile.', pts: ["Emploi du temps et notes", 'Téléchargement de documents', 'Paiements en ligne', 'Ressources pédagogiques'] },
              { icon: '🏛️', title: 'Portail Scolarité & Comptabilité', desc: "L'outil du quotidien des équipes admin.", pts: ['Dossiers et inscriptions', 'Notes, examens, délibérations', 'Encaissements et relances', 'Rapports financiers'] },
              { icon: '🛂', title: 'Portail Surveillants', desc: 'Interface dédiée aux agents de salle.', pts: ['Scanner QR-code en 1 geste', 'Liste de présence temps réel', "Signalement d'incident", 'Récapitulatif de session'] },
            ].map((p, i) => (
              <div className="portalcard" key={i}>
                <div style={{ fontSize: '1.6rem', marginBottom: 12 }}>{p.icon}</div>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '1rem', color: '#fff', marginBottom: 6 }}>{p.title}</div>
                <div style={{ fontSize: '.83rem', color: 'rgba(255,255,255,.5)', marginBottom: 14 }}>{p.desc}</div>
                <ul style={{ listStyle: 'none' }}>
                  {p.pts.map((pt, j) => <li key={j} style={{ fontSize: '.82rem', color: 'rgba(255,255,255,.72)', padding: '4px 0', display: 'flex', gap: 7 }}><span style={{ color: '#e8a020' }}>›</span>{pt}</li>)}
                </ul>
              </div>
            ))}
          </div>
          {/* URL architecture */}
          <div style={{ marginTop: 28, background: '#f5f7fb', borderRadius: 12, padding: 20, border: '1px solid #e0e8f0', display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ fontFamily: 'Syne', fontWeight: 700, color: '#0a0f1e', marginBottom: 4 }}>Architecture multi-tenant</div>
              <div style={{ fontSize: '.83rem', color: '#8898aa', lineHeight: 1.6 }}>Chaque établissement a son URL propre. Rôles cloisonnés par authentification JWT.</div>
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: '.8rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ background: '#e8f0fe', padding: '7px 12px', borderRadius: 6 }}>🔗 <strong>universite.optimuscampus.com</strong> — étudiants & enseignants</div>
              <div style={{ background: '#e8f0fe', padding: '7px 12px', borderRadius: 6 }}>⚙️ <strong>universite.optimuscampus.com/admin</strong> — administrateurs</div>
              <div style={{ background: '#fef3dc', padding: '7px 12px', borderRadius: 6 }}>🌐 <strong>optimuscampus.com/login</strong> — connexion globale</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── WHY ── */}
      <section className="v-sec" style={{ background: '#f8f9fc' }} id="pourquoi">
        <div className="v-inner">
          <div className="v-tag">Arguments</div>
          <h2 className="v-title">Pourquoi les directions choisissent<br />Optimus Campus.</h2>
          <div className="why-grid">
            {[
              { n: '01', title: "Zéro fraude d'identité", text: "Convocations QR-code infalsifiables, rapport de présence en direct." },
              { n: '02', title: 'Pilotage en temps réel', text: 'KPI exécutifs, alertes automatiques, comparaisons inter-campus.' },
              { n: '03', title: 'Mobile-money natif', text: 'Orange Money, Wave, Moov : encaissez partout, réconciliez automatiquement.' },
              { n: '04', title: 'SaaS multi-campus', text: 'Un contrat, des dizaines de sites. Déploiement en 30 jours, mises à jour continues.' },
              { n: '05', title: 'Adapté au LMD', text: "Crédits ECTS, semestres, jurys — configuré pour l'Afrique francophone." },
              { n: '06', title: 'Onboarding accompagné', text: 'Migration des données, formation, support dédié. Opérationnel en 4 semaines.' },
              { n: '07', title: 'Traçabilité totale', text: "Journal d'audit immuable sur chaque action. Audits externes facilités." },
              { n: '08', title: 'Intégrations ouvertes', text: "API REST, webhooks, connecteurs LMS — s'intègre à votre existant." },
            ].map((w, i) => (
              <div className="whycard" key={i}>
                <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.8rem', color: '#e8a020', marginBottom: 8 }}>{w.n}</div>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '.9rem', color: '#0a0f1e', marginBottom: 4 }}>{w.title}</div>
                <div style={{ fontSize: '.83rem', color: '#2d3550', lineHeight: 1.6 }}>{w.text}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="v-sec">
        <div className="v-inner">
          <div className="v-tag">Témoignages</div>
          <h2 className="v-title">Ce que disent les établissements.</h2>
          <div className="tgrid">
            {[
              { q: "Avant Optimus Campus, chaque session d'examens était source de stress. Aujourd'hui, nos 1 200 étudiants sont contrôlés en moins de 8 minutes par salle.", name: 'Directeur des études', school: 'Institut Supérieur Polytechnique — Dakar', pts: ["−80% de temps d'accès aux salles", '0 incident de fraude', 'Recouvrement +34% en 6 mois'] },
              { q: "Le reporting financier qui nous prenait 3 jours est maintenant en 1 clic. Le comité de direction pilote sur des données fiables.", name: 'Directrice Administrative', school: 'Université Privée — Abidjan', pts: ['Reporting mensuel en 1 clic', 'Réconciliation mobile-money auto', 'Zéro doublon sur 18 mois'] },
              { q: "Nous gérons trois campus avec une équipe réduite. Optimus Campus nous donne une visibilité centralisée que nous n'avions jamais eue.", name: 'Recteur', school: "Réseau d'écoles de gestion — Bamako", pts: ['3 campus depuis 1 interface', 'Emplois du temps synchronisés', 'NPS équipe admin : 9.1/10'] },
            ].map((t, i) => (
              <div className="tcard" key={i}>
                <div style={{ fontSize: '1.4rem', color: '#e8a020', marginBottom: 10, fontFamily: 'Georgia,serif' }}>"</div>
                <p style={{ fontSize: '.9rem', color: '#2d3550', lineHeight: 1.7, marginBottom: 18, fontStyle: 'italic' }}>{t.q}</p>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '.85rem', color: '#0a0f1e' }}>{t.name}</div>
                <div style={{ fontSize: '.78rem', color: '#8898aa', marginBottom: 14 }}>{t.school}</div>
                <ul style={{ listStyle: 'none' }}>
                  {t.pts.map((p, j) => <li key={j} style={{ fontSize: '.8rem', color: '#0e7c6f', display: 'flex', gap: 6, padding: '3px 0' }}><span style={{ fontWeight: 700 }}>✓</span>{p}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTACT ── */}
      <section className="v-sec" id="contact">
        <div className="v-inner">
          <div className="cta-blk">
            <div style={{ position: 'absolute', top: '-40%', right: '-10%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle,rgba(232,160,32,.1) 0%,transparent 70%)' }} />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="v-tag" style={{ display: 'inline-flex', justifyContent: 'center' }}>Démo gratuite</div>
              <h2 style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '2rem', color: '#fff', marginBottom: 12 }}>Prêt à transformer la gestion<br />de votre université ?</h2>
              <p style={{ color: 'rgba(255,255,255,.6)', fontSize: '1rem', marginBottom: 32, maxWidth: 480, margin: '0 auto 32px' }}>
                Nos experts vous présentent Optimus Campus en 45 minutes, adapté à votre contexte. Sans engagement.
              </p>
              <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 48 }}>
                <Link to="/login" className="btn btn-primary btn-lg">Commencer la démo →</Link>
                <a href="mailto:contact@optimuscampus.com" className="btn btn-outline-light">Parler à un expert</a>
              </div>
              {/* Contact form */}
              <div style={{ background: 'rgba(255,255,255,.06)', borderRadius: 16, padding: 32, maxWidth: 580, margin: '0 auto', border: '1px solid rgba(255,255,255,.1)' }}>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, color: '#fff', marginBottom: 20, textAlign: 'left' }}>Formulaire de contact</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {[['Prénom', ''], ['Nom', ''], ['Email professionnel', '1/-1'], ['Téléphone', ''], ['Établissement', '1/-1'], ['Pays', '']].map(([f, gc]) => (
                    <div key={f} style={{ gridColumn: gc || 'auto' }}>
                      <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,.4)', fontFamily: 'Syne', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>{f}</div>
                      <input style={{ width: '100%', background: 'rgba(255,255,255,.08)', border: '1.5px solid rgba(255,255,255,.12)', borderRadius: 7, padding: '9px 12px', color: '#fff', fontSize: '.88rem', fontFamily: 'DM Sans', outline: 'none' }} placeholder={`Votre ${f.toLowerCase()}`} />
                    </div>
                  ))}
                  <div style={{ gridColumn: '1/-1' }}>
                    <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,.4)', fontFamily: 'Syne', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>Vos besoins</div>
                    <textarea style={{ width: '100%', background: 'rgba(255,255,255,.08)', border: '1.5px solid rgba(255,255,255,.12)', borderRadius: 7, padding: '9px 12px', color: '#fff', fontSize: '.88rem', fontFamily: 'DM Sans', resize: 'vertical', minHeight: 70, outline: 'none' }} placeholder="Scolarité, Examens, Finances..." />
                  </div>
                  <div style={{ gridColumn: '1/-1', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <input type="checkbox" style={{ marginTop: 2, accentColor: '#e8a020' }} />
                    <span style={{ fontSize: '.75rem', color: 'rgba(255,255,255,.4)', lineHeight: 1.5 }}>J'accepte que mes données soient utilisées pour répondre à ma demande (RGPD).</span>
                  </div>
                </div>
                <button className="btn btn-primary btn-full" style={{ padding: 13, marginTop: 16, fontSize: '.92rem' }}
                  onClick={() => alert('Demande envoyée ! Notre équipe vous contacte sous 24h.')}>
                  Envoyer ma demande →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ background: '#0a0f1e', padding: '44px 5% 28px' }}>
        <div style={{ maxWidth: 1160, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 32, marginBottom: 36 }}>
            <div>
              <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.2rem', color: '#fff', marginBottom: 6 }}>Optimus Campus</div>
              <div style={{ fontSize: '.83rem', color: 'rgba(255,255,255,.35)', maxWidth: 220, lineHeight: 1.6 }}>ERP SaaS de gestion universitaire — Afrique francophone & Europe.</div>
            </div>
            {[
              ['Produit', ['Solution', 'Modules', 'Tarification', 'API']],
              ['Ressources', ['Documentation', 'Blog', 'Guides', 'Webinaires']],
              ['Entreprise', ['À propos', 'Contact', 'RGPD', 'Mentions légales']],
            ].map(([title, links]) => (
              <div key={title}>
                <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,.25)', fontFamily: 'Syne', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 14 }}>{title}</div>
                <ul style={{ listStyle: 'none' }}>
                  {links.map(l => <li key={l} style={{ marginBottom: 8 }}><a href="#" style={{ fontSize: '.85rem', color: 'rgba(255,255,255,.5)' }}>{l}</a></li>)}
                </ul>
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,.07)', paddingTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,.25)' }}>© 2026 Optimus Campus. Tous droits réservés.</div>
            <div style={{ fontSize: '.75rem', color: 'rgba(255,255,255,.2)' }}>Hébergement EU · RGPD · SaaS multi-tenant · 99,9% SLA</div>
          </div>
        </div>
      </footer>
    </>
  )
}
