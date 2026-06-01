(() => {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Welcome Overlay (First visit or reload)
    const isFirstTime = sessionStorage.getItem('welcome_seen') !== 'true';
    const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload' || window.performance?.navigation?.type === 1;
    if (document.querySelector('.intro') && (isFirstTime || isReload)) {
      const welcome = document.createElement('div');
      welcome.id = 'welcome-overlay';
      welcome.innerHTML = `
        <div class="welcome-content">
          <h1 class="welcome-title">Welcome!</h1>
          <button id="enter-btn" class="welcome-art-btn"><svg viewBox="0 0 100 100" width="80" height="80"><g class="interactive-star"><polygon points="50,26 56.5,41 73,42 59,51.5 64.5,67.5 50,58 35.5,67.5 41,51.5 27,42 43.5,41" fill="rgba(255,255,255,0.85)" stroke="#fff" stroke-linejoin="round"/><circle cx="50" cy="50" r="2.5" fill="#fff"/></g></svg></button>
        </div>`;
      document.body.prepend(welcome);
      const btn = document.getElementById('enter-btn');
      if (btn) {
        setTimeout(() => btn.focus(), 100);
        btn.addEventListener('click', () => {
          welcome.classList.add('fade-out');
          sessionStorage.setItem('welcome_seen', 'true');
          welcome.addEventListener('transitionend', () => welcome.remove(), { once: true });
        });
      }
    }

    // 2. Playgrounds (Font/Theme Preview)
    const applyPreview = (key, handler) => {
      try {
        const data = JSON.parse(localStorage.getItem(key));
        if (data) handler(data);
      } catch (e) { console.error(`Error with ${key}:`, e); }
    };

    const makeBadge = (id, bottom, html, resetKey) => {
      if (document.getElementById(id)) return;
      const b = document.createElement('div');
      b.id = id;
      b.style.cssText = `position:fixed;bottom:${bottom};left:50%;transform:translateX(-50%);z-index:9999;background:rgba(26,26,26,0.9);color:#fff;padding:10px 20px;border-radius:30px;font:500 13px 'Inter',sans-serif;display:flex;align-items:center;gap:12px;box-shadow:0 10px 30px rgba(0,0,0,0.2);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.1)`;
      b.innerHTML = html;
      document.body.appendChild(b);
      document.getElementById(`clear-${resetKey}`).addEventListener('click', () => {
        localStorage.removeItem(resetKey);
        location.reload();
      });
    };

    applyPreview('previewNavFont', p => {
      if (!p.importName) return;
      document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${p.importName}&display=swap">`);
      document.querySelectorAll('nav ul li a').forEach(a => {
        Object.assign(a.style, { fontFamily: p.family, fontWeight: p.weight||'', fontStyle: p.style||'', fontSize: p.name.includes('Reenie') || p.name.includes('Aurore') ? '26px' : p.name.includes('Sacramento') ? '24px' : '20px' });
      });
      makeBadge('font-badge', '20px', `<span>🎨 Font: <strong style="color:var(--primary-accent)">${p.name}</strong></span><a href="font-demo.html" style="color:#ccc">Playground</a><button id="clear-previewNavFont" style="background:var(--primary-accent);border:none;color:#fff;padding:4px 10px;border-radius:12px;cursor:pointer">Reset</button>`, 'previewNavFont');
    });

    applyPreview('previewTheme', t => {
      if (!t.accent) return;
      const root = document.documentElement.style;
      root.setProperty('--primary-accent', t.accent);
      root.setProperty('--bg-tint', t.tint);
      if (t.bgColor) root.setProperty('--bg-color', t.bgColor);
      if (t.panelBg) root.setProperty('--panel-bg', t.panelBg);
      makeBadge('theme-badge', '70px', `<span>🎨 Theme: <strong style="color:${t.accent}">${t.name}</strong></span><a href="theme-demo.html" style="color:#ccc">Playground</a><button id="clear-previewTheme" style="background:${t.accent};border:none;color:#fff;padding:4px 10px;border-radius:12px;cursor:pointer">Reset</button>`, 'previewTheme');
    });

    // 3. Floating Nav Animation
    const navItems = document.querySelectorAll('nav ul li');
    if (navItems.length > 0) {
      const pos = [{x:8,y:15}, {x:32,y:18}, {x:58,y:12}, {x:82,y:16}];
      navItems.forEach((el, i) => {
        el.style.cssText = `left:${(pos[i]||{x:10*i}).x}%;top:${(pos[i]||{y:15}).y}px;will-change:transform`;
        el._f = { xF1: 0.15+Math.random()*.12, xF2: 0.08+Math.random()*.06, xA1: 8+Math.random()*10, xA2: 4+Math.random()*5, yF1: 0.12+Math.random()*.1, yF2: 0.06+Math.random()*.05, yA1: 4+Math.random()*6, yA2: 2+Math.random()*3, rF: 0.08+Math.random()*.07, rA: 0.6+Math.random()*.8, p: i*2.3+Math.random()*3 };
      });
      const animNav = t => {
        t /= 1000;
        navItems.forEach(el => {
          const f = el._f, p = f.p;
          el.style.transform = `translate(${f.xA1*Math.sin((t+p)*f.xF1*Math.PI*2) + f.xA2*Math.sin((t+p)*f.xF2*Math.PI*2)}px, ${f.yA1*Math.sin((t+p)*f.yF1*Math.PI*2) + f.yA2*Math.sin((t+p)*f.yF2*Math.PI*2)}px) rotate(${f.rA*Math.sin((t+p)*f.rF*Math.PI*2)}deg)`;
        });
        requestAnimationFrame(animNav);
      };
      requestAnimationFrame(animNav);
    }

    // 4. Scroll Effects (Parallax, Spy, Back-to-Top)
    const photo = document.querySelector('.photo'), photoBg = document.querySelector('.photo-bg');
    const sections = document.querySelectorAll('section[id]'), navLinks = document.querySelectorAll('nav ul li a');
    
    // Inject Back-to-Top
    const b2t = document.createElement('button');
    b2t.id = 'smart-back-to-top'; b2t.innerHTML = '↑';
    document.body.appendChild(b2t);
    b2t.onclick = () => window.scrollTo({top: 0, behavior: 'smooth'});

    let scrollRaf;
    window.addEventListener('scroll', () => {
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      scrollRaf = requestAnimationFrame(() => {
        const y = window.pageYOffset;
        if (photo && photoBg) {
          photo.style.transform = `translateY(${y*.04}px)`;
          photoBg.style.transform = `translateX(-50%) rotate(2deg) translateY(${y*.1}px)`;
        }
        
        let cur = '';
        sections.forEach(s => { if (y >= s.offsetTop - 120) cur = s.id; });
        navLinks.forEach(l => {
          l.classList.toggle('active', cur ? l.hash === `#${cur}` : y<100 && (l.hash === '#top' || !l.hash));
        });
        
        b2t.classList.toggle('visible', y > 300);
      });
    });

    // 5. Scroll Reveal
    const reveals = document.querySelectorAll('.reveal');
    if (window.IntersectionObserver) {
      const obs = new IntersectionObserver((ents, o) => ents.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('active'); o.unobserve(e.target); }
      }), { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
      reveals.forEach(r => obs.observe(r));
    } else reveals.forEach(r => r.classList.add('active'));

    // 6. Slideshow
    document.querySelectorAll('.slideshow').forEach(sw => {
      const s = sw.querySelectorAll('.slide');
      if (!s.length) return;
      let i = 0; s[i].classList.add('active');
      setInterval(() => { s[i].classList.remove('active'); i = (i+1)%s.length; s[i].classList.add('active'); }, 3500);
    });

  });
})();
