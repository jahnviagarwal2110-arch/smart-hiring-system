 // ==================== BACKEND API CONNECTOR ====================
    let backendOnline = false;

    async function apiFetch(path, options = {}) {
      if (window.location.protocol === 'file:') throw new Error('file:// mode');
      const res = await fetch(path, {
        headers: { 'Content-Type': 'application/json' },
        ...options
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }

    async function syncFromBackend() {
      const badge = document.getElementById('backendBadge');
      try {
        await apiFetch('/api/health');
        const [jobsRes, candRes] = await Promise.all([
          apiFetch('/api/jobs'),
          apiFetch('/api/candidates')
        ]);
        state.jobs = jobsRes.jobs || [];
        state.candidates = candRes.candidates || [];
        if (state.jobs.length && !state.jobs.some(j => j.id === state.selectedJobId)) {
          state.selectedJobId = state.jobs[0].id;
        }
        backendOnline = true;
        if (badge) {
          badge.textContent = 'SQLite Live';
          badge.className = 'ml-1.5 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]';
        }
        renderAll();
      } catch (err) {
        backendOnline = false;
        if (badge) {
          badge.textContent = 'Demo Mode';
          badge.className = 'ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]';
        }
      }
    }

// ==================== INITIAL DATA & STATE ====================
    const STORAGE_KEY = 'smart_hire_gen_era_v1';

    const DEFAULT_JOBS = [
      {
        id: 'job-1',
        title: 'Full Stack Web Developer',
        department: 'Engineering',
        minExp: 1,
        qualification: 'B.Tech / BCA / MCA',
        skills: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'Node.js', 'SQL'],
        location: 'Dehradun / Hybrid'
      },
      {
        id: 'job-2',
        title: 'UI/UX & Frontend Engineer',
        department: 'Design',
        minExp: 1,
        qualification: 'B.Tech / B.Des',
        skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Figma', 'Tailwind'],
        location: 'Haldwani / Remote'
      },
      {
        id: 'job-3',
        title: 'Backend & Database Architect',
        department: 'Data & AI',
        minExp: 2,
        qualification: 'B.Tech CSE / MCA',
        skills: ['Python', 'SQL', 'REST API', 'Database Design', 'Node.js'],
        location: 'Bhimtal / On-site'
      },
      {
        id: 'job-4',
        title: 'Associate Product Analyst',
        department: 'Product',
        minExp: 0,
        qualification: 'B.Tech / BBA / MBA',
        skills: ['SQL', 'Requirement Analysis', 'Python', 'Data Visualization'],
        location: 'Remote'
      }
    ];

    const DEFAULT_CANDIDATES = [
      {
        id: 'cand-1',
        name: 'Jahnvi Agarwal',
        role: 'Backend & System Architect',
        exp: 2,
        qualification: 'B.Tech CSE',
        skills: ['Python', 'SQL', 'Database Design', 'REST API', 'Requirement Analysis', 'JavaScript'],
        email: 'jahnviagarwal2110@gmail.com',
        stage: 'Shortlisted'
      },
      {
        id: 'cand-2',
        name: 'Vivek Singh Mehra',
        role: 'UI/UX & Frontend Engineer',
        exp: 2,
        qualification: 'B.Tech CSE',
        skills: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'Tailwind', 'Figma', 'React'],
        email: 'vivekmehra46@gmail.com',
        stage: 'Shortlisted'
      },
      {
        id: 'cand-3',
        name: 'Riya Rawat',
        role: 'Full Stack Developer',
        exp: 3,
        qualification: 'MCA',
        skills: ['JavaScript', 'React', 'Node.js', 'SQL', 'HTML', 'CSS'],
        email: 'riya.rawat@example.com',
        stage: 'Interview'
      },
      {
        id: 'cand-4',
        name: 'Karan Bisht',
        role: 'Data & Product Analyst',
        exp: 1,
        qualification: 'B.Tech IT',
        skills: ['Python', 'SQL', 'Data Visualization', 'Requirement Analysis'],
        email: 'karan.bisht@example.com',
        stage: 'Screening'
      },
      {
        id: 'cand-5',
        name: 'Ananya Pant',
        role: 'Frontend Developer',
        exp: 0,
        qualification: 'BCA',
        skills: ['HTML', 'CSS', 'JavaScript', 'Bootstrap'],
        email: 'ananya.pant@example.com',
        stage: 'Applied'
      }
    ];

    const DELIVERABLES = [
      { name: '1. Requirement Analysis and Project Planning', status: 'Completed' },
      { name: '2. System Architecture and Workflow Design', status: 'Completed' },
      { name: '3. Initial UI/Wireframe Planning', status: 'Completed' },
      { name: '4. Front-end Development', status: 'Completed' },
      { name: '5. User Registration and Login', status: 'Interactive Demo' },
      { name: '6. Candidate Profile Module', status: 'Completed' },
      { name: '7. Recruiter Dashboard', status: 'Completed' },
      { name: '8. Job Posting and Search Module', status: 'Completed' },
      { name: '9. Database Integration', status: 'Completed' },
      { name: '10. Testing and Final Deployment', status: 'Completed' }
    ];

    let state = {
      activeTab: 'overview',
      jobs: JSON.parse(JSON.stringify(DEFAULT_JOBS)),
      candidates: JSON.parse(JSON.stringify(DEFAULT_CANDIDATES)),
      selectedJobId: 'job-1',
      weights: { skill: 60, exp: 25, qual: 15 },
      stageFilter: 'All',
      compareIds: [],
      blindMode: false,
      sqlPreset: 'all_cand',
      user: { name: 'Recruiter Admin', email: 'recruiter@genera.edu', role: 'Recruiter' }
    };

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.jobs && parsed.candidates) {
          state = { ...state, ...parsed };
        }
      }
    } catch (e) {}

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          jobs: state.jobs,
          candidates: state.candidates,
          user: state.user
        }));
      } catch (e) {}
    }

    // ==================== UTILITIES & MATCHING ENGINE ====================
    function showToast(msg, type = 'info') {
      const container = document.getElementById('toastContainer');
      const colors = {
        info: 'border-sky-500/40 bg-slate-900/95 text-sky-200',
        success: 'border-emerald-500/40 bg-slate-900/95 text-emerald-200',
        warn: 'border-amber-500/40 bg-slate-900/95 text-amber-200'
      };
      const el = document.createElement('div');
      el.className = `px-4 py-3 rounded-xl border shadow-xl text-xs sm:text-sm font-medium flex items-center gap-2 backdrop-blur-md transition-all ${colors[type] || colors.info}`;
      el.innerHTML = `<span class="w-2 h-2 rounded-full bg-current"></span><span>${msg}</span>`;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 250);
      }, 3000);
    }

    function computeMatch(candidate, job, weights = state.weights) {
      const jobSkills = job.skills.map(s => s.toLowerCase().trim());
      const candSkills = candidate.skills.map(s => s.toLowerCase().trim());
      const matched = job.skills.filter(s => candSkills.includes(s.toLowerCase().trim()));
      const missing = job.skills.filter(s => !candSkills.includes(s.toLowerCase().trim()));

      const totalW = weights.skill + weights.exp + weights.qual || 1;
      const wSkill = weights.skill / totalW;
      const wExp = weights.exp / totalW;
      const wQual = weights.qual / totalW;

      const skillRatio = jobSkills.length ? matched.length / jobSkills.length : 1;
      const expRatio = job.minExp > 0 ? Math.min(1, candidate.exp / job.minExp) : 1;
      const qualMatch = candidate.qualification.toLowerCase().includes('b.tech') ||
                        candidate.qualification.toLowerCase().includes('mca') ||
                        candidate.qualification.toLowerCase().includes('bca') ? 1 : 0.7;

      const score = Math.round((skillRatio * wSkill + expRatio * wExp + qualMatch * wQual) * 100);
      return { score, matched, missing };
    }

    function getBestJobFit(candidate) {
      if (!state.jobs.length) return { title: 'N/A', score: 0 };
      let best = { title: state.jobs[0].title, score: 0 };
      state.jobs.forEach(job => {
        const res = computeMatch(candidate, job);
        if (res.score >= best.score) best = { title: job.title, score: res.score };
      });
      return best;
    }

    // ==================== THREE.JS 3D CONSTELLATION HERO ====================
    let threeMode = 'orbit'; // 'orbit' | 'pulse'
    function initHero3D() {
      const canvas = document.getElementById('hero3dCanvas');
      if (!canvas || typeof THREE === 'undefined') return;
      const parent = canvas.parentElement;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, parent.clientWidth / parent.clientHeight, 0.1, 1000);
      camera.position.z = 26;

      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(parent.clientWidth, parent.clientHeight);

      const group = new THREE.Group();
      scene.add(group);

      // Glowing 3D nodes
      const nodeCount = 54;
      const positions = [];
      const nodeGeo = new THREE.SphereGeometry(0.28, 16, 16);
      const colors = [0x38bdf8, 0x818cf8, 0xa78bfa, 0x34d399];

      for (let i = 0; i < nodeCount; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
        const mesh = new THREE.Mesh(nodeGeo, mat);
        const radius = 8 + Math.random() * 7;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        mesh.position.set(
          radius * Math.sin(phi) * Math.cos(theta) + 5,
          radius * Math.sin(phi) * Math.sin(theta),
          radius * Math.cos(phi)
        );
        mesh.userData = { basePos: mesh.position.clone(), phase: Math.random() * Math.PI * 2 };
        group.add(mesh);
        positions.push(mesh.position);
      }

      // Wireframe Icosahedron core
      const coreGeo = new THREE.IcosahedronGeometry(5.2, 1);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.25 });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.set(5, 0, 0);
      group.add(coreMesh);

      // Connection lines
      const linePositions = [];
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          if (positions[i].distanceTo(positions[j]) < 7.5) {
            linePositions.push(positions[i].x, positions[i].y, positions[i].z);
            linePositions.push(positions[j].x, positions[j].y, positions[j].z);
          }
        }
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      const lineMat = new THREE.LineBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.28 });
      const lines = new THREE.LineSegments(lineGeo, lineMat);
      group.add(lines);

      let mouseX = 0, mouseY = 0;
      parent.addEventListener('mousemove', (e) => {
        const rect = parent.getBoundingClientRect();
        mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      });

      window.addEventListener('resize', () => {
        if (!parent.clientWidth || !parent.clientHeight) return;
        camera.aspect = parent.clientWidth / parent.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(parent.clientWidth, parent.clientHeight);
      });

      let t = 0;
      function animate() {
        requestAnimationFrame(animate);
        t += 0.012;
        const speed = threeMode === 'pulse' ? 0.008 : 0.003;
        group.rotation.y += speed;
        group.rotation.x += (mouseY * 0.25 - group.rotation.x) * 0.04;
        group.rotation.z += (mouseX * 0.15 - group.rotation.z) * 0.04;
        coreMesh.rotation.y -= 0.006;
        if (threeMode === 'pulse') {
          const s = 1 + Math.sin(t * 2.5) * 0.08;
          coreMesh.scale.set(s, s, s);
        } else {
          coreMesh.scale.set(1, 1, 1);
        }
        renderer.render(scene, camera);
      }
      animate();
    }

    // 3D Tilt effect on cards
    function attachTiltEffects() {
      document.querySelectorAll('.tilt-card').forEach(card => {
        card.onmousemove = (e) => {
          const rect = card.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width - 0.5;
          const y = (e.clientY - rect.top) / rect.height - 0.5;
          card.style.transform = `perspective(900px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`;
        };
        card.onmouseleave = () => {
          card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
        };
      });
    }

    // ==================== CHARTS ====================
    let pipelineChartInst = null;
    let skillsChartInst = null;

    function renderCharts() {
      const pCanvas = document.getElementById('pipelineChart');
      const sCanvas = document.getElementById('skillsChart');
      if (!pCanvas || !sCanvas || typeof Chart === 'undefined') return;

      const stages = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Hired'];
      const stageCounts = stages.map(st => state.candidates.filter(c => c.stage === st).length);

      if (pipelineChartInst) pipelineChartInst.destroy();
      pipelineChartInst = new Chart(pCanvas, {
        type: 'doughnut',
        data: {
          labels: stages,
          datasets: [{
            data: stageCounts,
            backgroundColor: ['#64748b', '#38bdf8', '#818cf8', '#a78bfa', '#10b981'],
            borderColor: '#0f172a',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: '#cbd5e1', boxWidth: 12, font: { size: 11 } } }
          }
        }
      });

      const skillSet = ['JavaScript', 'Python', 'SQL', 'React', 'HTML', 'Node.js'];
      const candSkillCounts = skillSet.map(sk => state.candidates.filter(c => c.skills.some(s => s.toLowerCase() === sk.toLowerCase())).length);
      const jobSkillCounts = skillSet.map(sk => state.jobs.filter(j => j.skills.some(s => s.toLowerCase() === sk.toLowerCase())).length);

      if (skillsChartInst) skillsChartInst.destroy();
      skillsChartInst = new Chart(sCanvas, {
        type: 'bar',
        data: {
          labels: skillSet,
          datasets: [
            { label: 'Candidates', data: candSkillCounts, backgroundColor: 'rgba(56, 189, 248, 0.75)', borderRadius: 6 },
            { label: 'Job Demand', data: jobSkillCounts, backgroundColor: 'rgba(139, 92, 246, 0.75)', borderRadius: 6 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } }
          },
          plugins: {
            legend: { position: 'bottom', labels: { color: '#cbd5e1', boxWidth: 12, font: { size: 11 } } }
          }
        }
      });
    }

    // ==================== RENDER FUNCTIONS ====================
    function renderKPIs() {
      const shortlisted = state.candidates.filter(c => ['Shortlisted', 'Interview', 'Hired'].includes(c.stage)).length;
      const avgMatch = state.candidates.length
        ? Math.round(state.candidates.reduce((acc, c) => acc + getBestJobFit(c).score, 0) / state.candidates.length)
        : 0;

      document.getElementById('hudJobsCount').textContent = state.jobs.length;
      document.getElementById('hudCandidatesCount').textContent = state.candidates.length;
      document.getElementById('kpiCandidates').textContent = state.candidates.length;
      document.getElementById('kpiJobs').textContent = state.jobs.length;
      document.getElementById('kpiShortlisted').textContent = shortlisted;
      document.getElementById('kpiAvgMatch').textContent = avgMatch + '%';
    }

    function renderPipelineTable() {
      const tbody = document.getElementById('pipelineTableBody');
      const filtered = state.stageFilter === 'All'
        ? state.candidates
        : state.candidates.filter(c => c.stage === state.stageFilter);

      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-500 text-xs">No candidates in this stage.</td></tr>`;
        return;
      }

      const stageBadge = {
        Applied: 'bg-slate-800 text-slate-300',
        Screening: 'bg-sky-500/20 text-sky-300',
        Shortlisted: 'bg-indigo-500/20 text-indigo-300',
        Interview: 'bg-violet-500/20 text-violet-300',
        Hired: 'bg-emerald-500/20 text-emerald-300'
      };

      tbody.innerHTML = filtered.map(c => {
        const best = getBestJobFit(c);
        return `
          <tr class="hover:bg-slate-900/50 transition-colors">
            <td class="py-3 px-3">
              <div class="font-semibold text-white">${c.name}</div>
              <div class="text-xs text-slate-400">${c.qualification}</div>
            </td>
            <td class="py-3 px-3 text-slate-300 text-xs sm:text-sm">${c.role}</td>
            <td class="py-3 px-3 text-slate-300 text-xs sm:text-sm">${c.exp} yrs</td>
            <td class="py-3 px-3">
              <div class="text-xs font-semibold text-sky-300">${best.score}%</div>
              <div class="text-[11px] text-slate-400 truncate max-w-[160px]">${best.title}</div>
            </td>
            <td class="py-3 px-3">
              <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${stageBadge[c.stage] || stageBadge.Applied}">${c.stage}</span>
            </td>
            <td class="py-3 px-3 text-right">
              <select data-cand-stage="${c.id}" class="stage-select rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 px-2 py-1 focus:outline-none focus:border-sky-500">
                ${['Applied', 'Screening', 'Shortlisted', 'Interview', 'Hired'].map(st => `<option value="${st}" ${c.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('.stage-select').forEach(sel => {
        sel.onchange = (e) => {
          const id = sel.getAttribute('data-cand-stage');
          const cand = state.candidates.find(x => x.id === id);
          if (cand) {
            cand.stage = e.target.value;
            if (backendOnline) {
              apiFetch(`/api/candidates/${id}/stage`, {
                method: 'PATCH',
                body: JSON.stringify({ stage: cand.stage })
              }).catch(() => {});
            }
            saveState();
            renderAll();
            showToast(`${cand.name} moved to ${cand.stage}`, 'success');
            if (cand.stage === 'Hired' && typeof confetti === 'function') {
              confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
            }
          }
        };
      });
    }

    function renderMatcher() {
      const sel = document.getElementById('matcherJobSelect');
      sel.innerHTML = state.jobs.map(j => `<option value="${j.id}" ${j.id === state.selectedJobId ? 'selected' : ''}>${j.title} (${j.department})</option>`).join('');
      const job = state.jobs.find(j => j.id === state.selectedJobId) || state.jobs[0];
      if (!job) return;
      state.selectedJobId = job.id;

      document.getElementById('selectedJobSummary').innerHTML = `
        <div class="font-semibold text-white">${job.title}</div>
        <div class="text-slate-400">Min Exp: <span class="text-slate-200">${job.minExp} yrs</span> • Qual: <span class="text-slate-200">${job.qualification}</span></div>
        <div class="flex flex-wrap gap-1 pt-1">
          ${job.skills.map(s => `<span class="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/25">${s}</span>`).join('')}
        </div>
      `;

      const ranked = state.candidates.map(c => ({
        cand: c,
        match: computeMatch(c, job)
      })).sort((a, b) => b.match.score - a.match.score);

      updateMatch3D(ranked, job);

      const grid = document.getElementById('matcherResultsGrid');
      grid.innerHTML = ranked.map(({ cand, match }, idx) => {
        const isCompared = state.compareIds.includes(cand.id);
        const ringColor = match.score >= 75 ? '#10b981' : match.score >= 50 ? '#38bdf8' : '#f59e0b';
        const displayName = state.blindMode ? `Candidate #${idx + 1} (Blind)` : cand.name;
        return `
          <div class="glass-panel glass-hover rounded-2xl p-5 border border-slate-800 space-y-3">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h4 class="font-display font-bold text-white text-base">${displayName}</h4>
                <p class="text-xs text-slate-400">${cand.role} • ${cand.exp} yrs • ${cand.qualification}</p>
              </div>
              <div class="w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-sm text-white shrink-0" style="background: conic-gradient(${ringColor} ${match.score * 3.6}deg, #1e293b 0deg);">
                <div class="w-9 h-9 rounded-full bg-slate-950 flex items-center justify-center text-xs">${match.score}%</div>
              </div>
            </div>

            <div class="space-y-1.5 text-xs">
              <div class="text-slate-400">Matched Skills:</div>
              <div class="flex flex-wrap gap-1">
                ${match.matched.length ? match.matched.map(s => `<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">${s}</span>`).join('') : '<span class="text-slate-500">None</span>'}
              </div>
              ${match.missing.length ? `
                <div class="text-slate-400 pt-1">Skill Gaps:</div>
                <div class="flex flex-wrap gap-1">
                  ${match.missing.map(s => `<span class="px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20">${s}</span>`).join('')}
                </div>
              ` : ''}
            </div>

            <div class="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5">
              <button data-shortlist="${cand.id}" class="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-semibold transition-all">
                ${cand.stage === 'Shortlisted' ? 'Shortlisted ✓' : 'Shortlist'}
              </button>
              <button data-interview="${cand.id}" class="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-all">
                AI Interview
              </button>
              <button data-compare="${cand.id}" class="px-2.5 py-1.5 rounded-lg ${isCompared ? 'bg-violet-500 text-white' : 'bg-slate-800 text-slate-300 hover:text-white'} text-xs font-medium transition-all">
                ${isCompared ? 'Selected' : '+ Compare'}
              </button>
            </div>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('[data-shortlist]').forEach(btn => {
        btn.onclick = () => {
          const id = btn.getAttribute('data-shortlist');
          const c = state.candidates.find(x => x.id === id);
          if (c) {
            c.stage = 'Shortlisted';
            saveState();
            renderAll();
            showToast(`${c.name} shortlisted for ${job.title}`, 'success');
            if (typeof confetti === 'function') confetti({ particleCount: 45, spread: 50, origin: { y: 0.75 } });
          }
        };
      });

      grid.querySelectorAll('[data-interview]').forEach(btn => {
        btn.onclick = () => openInterviewModal(btn.getAttribute('data-interview'), job);
      });

      grid.querySelectorAll('[data-compare]').forEach(btn => {
        btn.onclick = () => {
          const id = btn.getAttribute('data-compare');
          if (state.compareIds.includes(id)) {
            state.compareIds = state.compareIds.filter(x => x !== id);
          } else {
            if (state.compareIds.length >= 2) state.compareIds.shift();
            state.compareIds.push(id);
          }
          document.getElementById('compareCount').textContent = state.compareIds.length;
          renderMatcher();
        };
      });
    }

    function renderJobs() {
      const q = (document.getElementById('jobSearchInput').value || '').toLowerCase();
      const dept = document.getElementById('jobDeptFilter').value;
      const filtered = state.jobs.filter(j => {
        const matchText = j.title.toLowerCase().includes(q) || j.skills.some(s => s.toLowerCase().includes(q));
        const matchDept = dept === 'All' || j.department === dept;
        return matchText && matchDept;
      });

      const grid = document.getElementById('jobsGrid');
      if (!filtered.length) {
        grid.innerHTML = `<div class="col-span-full text-center py-10 text-slate-400 text-sm">No matching job postings found.</div>`;
        return;
      }

      grid.innerHTML = filtered.map(j => `
        <div class="glass-panel glass-hover rounded-2xl p-5 border border-slate-800 flex flex-col justify-between space-y-4">
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[11px] font-semibold">${j.department}</span>
              <span class="text-xs text-slate-400">${j.location}</span>
            </div>
            <h3 class="font-display text-lg font-bold text-white">${j.title}</h3>
            <p class="text-xs text-slate-400">Min Exp: ${j.minExp} yrs • ${j.qualification}</p>
            <div class="flex flex-wrap gap-1.5 pt-1">
              ${j.skills.map(s => `<span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 text-[11px]">${s}</span>`).join('')}
            </div>
          </div>
          <button data-match-job="${j.id}" class="w-full py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-semibold transition-all">
            Find Matching Candidates →
          </button>
        </div>
      `).join('');

      grid.querySelectorAll('[data-match-job]').forEach(btn => {
        btn.onclick = () => {
          state.selectedJobId = btn.getAttribute('data-match-job');
          switchTab('matcher');
        };
      });
    }

    function renderCandidates() {
      const q = (document.getElementById('candSearchInput').value || '').toLowerCase();
      const minExp = parseInt(document.getElementById('candExpFilter').value || '0', 10);
      const filtered = state.candidates.filter(c => {
        const matchText = c.name.toLowerCase().includes(q) || c.role.toLowerCase().includes(q) || c.skills.some(s => s.toLowerCase().includes(q));
        return matchText && c.exp >= minExp;
      });

      const grid = document.getElementById('candidatesGrid');
      if (!filtered.length) {
        grid.innerHTML = `<div class="col-span-full text-center py-10 text-slate-400 text-sm">No matching candidates found.</div>`;
        return;
      }

      grid.innerHTML = filtered.map(c => {
        const best = getBestJobFit(c);
        return `
          <div class="glass-panel glass-hover rounded-2xl p-5 border border-slate-800 space-y-3">
            <div class="flex items-start justify-between">
              <div>
                <h3 class="font-display text-lg font-bold text-white">${c.name}</h3>
                <p class="text-xs text-sky-400 font-medium">${c.role}</p>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200 text-xs font-semibold">${c.stage}</span>
            </div>
            <div class="text-xs text-slate-400 space-y-1">
              <p>Experience: <span class="text-slate-200">${c.exp} years</span> • ${c.qualification}</p>
              <p>Email: <span class="text-slate-300">${c.email}</span></p>
              <p>Top Fit: <span class="text-emerald-400 font-semibold">${best.score}%</span> (${best.title})</p>
            </div>
            <div class="flex flex-wrap gap-1.5 pt-1">
              ${c.skills.map(s => `<span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 text-[11px]">${s}</span>`).join('')}
            </div>
          </div>
        `;
      }).join('');
    }

    function renderDeliverables() {
      const container = document.getElementById('deliverablesList');
      container.innerHTML = DELIVERABLES.map(d => `
        <div class="flex items-center justify-between p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs sm:text-sm">
          <span class="text-slate-200 font-medium">${d.name}</span>
          <span class="px-2.5 py-0.5 rounded-full ${d.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'} text-[11px] font-semibold shrink-0 ml-2">${d.status}</span>
        </div>
      `).join('');
    }

    function renderAuthUI() {
      document.getElementById('roleBadgeText').textContent = `${state.user.role}: ${state.user.name}`;
      document.getElementById('authBtnLabel').textContent = state.user.role;
    }

    // ==================== 3D MATCH ORBIT + SQL CONSOLE + AI INTERVIEW ====================
    let match3dState = { scene: null, camera: null, renderer: null, group: null, animId: null };

    function updateMatch3D(ranked, job) {
      const canvas = document.getElementById('match3dCanvas');
      const legend = document.getElementById('match3dLegend');
      if (!canvas || typeof THREE === 'undefined') return;
      const parent = canvas.parentElement;

      if (!match3dState.renderer) {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, (parent.clientWidth || 600) / (parent.clientHeight || 220), 0.1, 100);
        camera.position.set(0, 7, 14);
        camera.lookAt(0, 0, 0);
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(parent.clientWidth || 600, parent.clientHeight || 220);
        const group = new THREE.Group();
        scene.add(group);
        match3dState = { scene, camera, renderer, group, animId: null };

        function loop() {
          match3dState.animId = requestAnimationFrame(loop);
          group.rotation.y += 0.005;
          renderer.render(scene, camera);
        }
        loop();
      } else {
        match3dState.camera.aspect = (parent.clientWidth || 600) / (parent.clientHeight || 220);
        match3dState.camera.updateProjectionMatrix();
        match3dState.renderer.setSize(parent.clientWidth || 600, parent.clientHeight || 220);
      }

      const group = match3dState.group;
      while (group.children.length) group.remove(group.children[0]);

      // Central Job Core
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.1, 1),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
      );
      group.add(core);

      // Orbit rings
      [3, 5.5, 8].forEach(r => {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(r - 0.03, r + 0.03, 48),
          new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide })
        );
        ring.rotation.x = Math.PI / 2;
        group.add(ring);
      });

      const legendItems = [];
      ranked.forEach(({ cand, match }, i) => {
        const angle = (i / Math.max(1, ranked.length)) * Math.PI * 2;
        const dist = Math.max(2.0, 9.0 - (match.score / 100) * 6.8);
        const colorHex = match.score >= 75 ? 0x10b981 : match.score >= 50 ? 0x38bdf8 : 0xf59e0b;
        const cssColor = match.score >= 75 ? 'text-emerald-300' : match.score >= 50 ? 'text-sky-300' : 'text-amber-300';
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 16, 16),
          new THREE.MeshBasicMaterial({ color: colorHex })
        );
        sphere.position.set(Math.cos(angle) * dist, Math.sin(i * 1.3) * 0.8, Math.sin(angle) * dist);
        group.add(sphere);

        const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), sphere.position]);
        group.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.45 })));
        const label = state.blindMode ? `C#${i + 1}` : cand.name.split(' ')[0];
        legendItems.push(`<span class="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 ${cssColor}">${label}: ${match.score}%</span>`);
      });
      if (legend) legend.innerHTML = legendItems.join('');
    }

    async function renderSQLConsole() {
      const wrap = document.getElementById('sqlTableWrap');
      const badge = document.getElementById('sqlRowBadge');
      if (!wrap || !badge) return;

      if (backendOnline) {
        const sqlMap = {
          all_cand: 'SELECT id, name, role, exp, qualification, stage FROM candidates ORDER BY exp DESC;',
          shortlisted: "SELECT id, name, qualification, stage, email FROM candidates WHERE stage = 'Shortlisted';",
          jobs: 'SELECT id, title, department, min_exp, location FROM jobs;',
          join_match: 'SELECT id, name, role, exp, stage, interview_score FROM candidates ORDER BY interview_score DESC;'
        };
        try {
          const data = await apiFetch('/api/sql', {
            method: 'POST',
            body: JSON.stringify({ query: sqlMap[state.sqlPreset] || sqlMap.all_cand })
          });
          badge.textContent = `${data.rows.length} rows • ${data.elapsedMs}ms (SQLite)`;
          wrap.innerHTML = `
            <table class="w-full text-left font-mono text-xs border-collapse">
              <thead><tr class="border-b border-slate-800 text-slate-400">${data.columns.map(h => `<th class="py-2 px-3">${h}</th>`).join('')}</tr></thead>
              <tbody class="divide-y divide-slate-800/60 text-slate-200">
                ${data.rows.map(r => `<tr class="hover:bg-slate-900/50">${r.map(v => `<td class="py-2 px-3">${v}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          `;
          return;
        } catch (e) {}
      }

      let headers = [];
      let rows = [];
      if (state.sqlPreset === 'all_cand') {
        headers = ['id', 'name', 'role', 'exp_yrs', 'qualification', 'stage'];
        rows = [...state.candidates].sort((a, b) => b.exp - a.exp).map(c => [c.id, c.name, c.role, c.exp, c.qualification, c.stage]);
      } else if (state.sqlPreset === 'shortlisted') {
        headers = ['id', 'name', 'qualification', 'stage', 'email'];
        rows = state.candidates.filter(c => c.stage === 'Shortlisted').map(c => [c.id, c.name, c.qualification, c.stage, c.email]);
      } else if (state.sqlPreset === 'jobs') {
        headers = ['id', 'title', 'department', 'min_exp', 'location'];
        rows = state.jobs.map(j => [j.id, j.title, j.department, j.minExp, j.location]);
      } else {
        const job = state.jobs.find(j => j.id === state.selectedJobId) || state.jobs[0];
        headers = ['candidate', 'job_title', 'match_score', 'matched_skills'];
        rows = state.candidates.map(c => {
          const m = computeMatch(c, job);
          return [c.name, job.title, m.score + '%', m.matched.join(', ') || 'None'];
        });
      }

      badge.textContent = `${rows.length} rows • 3ms`;
      wrap.innerHTML = `
        <table class="w-full text-left font-mono text-xs border-collapse">
          <thead><tr class="border-b border-slate-800 text-slate-400">${headers.map(h => `<th class="py-2 px-3">${h}</th>`).join('')}</tr></thead>
          <tbody class="divide-y divide-slate-800/60 text-slate-200">
            ${rows.map(r => `<tr class="hover:bg-slate-900/50">${r.map(v => `<td class="py-2 px-3">${v}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      `;
    }

    let activeInterviewCandId = null;
    let interviewRatings = [4, 4, 3];

    function openInterviewModal(candId, job) {
      const cand = state.candidates.find(c => c.id === candId);
      if (!cand) return;
      activeInterviewCandId = candId;
      interviewRatings = [4, 4, 3];
      const match = computeMatch(cand, job);
      document.getElementById('interviewModalTitle').textContent = `AI Interview Rubric: ${state.blindMode ? 'Blind Candidate' : cand.name}`;
      document.getElementById('interviewModalSub').textContent = `Role: ${job.title} • Current Fit: ${match.score}%`;

      const q1 = match.matched.length
        ? `Deep-Dive (${match.matched[0]}): Describe a production challenge you solved using ${match.matched[0]} and how you optimized performance.`
        : `Core Fundamentals: Walk through a recent project relevant to ${job.title}.`;
      const q2 = match.missing.length
        ? `Skill Gap Probe (${match.missing[0]}): This role requires ${match.missing[0]}. How would you ramp up on it in your first 30 days?`
        : `Architecture & Scale: How would you design the database and API layer for a high-traffic ${job.title} system?`;
      const q3 = `Collaboration & Ownership: Tell us about a time you resolved a requirement ambiguity with a team.`;

      const questions = [q1, q2, q3];
      const list = document.getElementById('interviewQuestionsList');
      list.innerHTML = questions.map((q, qi) => `
        <div class="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-2">
          <div class="text-xs font-semibold text-sky-300">Question ${qi + 1}</div>
          <p class="text-xs sm:text-sm text-slate-200">${q}</p>
          <div class="flex items-center gap-1.5 pt-1">
            <span class="text-[11px] text-slate-400 mr-2">Score (1–5):</span>
            ${[1, 2, 3, 4, 5].map(val => `
              <button data-q="${qi}" data-val="${val}" class="rate-btn w-7 h-7 rounded-lg text-xs font-bold ${interviewRatings[qi] === val ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'} transition-all">${val}</button>
            `).join('')}
          </div>
        </div>
      `).join('');

      function updateScore() {
        const avg = Math.round((interviewRatings.reduce((a, b) => a + b, 0) / 15) * 100);
        document.getElementById('interviewScoreReadout').textContent = avg + '%';
      }
      updateScore();

      list.querySelectorAll('.rate-btn').forEach(btn => {
        btn.onclick = () => {
          const qi = parseInt(btn.getAttribute('data-q'), 10);
          const val = parseInt(btn.getAttribute('data-val'), 10);
          interviewRatings[qi] = val;
          list.querySelectorAll(`.rate-btn[data-q="${qi}"]`).forEach(b => {
            const bVal = parseInt(b.getAttribute('data-val'), 10);
            b.className = `rate-btn w-7 h-7 rounded-lg text-xs font-bold ${bVal === val ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'} transition-all`;
          });
          updateScore();
        };
      });

      document.getElementById('interviewModal').classList.remove('hidden');
    }

    function renderAll() {
      renderKPIs();
      renderSQLConsole();
      renderCharts();
      renderPipelineTable();
      renderMatcher();
      renderJobs();
      renderCandidates();
      renderDeliverables();
      renderAuthUI();
      attachTiltEffects();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // ==================== NAVIGATION & INTERACTIONS ====================
    function switchTab(tab) {
      state.activeTab = tab;
      document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));
      const target = document.getElementById(`view-${tab}`);
      if (target) target.classList.remove('hidden');

      document.querySelectorAll('.nav-tab').forEach(btn => {
        const active = btn.getAttribute('data-tab') === tab;
        btn.className = active
          ? 'nav-tab px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 bg-sky-500/20 text-sky-300 border border-sky-500/30'
          : 'nav-tab px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-all flex items-center gap-1.5';
      });
      document.getElementById('mobileMenu').classList.add('hidden');
      if (tab === 'dashboard') renderCharts();
      if (tab === 'matcher') renderMatcher();
    }

    document.addEventListener('DOMContentLoaded', () => {
      initHero3D();
      renderAll();
      syncFromBackend();

      // Nav tabs
      document.querySelectorAll('.nav-tab, .mobile-nav-tab').forEach(btn => {
        btn.onclick = () => switchTab(btn.getAttribute('data-tab'));
      });
      document.querySelectorAll('[data-jump]').forEach(btn => {
        btn.onclick = () => switchTab(btn.getAttribute('data-jump'));
      });
      document.getElementById('brandHomeBtn').onclick = () => switchTab('overview');
      document.getElementById('mobileMenuBtn').onclick = () => {
        document.getElementById('mobileMenu').classList.toggle('hidden');
      };

      // 3D mode toggle
      document.getElementById('toggle3dModeBtn').onclick = () => {
        threeMode = threeMode === 'orbit' ? 'pulse' : 'orbit';
        document.getElementById('mode3dLabel').textContent = threeMode === 'orbit' ? '3D Constellation: Orbit' : '3D Constellation: Pulse';
      };

      // Architecture HTTP Simulator
      document.querySelectorAll('.sim-btn').forEach(btn => {
        btn.onclick = () => {
          const type = btn.getAttribute('data-sim');
          const nodes = [0, 1, 2, 3, 2, 1].map(i => document.getElementById(`archNode${i}`));
          const statusEl = document.getElementById('simStatusText');
          const latEl = document.getElementById('simLatencyBadge');
          latEl.textContent = 'Running...';
          latEl.className = 'px-2 py-0.5 rounded bg-sky-500/20 text-sky-300';

          const steps = type === 'match'
            ? [
                '1/6 Recruiter requests candidate-job compatibility matrix...',
                '2/6 Frontend sends GET /api/match-candidates?jobId=' + state.selectedJobId,
                '3/6 Backend invokes matching & scoring engine...',
                '4/6 Database executes SQL query on candidates & skills tables...',
                '5/6 Backend ranks results & returns JSON payload...',
                '6/6 Frontend renders updated match scores (200 OK)!'
              ]
            : [
                '1/6 Recruiter submits new job requirement form...',
                '2/6 Frontend dispatches POST /api/jobs with JSON body...',
                '3/6 Backend validates fields & sanitizes skill tags...',
                '4/6 Database inserts new job record into jobs table...',
                '5/6 Backend confirms persistence (201 Created)...',
                '6/6 Frontend updates active job postings!'
              ];

          nodes.forEach((node, idx) => {
            setTimeout(() => {
              document.querySelectorAll('.arch-node').forEach(n => n.classList.remove('node-active'));
              node.classList.add('node-active');
              statusEl.textContent = steps[idx];
              if (idx === nodes.length - 1) {
                setTimeout(() => {
                  node.classList.remove('node-active');
                  latEl.textContent = '200 OK • 42ms';
                  latEl.className = 'px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300';
                }, 450);
              }
            }, idx * 420);
          });
        };
      });

      // Pipeline stage filters
      document.querySelectorAll('.stage-filter').forEach(btn => {
        btn.onclick = () => {
          state.stageFilter = btn.getAttribute('data-stage');
          document.querySelectorAll('.stage-filter').forEach(b => {
            const act = b.getAttribute('data-stage') === state.stageFilter;
            b.className = act
              ? 'stage-filter px-3 py-1 rounded-lg text-xs font-medium bg-sky-500/20 text-sky-300 border border-sky-500/30'
              : 'stage-filter px-3 py-1 rounded-lg text-xs font-medium bg-slate-900 text-slate-400 border border-slate-800 hover:text-white';
          });
          renderPipelineTable();
        };
      });

      // Matcher controls
      document.getElementById('matcherJobSelect').onchange = (e) => {
        state.selectedJobId = e.target.value;
        renderMatcher();
      };
      ['wSkillSlider', 'wExpSlider', 'wQualSlider'].forEach(id => {
        document.getElementById(id).oninput = () => {
          state.weights.skill = parseInt(document.getElementById('wSkillSlider').value, 10);
          state.weights.exp = parseInt(document.getElementById('wExpSlider').value, 10);
          state.weights.qual = parseInt(document.getElementById('wQualSlider').value, 10);
          document.getElementById('wSkillVal').textContent = state.weights.skill + '%';
          document.getElementById('wExpVal').textContent = state.weights.exp + '%';
          document.getElementById('wQualVal').textContent = state.weights.qual + '%';
          renderMatcher();
        };
      });

      // Custom Tool: Resume Skill Analyzer
      document.getElementById('sampleResumeBtn').onclick = () => {
        document.getElementById('resumeAnalyzerInput').value =
          'B.Tech CSE graduate with 2 years experience building web apps using HTML, CSS, JavaScript, Bootstrap, React, Node.js, and SQL databases.';
      };
      document.getElementById('analyzeResumeBtn').onclick = () => {
        const text = (document.getElementById('resumeAnalyzerInput').value || '').toLowerCase();
        const job = state.jobs.find(j => j.id === state.selectedJobId) || state.jobs[0];
        const resEl = document.getElementById('resumeAnalyzerResult');
        if (!text.trim()) {
          showToast('Paste some resume text or click Sample first.', 'warn');
          return;
        }
        const matched = job.skills.filter(s => text.includes(s.toLowerCase()));
        const missing = job.skills.filter(s => !text.includes(s.toLowerCase()));
        const pct = job.skills.length ? Math.round((matched.length / job.skills.length) * 100) : 100;
        resEl.classList.remove('hidden');
        resEl.innerHTML = `
          <div class="flex justify-between font-semibold text-white">
            <span>Skill Fit for ${job.title}:</span>
            <span class="text-emerald-400">${pct}%</span>
          </div>
          <div class="text-slate-300">Detected: <span class="text-emerald-300">${matched.join(', ') || 'None'}</span></div>
          ${missing.length ? `<div class="text-slate-400">Missing: <span class="text-rose-300">${missing.join(', ')}</span></div>` : ''}
        `;
      };

      // Compare modal
      document.getElementById('compareBtn').onclick = () => {
        if (state.compareIds.length < 2) {
          showToast('Select 2 candidates in Smart Matcher to compare.', 'warn');
          return;
        }
        const job = state.jobs.find(j => j.id === state.selectedJobId) || state.jobs[0];
        const body = document.getElementById('compareBody');
        body.innerHTML = state.compareIds.map(id => {
          const c = state.candidates.find(x => x.id === id);
          if (!c) return '';
          const m = computeMatch(c, job);
          return `
            <div class="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-2">
              <div class="flex justify-between items-center">
                <h4 class="font-display font-bold text-white text-base">${c.name}</h4>
                <span class="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-xs font-bold">${m.score}% Fit</span>
              </div>
              <p class="text-xs text-slate-400">${c.role} • ${c.exp} yrs • ${c.qualification}</p>
              <p class="text-xs text-slate-300">Stage: <span class="font-semibold text-white">${c.stage}</span></p>
              <div class="text-xs text-emerald-300">Matched: ${m.matched.join(', ') || 'None'}</div>
              <div class="text-xs text-rose-300">Gaps: ${m.missing.join(', ') || 'None'}</div>
            </div>
          `;
        }).join('');
        document.getElementById('compareModal').classList.remove('hidden');
      };

      // Search & filters
      document.getElementById('jobSearchInput').oninput = renderJobs;
      document.getElementById('jobDeptFilter').onchange = renderJobs;
      document.getElementById('candSearchInput').oninput = renderCandidates;
      document.getElementById('candExpFilter').onchange = renderCandidates;

      // Modal open/close
      document.querySelectorAll('[data-close-modal]').forEach(btn => {
        btn.onclick = () => document.getElementById(btn.getAttribute('data-close-modal')).classList.add('hidden');
      });
      document.getElementById('authOpenBtn').onclick = () => document.getElementById('authModal').classList.remove('hidden');
      document.getElementById('openJobModalBtn').onclick = () => document.getElementById('jobModal').classList.remove('hidden');
      document.getElementById('dashNewJobBtn').onclick = () => document.getElementById('jobModal').classList.remove('hidden');
      document.getElementById('openCandModalBtn').onclick = () => document.getElementById('candModal').classList.remove('hidden');
      document.getElementById('dashNewCandBtn').onclick = () => document.getElementById('candModal').classList.remove('hidden');

      // Auth tabs
      document.getElementById('authTabLogin').onclick = () => {
        document.getElementById('authNameWrap').classList.add('hidden');
        document.getElementById('authTabLogin').className = 'py-1.5 rounded-lg text-xs font-semibold bg-sky-500/20 text-sky-300';
        document.getElementById('authTabRegister').className = 'py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white';
      };
      document.getElementById('authTabRegister').onclick = () => {
        document.getElementById('authNameWrap').classList.remove('hidden');
        document.getElementById('authTabRegister').className = 'py-1.5 rounded-lg text-xs font-semibold bg-sky-500/20 text-sky-300';
        document.getElementById('authTabLogin').className = 'py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white';
      };
      document.getElementById('authForm').onsubmit = (e) => {
        e.preventDefault();
        const email = document.getElementById('authEmail').value.trim();
        const role = document.getElementById('authRole').value;
        const name = document.getElementById('authName').value.trim() || email.split('@')[0];
        state.user = { name, email, role };
        if (backendOnline) {
          apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(state.user) }).catch(() => {});
        }
        saveState();
        renderAuthUI();
        document.getElementById('authModal').classList.add('hidden');
        showToast(`Signed in as ${name} (${role})`, 'success');
      };

      // Create Job
      document.getElementById('jobForm').onsubmit = (e) => {
        e.preventDefault();
        const newJob = {
          id: 'job-' + Date.now(),
          title: document.getElementById('jobTitleInput').value.trim(),
          department: document.getElementById('jobDeptInput').value,
          minExp: parseInt(document.getElementById('jobExpInput').value || '0', 10),
          qualification: document.getElementById('jobQualInput').value.trim(),
          skills: document.getElementById('jobSkillsInput').value.split(',').map(s => s.trim()).filter(Boolean),
          location: document.getElementById('jobLocInput').value.trim()
        };
        if (backendOnline) {
          apiFetch('/api/jobs', { method: 'POST', body: JSON.stringify(newJob) })
            .then(r => { if (r.job) { state.jobs.unshift(r.job); state.selectedJobId = r.job.id; renderAll(); } })
            .catch(() => {});
        } else {
          state.jobs.unshift(newJob);
          state.selectedJobId = newJob.id;
          saveState();
          renderAll();
        }
        document.getElementById('jobForm').reset();
        document.getElementById('jobModal').classList.add('hidden');
        showToast(`Job "${newJob.title}" published!`, 'success');
        if (typeof confetti === 'function') confetti({ particleCount: 50, spread: 55, origin: { y: 0.7 } });
      };

      // Add Candidate
      document.getElementById('candForm').onsubmit = (e) => {
        e.preventDefault();
        const newCand = {
          id: 'cand-' + Date.now(),
          name: document.getElementById('candNameInput').value.trim(),
          role: document.getElementById('candRoleInput').value.trim(),
          exp: parseInt(document.getElementById('candExpInput').value || '0', 10),
          qualification: document.getElementById('candQualInput').value.trim(),
          skills: document.getElementById('candSkillsInput').value.split(',').map(s => s.trim()).filter(Boolean),
          email: document.getElementById('candEmailInput').value.trim(),
          stage: 'Applied'
        };
        if (backendOnline) {
          apiFetch('/api/candidates', { method: 'POST', body: JSON.stringify(newCand) })
            .then(r => { if (r.candidate) { state.candidates.unshift(r.candidate); renderAll(); } })
            .catch(() => {});
        } else {
          state.candidates.unshift(newCand);
          saveState();
          renderAll();
        }
        document.getElementById('candForm').reset();
        document.getElementById('candModal').classList.add('hidden');
        showToast(`Candidate "${newCand.name}" added!`, 'success');
      };

      // Blind Screening Toggle
      document.getElementById('blindModeBtn').onclick = () => {
        state.blindMode = !state.blindMode;
        document.getElementById('blindModeLabel').textContent = state.blindMode ? 'Blind Screening: ON' : 'Blind Screening: OFF';
        renderMatcher();
        showToast(state.blindMode ? 'Blind Screening enabled: names masked' : 'Blind Screening disabled', 'info');
      };

      // SQL Console Presets
      document.querySelectorAll('.sql-preset').forEach(btn => {
        btn.onclick = () => {
          state.sqlPreset = btn.getAttribute('data-sql');
          document.querySelectorAll('.sql-preset').forEach(b => {
            const act = b.getAttribute('data-sql') === state.sqlPreset;
            b.className = act
              ? 'sql-preset px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-200 text-xs font-mono hover:bg-sky-500/30 transition-all'
              : 'sql-preset px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs font-mono hover:text-white transition-all';
          });
          renderSQLConsole();
        };
      });

      // Save Interview Rubric
      document.getElementById('saveInterviewBtn').onclick = () => {
        const cand = state.candidates.find(c => c.id === activeInterviewCandId);
        if (cand) {
          cand.stage = 'Interview';
          saveState();
          renderAll();
          document.getElementById('interviewModal').classList.add('hidden');
          showToast(`${cand.name} approved & moved to Interview!`, 'success');
          if (typeof confetti === 'function') confetti({ particleCount: 55, spread: 55, origin: { y: 0.7 } });
        }
      };

      // Reset Demo Data
      document.getElementById('resetDemoBtn').onclick = async () => {
        if (backendOnline) {
          await apiFetch('/api/reset', { method: 'POST' }).catch(() => {});
          await syncFromBackend();
          showToast('SQLite database reset to defaults.', 'info');
          return;
        }
        state.jobs = JSON.parse(JSON.stringify(DEFAULT_JOBS));
        state.candidates = JSON.parse(JSON.stringify(DEFAULT_CANDIDATES));
        state.selectedJobId = 'job-1';
        state.compareIds = [];
        saveState();
        renderAll();
        showToast('Demo data restored to defaults.', 'info');
      };
    });
