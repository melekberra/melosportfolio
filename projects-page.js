(function () {
  'use strict';

  /* --- Physics Engine for Wandering Animals --- */
  const container = document.getElementById('physics-container');
  const runners = Array.from(document.querySelectorAll('.runner-group'));
  
  if (container && runners.length > 0) {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Initialize physical properties for each runner
    runners.forEach((runner, i) => {
      const pageW = window.innerWidth;
      const pageH = window.innerHeight;

      // Start randomly across the FULL screen, below the navbar
      runner._x = Math.random() * (pageW - 300) + 50;
      runner._y = Math.random() * (pageH - 200) + 120;
      
      // Much slower random velocity to travel at a relaxed pace
      runner._vx = (Math.random() - 0.5) * 3;
      runner._vy = (Math.random() - 0.5) * 1.5;
      
      // Target velocity for smooth wandering
      runner._tvx = runner._vx;
      runner._tvy = runner._vy;
      
      // Direction flag (1 = right, -1 = left)
      runner._dir = runner._vx >= 0 ? 1 : -1;
      
      // Set initial transform
      updateTransform(runner);

      // Handle hover pausing
      runner.addEventListener('mouseenter', () => runner.classList.add('paused'));
      runner.addEventListener('mouseleave', () => runner.classList.remove('paused'));
    });

    function updateTransform(runner) {
      runner.style.transform = `translate(${runner._x}px, ${runner._y}px) scaleX(${runner._dir})`;
      // The paper should not flip, so we must un-flip it if direction is -1
      const paper = runner.querySelector('.project-paper');
      if (paper) {
         paper.style.transform = runner._dir === -1 ? 'scaleX(-1) rotate(4deg)' : 'scaleX(1) rotate(-4deg)';
      }
    }

    function animate() {
      const pageW = window.innerWidth;
      const pageH = window.innerHeight;

      // 1. Update velocities and apply target steering
      runners.forEach(runner => {
        if (runner.classList.contains('paused') || runner.classList.contains('dragging')) return;

        // Occasionally pick a new target velocity (wander)
        if (Math.random() < 0.015) {
          runner._tvx = (Math.random() - 0.5) * 4;
          runner._tvy = (Math.random() - 0.5) * 2;
        }

        // Steer towards target velocity
        runner._vx += (runner._tvx - runner._vx) * 0.02;
        runner._vy += (runner._tvy - runner._vy) * 0.02;
      });

      // Cats can now overlap peacefully without interfering with each other's path.

      // 3. Update positions, Strict Bounds, and render
      runners.forEach(runner => {
        if (runner.classList.contains('paused') || runner.classList.contains('dragging')) return;

        // Clamp velocity so they don't glitch and explode in speed
        const speed = Math.sqrt(runner._vx*runner._vx + runner._vy*runner._vy);
        if (speed > 4) {
          runner._vx = (runner._vx / speed) * 4;
          runner._vy = (runner._vy / speed) * 4;
        }

        runner._x += runner._vx;
        runner._y += runner._vy;

        // STRICT Bounds
        const marginLeft = 30;
        const marginRight = 320; // Very large to account for ribbon + paper width
        const marginTop = 120; // Don't hit navbar
        const marginBottom = 150; // Keep off bottom

        if (runner._x < marginLeft) {
          runner._x = marginLeft;
          runner._vx = Math.abs(runner._vx) * 0.5 + 0.5;
          runner._tvx = Math.abs(runner._tvx);
        } else if (runner._x > pageW - marginRight) {
          runner._x = pageW - marginRight;
          runner._vx = -Math.abs(runner._vx) * 0.5 - 0.5;
          runner._tvx = -Math.abs(runner._tvx);
        }

        if (runner._y < marginTop) {
          runner._y = marginTop;
          runner._vy = Math.abs(runner._vy) * 0.5 + 0.5;
          runner._tvy = Math.abs(runner._tvy);
        } else if (runner._y > pageH - marginBottom) {
          runner._y = pageH - marginBottom;
          runner._vy = -Math.abs(runner._vy) * 0.5 - 0.5;
          runner._tvy = -Math.abs(runner._tvy);
        }

        // Update face direction
        if (runner._vx > 0.5) runner._dir = 1;
        if (runner._vx < -0.5) runner._dir = -1;

        updateTransform(runner);
      });

      requestAnimationFrame(animate);
    }
    
    // Start physics loop
    requestAnimationFrame(animate);
  }

  /* --- Detail Overlay Logic --- */
  const overlay = document.getElementById('detail-overlay');
  const detailTitle = document.getElementById('detail-title');
  const detailContent = document.getElementById('detail-content');
  const closeBtn = document.getElementById('detail-close');
  const backdrop = document.querySelector('.detail-backdrop');

  const projectData = {
    'student-house': {
      title: 'Student House',
      type: 'gallery',
      images: ['images/interior_design_1.jpg', 'images/interior_design_2.jpg'],
      description: 'An architectural design project for a student housing complex, exploring spatial efficiency and communal living concepts.'
    },
    'kindergarten': {
      title: 'Kindergarten',
      type: 'gallery',
      images: Array.from({length: 15}, (_, i) => `images/building_knowledge_${i+1}.jpg`),
      description: 'A kindergarten design focused on child-friendly spaces, natural light, and playful structural forms.'
    },
    'mtg-portfolio': {
      title: 'MTG Portfolio',
      type: 'gallery',
      images: Array.from({length: 12}, (_, i) => `images/mtg_project_${i+1}.jpg`),
      description: 'A comprehensive portfolio documenting the MTG project process, from concept sketches to final presentation.'
    },
    'opera-monte-carlo': {
      title: 'Opéra de Monte Carlo',
      type: 'poster',
      images: ['images/poster1_melek.png'],
      description: 'A poster design inspired by the grandeur and theatrical heritage of the Opéra de Monte Carlo.'
    },
    'ancient-greek': {
      title: 'Ancient Greek',
      type: 'poster',
      images: ['images/poster2_antik.png'],
      description: 'A visual exploration of Ancient Greek art, architecture, and cultural aesthetics.'
    },
    'seref-akdik': {
      title: 'Şeref Akdik',
      type: 'poster',
      images: ['images/poster3_vize.png'],
      description: 'A poster dedicated to the legacy of Şeref Akdik, a pioneering Turkish painter.'
    },
    'south-korea-survey': {
      title: 'South Korea Survey',
      type: 'gallery',
      images: ['images/Poster 4.1.jpg', 'images/Poster 4.2.jpg'],
      description: 'A visual survey exploring the architectural and cultural landscape of South Korea.'
    }
  };

  let currentGalleryImages = [];
  let currentGalleryIndex = 0;
  let galleryImageEl = null;

  function updateGalleryImage() {
    if (galleryImageEl && currentGalleryImages.length > 0) {
      galleryImageEl.src = currentGalleryImages[currentGalleryIndex];
    }
  }

  function openDetail(projectId) {
    const data = projectData[projectId];
    if (!data || !overlay) return;

    detailTitle.textContent = data.title;
    detailContent.innerHTML = '';

    if (data.type === 'poster') {
      const img = document.createElement('img');
      img.src = data.images[0];
      img.alt = data.title;
      img.className = 'poster-img';
      detailContent.appendChild(img);
    } else if (data.type === 'gallery') {
      currentGalleryImages = data.images;
      currentGalleryIndex = 0;

      const galleryContainer = document.createElement('div');
      galleryContainer.className = 'carousel-container';

      galleryImageEl = document.createElement('img');
      galleryImageEl.className = 'poster-img carousel-img';
      updateGalleryImage();
      galleryContainer.appendChild(galleryImageEl);

      // Left Arrow
      const leftBtn = document.createElement('button');
      leftBtn.className = 'carousel-btn left';
      leftBtn.innerHTML = '&#10094;';
      leftBtn.onclick = (e) => {
        e.stopPropagation();
        currentGalleryIndex = (currentGalleryIndex - 1 + currentGalleryImages.length) % currentGalleryImages.length;
        updateGalleryImage();
      };
      galleryContainer.appendChild(leftBtn);

      // Right Arrow
      const rightBtn = document.createElement('button');
      rightBtn.className = 'carousel-btn right';
      rightBtn.innerHTML = '&#10095;';
      rightBtn.onclick = (e) => {
        e.stopPropagation();
        currentGalleryIndex = (currentGalleryIndex + 1) % currentGalleryImages.length;
        updateGalleryImage();
      };
      galleryContainer.appendChild(rightBtn);

      detailContent.appendChild(galleryContainer);
    }

    // Only show descriptions for non-poster, non-gallery items (if any left)
    if (data.description && data.type !== 'poster' && data.type !== 'gallery') {
      const desc = document.createElement('p');
      desc.className = 'detail-description';
      desc.textContent = data.description;
      detailContent.appendChild(desc);
    }

    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeDetail() {
    if (!overlay) return;
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    currentGalleryImages = [];
    currentGalleryIndex = 0;
    setTimeout(() => {
      if (!overlay.classList.contains('open')) {
        detailContent.innerHTML = '';
      }
    }, 500);
  }

  if (closeBtn) closeBtn.addEventListener('click', closeDetail);
  if (backdrop) backdrop.addEventListener('click', closeDetail);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDetail();
  });

  let activeDragRunner = null;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let hasDragged = false;

  document.querySelectorAll('.runner-group[data-project]').forEach((card) => {
    card.addEventListener('mousedown', (e) => {
      // Don't drag if clicking buttons
      if (e.target.tagName.toLowerCase() === 'button') return;
      
      activeDragRunner = card;
      hasDragged = false;

      // Calculate offset so it drags exactly where you clicked
      const rect = card.getBoundingClientRect();
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;

      card.classList.add('dragging');
      // Remove hover pause so hanging animation takes over
      card.classList.remove('paused');
    });
  });

  document.addEventListener('mousemove', (e) => {
    if (activeDragRunner) {
      hasDragged = true;
      
      // Update physics position to follow mouse
      activeDragRunner._x = e.clientX - dragOffsetX;
      activeDragRunner._y = e.clientY - dragOffsetY;
      
      // Update transform immediately for smooth dragging
      activeDragRunner.style.transform = `translate(${activeDragRunner._x}px, ${activeDragRunner._y}px) scaleX(${activeDragRunner._dir})`;
    }
  });

  document.addEventListener('mouseup', (e) => {
    if (activeDragRunner) {
      activeDragRunner.classList.remove('dragging');
      
      // If we didn't actually drag, treat it as a click to open the project
      if (!hasDragged) {
        openDetail(activeDragRunner.dataset.project);
      }
      
      // Give it some downward velocity so it falls naturally when dropped
      activeDragRunner._vy = 2;
      activeDragRunner._vx = (Math.random() - 0.5) * 2;
      
      activeDragRunner = null;
    }
  });

})();
