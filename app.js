// Format currency in INR (e.g., ₹45,000)
function formatINR(num) {
  return '₹' + Number(num).toLocaleString('en-IN');
}

// Mobile Menu Toggle
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

if (menuToggle && navLinks) {
  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('mobile-open');
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('mobile-open');
    });
  });
}

// Internship Domain Filter
let activeDomain = 'All Domains';
const filterBtns = document.querySelectorAll('.domain-pill');
const selectedDomainLabel = document.getElementById('selectedDomainLabel');

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeDomain = btn.dataset.domain;
    if (selectedDomainLabel) {
      selectedDomainLabel.textContent = activeDomain;
    }
  });
});

// 50% Commission Calculator
const dealSlider = document.getElementById('dealValueSlider');
const clientSlider = document.getElementById('clientCountSlider');
const dealValueDisplay = document.getElementById('dealValueDisplay');
const clientCountDisplay = document.getElementById('clientCountDisplay');
const totalRevenueDisplay = document.getElementById('totalRevenueDisplay');
const yourPayoutDisplay = document.getElementById('yourPayoutDisplay');
const yearlyPayoutDisplay = document.getElementById('yearlyPayoutDisplay');

function updateCalculator() {
  if (!dealSlider || !clientSlider) return;
  const deal = Number(dealSlider.value);
  const clients = Number(clientSlider.value);
  const total = deal * clients;
  const payout = Math.round(total * 0.25);
  const yearly = payout * 12;

  dealValueDisplay.textContent = formatINR(deal);
  clientCountDisplay.textContent = `${clients} ${clients === 1 ? 'client' : 'clients'}`;
  totalRevenueDisplay.textContent = formatINR(total);
  yourPayoutDisplay.textContent = formatINR(payout);
  yearlyPayoutDisplay.textContent = formatINR(yearly);
}

function setCalcPreset(deal, clients) {
  if (!dealSlider || !clientSlider) return;
  dealSlider.value = deal;
  clientSlider.value = clients;
  updateCalculator();
}

if (dealSlider && clientSlider) {
  dealSlider.addEventListener('input', updateCalculator);
  clientSlider.addEventListener('input', updateCalculator);
  updateCalculator();
}

// Inquiry Modal Logic
const modal = document.getElementById('inquiryModal');
const inquiryForm = document.getElementById('inquiryForm');
const formSuccess = document.getElementById('formSuccess');
const modalTitle = document.getElementById('modalTitle');
const modalSubtitle = document.getElementById('modalSubtitle');
const inquiryTypeInput = document.getElementById('inquiryType');
const selectionLabel = document.getElementById('selectionLabel');
const userSelection = document.getElementById('userSelection');
const successMessage = document.getElementById('successMessage');
const modalTabs = document.querySelectorAll('.modal-tab');

const MODAL_CONFIG = {
  waitlist: {
    title: 'Join Product Early Access',
    subtitle: 'Be the first to know when our upcoming CANLI products launch.',
    label: 'Select Upcoming Product',
    options: [
      'SafeGuard — Women Safety App & Device',
      'Kokan Connect',
      'Magic Marathi',
      'WISDOMA — All-Religion AI',
      'CANLI Games',
      'CANLI Student Earning Platform'
    ]
  },
  service: {
    title: 'Work With CANLI',
    subtitle: 'Tell us about your app, website, brand, or marketing project.',
    label: 'Select Division / Service',
    options: [
      'App Development & Play Store Deploy',
      'Website Build & Cloud Deployment',
      'Product & Brand Creation',
      'Marketing & UGC Brand Ads',
      'Backend, APIs & Database'
    ]
  },
  internship: {
    title: 'Apply for CANLI Internship',
    subtitle: 'Work on real projects across any domain — 3 Months (₹2,000) or 6 Months (₹5,000).',
    label: 'Select Internship Plan',
    options: [
      '3-Month Internship (₹2,000)',
      '6-Month Internship (₹5,000)',
      'Custom / Group Track'
    ]
  },
  partner: {
    title: 'Join CANLI 25% Partner Program',
    subtitle: 'Bring us a customer and earn 25% commission on the deal.',
    label: 'How Do You Plan to Refer?',
    options: [
      'App & Play Store Clients',
      'Website & Cloud Clients',
      'Brand & Marketing Clients',
      'All CANLI Services'
    ]
  }
};

// Detect referral code from URL (?ref=NX-XXXX) and save in localStorage
const urlParams = new URLSearchParams(window.location.search);
const urlRef = urlParams.get('ref');
if (urlRef) {
  localStorage.setItem('nexacraft_ref', urlRef.trim().toUpperCase());
}

let lastGeneratedRefCode = '';

function getSavedReferral() {
  return localStorage.getItem('nexacraft_ref') || '';
}

function switchModalTab(type, preselectValue = null) {
  const cfg = MODAL_CONFIG[type] || MODAL_CONFIG.service;
  inquiryTypeInput.value = type;
  modalTitle.textContent = cfg.title;
  modalSubtitle.textContent = cfg.subtitle;
  selectionLabel.textContent = cfg.label;

  userSelection.innerHTML = '';
  cfg.options.forEach((opt) => {
    const optionEl = document.createElement('option');
    optionEl.value = opt;
    optionEl.textContent = opt;
    userSelection.appendChild(optionEl);
  });

  if (preselectValue && cfg.options.includes(preselectValue)) {
    userSelection.value = preselectValue;
  }

  const refGroup = document.getElementById('referralGroup');
  const refInput = document.getElementById('userReferral');
  if (refGroup && refInput) {
    refGroup.hidden = type === 'partner';
    if (type !== 'partner' && !refInput.value) {
      refInput.value = getSavedReferral();
    }
  }

  modalTabs.forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.type === type);
  });

  inquiryForm.hidden = false;
  formSuccess.hidden = true;
}

function openModal(type = 'service', preselectValue = null) {
  switchModalTab(type, preselectValue);
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}

function openEmailModal() {
  const defaultTab = document.querySelector('.modal-tab[data-type="service"]')
    ? 'service'
    : 'internship';
  openModal(defaultTab);
}

function copyEmails(btn) {
  const emails = 'sisoderahul643@gmail.com, harshinde239@gmail.com';
  navigator.clipboard?.writeText(emails);
  if (btn) {
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = 'Copy';
    }, 2000);
  }
}

function applyInternship(planName) {
  openModal('internship', planName);
  const notes = document.getElementById('userNotes');
  if (notes && activeDomain !== 'All Domains') {
    notes.value = `Preferred Domain: ${activeDomain}`;
  }
}

function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

if (modal) {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
    closeModal();
  }
});

async function handleFormSubmit(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('submitBtn');
  const name = document.getElementById('userName').value.trim();
  const phone = document.getElementById('userPhone').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  const notes = document.getElementById('userNotes').value.trim();
  const referredBy = (document.getElementById('userReferral')?.value || '').trim().toUpperCase();
  const type = inquiryTypeInput.value;
  const selection = userSelection.value;

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';
  }

  const apiType = type === 'waitlist' ? 'service' : type;
  const apiSelection =
    type === 'waitlist' ? `Waitlist: ${selection}` : selection;

  let savedRecord = null;
  try {
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: apiType,
        name,
        phone,
        email,
        selection: apiSelection,
        domain: type === 'internship' ? activeDomain : '',
        notes,
        referredBy: type === 'partner' ? '' : referredBy
      })
    });
    const data = await res.json();
    if (res.ok && data.inquiry) {
      savedRecord = data.inquiry;
    }

    // Send free email notification directly from client browser via Web3Forms
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: '4cfd6dba-754c-418e-959e-78124ede27be',
        subject: `[CANLI ${savedRecord ? savedRecord.id : 'NEW'}] ${type.toUpperCase()}: ${name}`,
        from_name: 'CANLI Website',
        name,
        email,
        phone,
        selection: apiSelection,
        domain: type === 'internship' ? activeDomain : '—',
        referred_by: referredBy || '—',
        message: notes || 'No additional notes'
      })
    }).catch(() => {});
  } catch (err) {
    console.error('Backend save error:', err);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Request →';
    }
  }

  const typeLabel =
    type === 'partner'
      ? '25% Partner registration'
      : type === 'internship'
      ? `internship application (${selection})`
      : type === 'waitlist'
      ? `early access waitlist (${selection})`
      : `project inquiry (${selection})`;

  const refText = savedRecord ? ` (Ref: ${savedRecord.id})` : '';
  successMessage.textContent = `Thanks, ${name}! Your ${typeLabel}${refText} is saved. Click below to send directly on WhatsApp or wait for our callback.`;

  const partnerCodeBox = document.getElementById('partnerCodeBox');
  const generatedRefCodeEl = document.getElementById('generatedRefCode');
  if (partnerCodeBox && generatedRefCodeEl && savedRecord && savedRecord.referralCode) {
    lastGeneratedRefCode = savedRecord.referralCode;
    generatedRefCodeEl.textContent = savedRecord.referralCode;
    partnerCodeBox.hidden = false;
  } else if (partnerCodeBox) {
    lastGeneratedRefCode = '';
    partnerCodeBox.hidden = true;
  }

  const waText = encodeURIComponent(
    `Hi CANLI! I'm ${name}.\nType: ${typeLabel}${refText}\nPhone: ${phone}\nEmail: ${email}${
      referredBy && type !== 'partner' ? `\nReferred By: ${referredBy}` : ''
    }${notes ? `\nDetails: ${notes}` : ''}`
  );
  const waBtn = document.getElementById('whatsappDirectBtn');
  if (waBtn) {
    waBtn.href = `https://wa.me/919730213645?text=${waText}`;
  }

  inquiryForm.hidden = true;
  formSuccess.hidden = false;
  inquiryForm.reset();
}

function copyReferralLink() {
  if (!lastGeneratedRefCode) return;
  const link = `${window.location.origin}/?ref=${lastGeneratedRefCode}`;
  navigator.clipboard?.writeText(link);
  const btn = document.querySelector('#partnerCodeBox button');
  if (btn) {
    btn.textContent = 'Copied Link!';
    setTimeout(() => {
      btn.textContent = 'Copy Shareable Link';
    }, 2000);
  }
}

async function lookupPartnerStats() {
  const input = document.getElementById('partnerCodeInput');
  const resultEl = document.getElementById('partnerStatsResult');
  if (!input || !resultEl) return;

  const code = input.value.trim().toUpperCase();
  if (!code) {
    resultEl.className = 'lookup-result error';
    resultEl.textContent = 'Please enter your partner code (e.g. NX-YOURCODE).';
    resultEl.hidden = false;
    return;
  }

  resultEl.className = 'lookup-result';
  resultEl.textContent = 'Checking...';
  resultEl.hidden = false;

  try {
    const res = await fetch(`/api/partner-stats?code=${encodeURIComponent(code)}`);
    const data = await res.json();
    if (!res.ok) {
      resultEl.className = 'lookup-result error';
      resultEl.textContent = data.error || 'Partner code not found.';
      return;
    }

    resultEl.innerHTML = `
      <strong>${data.partnerName}</strong> (${data.referralCode})<br/>
      Referrals: <strong>${data.referralCount}</strong> • Total 25% Earned: <strong>${formatINR(data.totalEarnings)}</strong>
    `;
  } catch {
    resultEl.className = 'lookup-result error';
    resultEl.textContent = 'Could not reach server. Please try again.';
  }
}

// Smooth Scroll Reveal Animations (with safe fallback so nothing ever stays hidden)
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: '0px 0px 120px 0px' }
  );
  revealEls.forEach((el) => observer.observe(el));
  setTimeout(() => {
    revealEls.forEach((el) => el.classList.add('visible'));
  }, 900);
} else {
  revealEls.forEach((el) => el.classList.add('visible'));
}

// Smooth 60fps Retina Canvas Backgrounds (No noisy compression artifacts)
(function initSpaceBackgrounds() {
  const heroCanvas = document.getElementById('heroCanvas');
  const sgCanvas = document.getElementById('safeguardCanvas');
  const venturesCanvas = document.getElementById('venturesCanvas');
  if (!heroCanvas && !sgCanvas && !venturesCanvas) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function setupCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }

  let heroState = setupCanvas(heroCanvas);
  let sgState = setupCanvas(sgCanvas);
  let venturesState = setupCanvas(venturesCanvas);

  const stars = Array.from({ length: 95 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.3 + 0.3,
    speed: Math.random() * 0.00018 + 0.00005,
    alpha: Math.random() * 0.65 + 0.2
  }));

  const particles = Array.from({ length: 45 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.00015,
    vy: (Math.random() - 0.5) * 0.00015,
    r: Math.random() * 1.4 + 0.4,
    alpha: Math.random() * 0.35 + 0.1
  }));

  window.addEventListener('resize', () => {
    heroState = setupCanvas(heroCanvas);
    sgState = setupCanvas(sgCanvas);
    venturesState = setupCanvas(venturesCanvas);
  });

  let startTime = performance.now();

  function render(now) {
    const t = (now - startTime) * 0.001;

    // 1. Hero: Deep Space Starfield + CANLI Celestial Horizon Glow
    if (heroState) {
      const { ctx, w, h } = heroState;
      ctx.clearRect(0, 0, w, h);

      // Soft planetary horizon glow at bottom
      const grad = ctx.createRadialGradient(w * 0.68, h * 1.18, h * 0.1, w * 0.68, h * 1.18, h * 0.85);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
      grad.addColorStop(0.35, 'rgba(129, 140, 248, 0.09)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle horizon rim arc
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 1.52, h * 0.68, Math.PI * 1.15, Math.PI * 1.85);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Drifting stars
      for (const s of stars) {
        s.y -= s.speed;
        if (s.y < 0) {
          s.y = 1;
          s.x = Math.random();
        }
        const twinkle = 0.7 + 0.3 * Math.sin(t * 1.5 + s.x * 20);
        ctx.fillStyle = `rgba(255, 255, 255, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. SafeGuard: Smooth Crimson & Silver Safety Pulse Rings
    if (sgState) {
      const { ctx, w, h } = sgState;
      ctx.clearRect(0, 0, w, h);
      const cx = w > 960 ? w * 0.76 : w * 0.5;
      const cy = w > 960 ? h * 0.5 : h * 0.72;

      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.45);
      glow.addColorStop(0, 'rgba(220, 38, 38, 0.22)');
      glow.addColorStop(0.5, 'rgba(220, 38, 38, 0.06)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 3; i++) {
        const phase = ((t * 0.32 + i / 3) % 1);
        const radius = 80 + phase * 260;
        const alpha = (1 - phase) * 0.28;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(248, 113, 113, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    }

    // 3. Ventures: Subtle Floating Stardust
    if (venturesState) {
      const { ctx, w, h } = venturesState;
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x = (p.x + p.vx + 1) % 1;
        p.y = (p.y + p.vy + 1) % 1;
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();


