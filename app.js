/* Project Clarity — Application Logic */

const App = {
  state: {
    currentScreen: 'home',
    previousScreen: null,
    privacyScore: 72,
    previousScore: 72,
    permissions: JSON.parse(JSON.stringify(PERMISSION_CATEGORIES)),
    pendingChanges: [],
    consentHistory: [...CONSENT_HISTORY],
    lastReceipt: null,
    expandedCategories: new Set(),
    expandedPermissions: new Set(),
    expandedTimeline: new Set(),
    expandedFaq: new Set(),
    isOffline: false,
    downloadProgress: 0,
    deleteStep: 0,
    bannerDismissed: false,
    scoreAnimated: false
  },

  screens: {},

  init() {
    this.registerScreens();
    this.bindGlobalEvents();
    this.syncOfflineState();
    this.navigate('home');
    this.updateScore();
  },

  syncOfflineState() {
    const banner = document.getElementById('offline-banner');
    const offline = !navigator.onLine;
    this.state.isOffline = offline;
    if (banner) banner.hidden = !offline;
  },

  registerScreens() {
    this.screens = {
      home: () => this.renderHome(),
      hub: () => this.renderHub(),
      'privacy-score': () => this.renderPrivacyScore(),
      'manage-consent': () => this.renderManageConsent(),
      'review-changes': () => this.renderReviewChanges(),
      success: () => this.renderSuccess(),
      receipt: () => this.renderReceipt(),
      'consent-history': () => this.renderConsentHistory(),
      'download-data': () => this.renderDownloadData(),
      'delete-data': () => this.renderDeleteData(),
      faq: () => this.renderFaq(),
      'data-usage': () => this.renderDataUsage(),
      'policy-updates': () => this.renderPolicyUpdates(),
      'error-save': () => this.renderErrorSave(),
      'error-conflict': () => this.renderErrorConflict(),
      'empty-history': () => this.renderEmptyHistory()
    };
  },

  bindGlobalEvents() {
    document.getElementById('sheet-backdrop')?.addEventListener('click', () => this.closeSheet());
    document.getElementById('dialog-backdrop')?.addEventListener('click', () => this.closeDialog());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeSheet();
        this.closeDialog();
      }
    });

    window.addEventListener('online', () => {
      this.state.isOffline = false;
      document.getElementById('offline-banner').hidden = true;
      this.showToast('Back online', 'success');
    });

    window.addEventListener('offline', () => {
      this.state.isOffline = true;
      document.getElementById('offline-banner').hidden = false;
    });
  },

  navigate(screen, options = {}) {
    const container = document.getElementById('screen-container');
    const prev = container.querySelector('.screen.active');

    if (prev) {
      prev.classList.remove('active');
      prev.classList.add(options.back ? 'exit-right' : 'exit-left');
      setTimeout(() => prev.remove(), 250);
    }

    this.state.previousScreen = this.state.currentScreen;
    this.state.currentScreen = screen;

    const el = document.createElement('div');
    el.className = 'screen';
    el.id = `screen-${screen}`;
    el.innerHTML = this.screens[screen]?.() || '<p>Screen not found</p>';
    container.appendChild(el);

    requestAnimationFrame(() => {
      el.classList.add('active');
      this.bindScreenEvents(screen);
      if (screen === 'privacy-score' || screen === 'hub') {
        setTimeout(() => this.animateScore(), 300);
      }
      if (screen === 'download-data') {
        this.simulateDownload();
      }
    });

    container.focus();
  },

  goBack() {
    const backMap = {
      hub: 'home',
      'privacy-score': 'hub',
      'manage-consent': 'hub',
      'review-changes': 'manage-consent',
      success: 'hub',
      receipt: 'success',
      'consent-history': 'hub',
      'download-data': 'hub',
      'delete-data': 'hub',
      faq: 'hub',
      'data-usage': 'hub',
      'policy-updates': 'hub',
      'error-save': 'review-changes',
      'error-conflict': 'review-changes',
      'empty-history': 'hub'
    };
    this.navigate(backMap[this.state.currentScreen] || 'home', { back: true });
  },

  bindScreenEvents(screen) {
    const el = document.getElementById(`screen-${screen}`);
    if (!el) return;

    el.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const action = btn.dataset.action;
        const param = btn.dataset.param;
        this.handleAction(action, param, btn);
      });
    });

    el.querySelectorAll('.toggle input:not([disabled])').forEach(toggle => {
      toggle.addEventListener('change', (e) => {
        this.handleToggleChange(e.target);
      });
    });

    el.querySelectorAll('[data-expand]').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.toggle') || e.target.closest('.learn-more-btn')) return;
        const id = item.dataset.expand;
        const type = item.dataset.expandType || 'category';
        this.toggleExpand(type, id, item);
      });
    });

    el.querySelectorAll('.learn-more-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const row = btn.closest('.permission-row');
        row?.classList.toggle('expanded');
        btn.textContent = row?.classList.contains('expanded') ? 'Show less' : 'Learn more';
      });
    });
  },

  handleAction(action, param) {
    const actions = {
      'open-hub': () => this.navigate('hub'),
      'open-score': () => this.navigate('privacy-score'),
      'open-consent': () => this.navigate('manage-consent'),
      'open-history': () => this.navigate('consent-history'),
      'open-download': () => this.navigate('download-data'),
      'open-delete': () => this.navigate('delete-data'),
      'open-faq': () => this.navigate('faq'),
      'open-data-usage': () => this.navigate('data-usage'),
      'open-policy': () => this.navigate('policy-updates'),
      'open-receipt': () => this.navigate('receipt'),
      'review-changes': () => this.navigate('review-changes'),
      'confirm-changes': () => this.confirmChanges(),
      'return-home': () => this.navigate('home'),
      'return-hub': () => this.navigate('hub'),
      'go-back': () => this.goBack(),
      'download-pdf': () => this.showToast('Receipt downloaded as PDF', 'success'),
      'export-receipt': () => this.showToast('Receipt exported', 'success'),
      'toggle-offline': () => this.toggleOffline(),
      'simulate-error': () => this.navigate('error-save'),
      'simulate-conflict': () => this.navigate('error-conflict'),
      'open-empty-history': () => this.navigate('empty-history'),
      'retry-save': () => this.confirmChanges(),
      'confirm-delete': () => this.startDeleteFlow(),
      'expand-category': () => {
        if (param) {
          const cat = document.querySelector(`[data-expand="${param}"]`);
          if (cat) this.toggleExpand('category', param, cat);
        }
      },
      'scroll-to-category': () => {
        this.navigate('manage-consent');
        setTimeout(() => {
          const cat = document.querySelector(`[data-expand="${param}"]`);
          if (cat) {
            cat.scrollIntoView({ behavior: 'smooth' });
            if (!this.state.expandedCategories.has(param)) {
              this.toggleExpand('category', param, cat);
            }
          }
        }, 400);
      }
    };
    actions[action]?.();
  },

  toggleExpand(type, id, el) {
    if (type === 'category') {
      this.state.expandedCategories.has(id)
        ? this.state.expandedCategories.delete(id)
        : this.state.expandedCategories.add(id);
      el.classList.toggle('expanded');
      const chevron = el.querySelector('.chevron');
      if (chevron) chevron.style.transform = el.classList.contains('expanded') ? 'rotate(90deg)' : '';
    } else if (type === 'timeline') {
      this.state.expandedTimeline.has(id)
        ? this.state.expandedTimeline.delete(id)
        : this.state.expandedTimeline.add(id);
      el.classList.toggle('expanded');
    } else if (type === 'faq') {
      this.state.expandedFaq.has(id)
        ? this.state.expandedFaq.delete(id)
        : this.state.expandedFaq.add(id);
      el.classList.toggle('expanded');
    }
  },

  handleToggleChange(toggle) {
    const permId = toggle.dataset.permissionId;
    const catId = toggle.dataset.categoryId;
    const category = this.state.permissions.find(c => c.id === catId);
    const permission = category?.permissions.find(p => p.id === permId);
    if (!permission) return;

    const oldStatus = permission.status;
    const newStatus = toggle.checked;
    permission.status = newStatus;

    const existing = this.state.pendingChanges.findIndex(c => c.permissionId === permId);
    if (existing >= 0) {
      if (this.getOriginalStatus(permId) === newStatus) {
        this.state.pendingChanges.splice(existing, 1);
      } else {
        this.state.pendingChanges[existing].newStatus = newStatus;
      }
    } else if (this.getOriginalStatus(permId) !== newStatus) {
      this.state.pendingChanges.push({
        permissionId: permId,
        categoryId: catId,
        name: permission.name,
        purpose: permission.purpose,
        whyNeeded: permission.whyNeeded,
        oldStatus,
        newStatus
      });
    }

    this.updatePendingUI();
    this.updateScore();
  },

  getOriginalStatus(permId) {
    for (const cat of PERMISSION_CATEGORIES) {
      const perm = cat.permissions.find(p => p.id === permId);
      if (perm) return perm.status;
    }
    return false;
  },

  updatePendingUI() {
    const count = this.state.pendingChanges.length;
    const reviewBtn = document.getElementById('review-btn');
    const badge = document.getElementById('pending-badge');
    if (reviewBtn) {
      reviewBtn.disabled = count === 0;
      reviewBtn.textContent = count > 0 ? `Review ${count} Change${count > 1 ? 's' : ''}` : 'No Changes';
    }
    if (badge) {
      badge.textContent = count;
      badge.hidden = count === 0;
    }
  },

  updateScore() {
    let score = 60;
    let totalOptional = 0;
    let grantedOptional = 0;

    this.state.permissions.forEach(cat => {
      cat.permissions.forEach(perm => {
        if (!perm.required) {
          totalOptional++;
          if (!perm.status) grantedOptional++;
        }
      });
    });

    const clarityBonus = Math.round((grantedOptional / totalOptional) * 15);
    const reviewBonus = this.state.consentHistory.length > 3 ? 5 : 0;
    const changePenalty = this.state.pendingChanges.length * 0;

    score = 60 + clarityBonus + reviewBonus - changePenalty;
    score = Math.min(100, Math.max(0, score));

    if (this.state.pendingChanges.length > 0) {
      const positiveChanges = this.state.pendingChanges.filter(c => !c.newStatus).length;
      score += positiveChanges * 2;
    }

    this.state.previousScore = this.state.privacyScore;
    this.state.privacyScore = Math.round(score);
  },

  animateScore() {
    const rings = document.querySelectorAll('.score-ring-fill');
    rings.forEach(ring => {
      const score = this.state.privacyScore;
      const circumference = 2 * Math.PI * 70;
      const offset = circumference - (score / 100) * circumference;
      ring.style.strokeDasharray = circumference;
      ring.style.strokeDashoffset = circumference;
      requestAnimationFrame(() => {
        ring.style.strokeDashoffset = offset;
      });
    });

    const numbers = document.querySelectorAll('[data-score-value]');
    numbers.forEach(el => {
      const target = this.state.privacyScore;
      let current = 0;
      const duration = 1200;
      const start = performance.now();
      const animate = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        current = Math.round(eased * target);
        el.textContent = current;
        if (progress < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    });
  },

  confirmChanges() {
    if (this.state.isOffline) {
      this.showToast('Unable to save while offline', 'error');
      return;
    }

    const btn = document.querySelector('[data-action="confirm-changes"]');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Saving...';
    }

    setTimeout(() => {
      const receipt = {
        id: `CR-${Date.now().toString(36).toUpperCase()}`,
        timestamp: new Date().toISOString(),
        version: CONSENT_VERSION,
        policyVersion: POLICY_VERSION,
        granted: this.state.pendingChanges.filter(c => c.newStatus).map(c => c.name),
        withdrawn: this.state.pendingChanges.filter(c => !c.newStatus).map(c => c.name),
        changes: [...this.state.pendingChanges]
      };

      this.state.lastReceipt = receipt;

      this.state.pendingChanges.forEach(change => {
        this.state.consentHistory.unshift({
          id: `h-${Date.now()}`,
          date: 'Just now',
          timestamp: receipt.timestamp,
          title: `${change.name} ${change.newStatus ? 'Enabled' : 'Disabled'}`,
          description: `You ${change.newStatus ? 'granted' : 'withdrew'} consent for ${change.name.toLowerCase()}.`,
          type: change.newStatus ? 'granted' : 'withdrawn',
          details: {
            permission: change.name,
            previousStatus: change.oldStatus ? 'Granted' : 'Withdrawn',
            newStatus: change.newStatus ? 'Granted' : 'Withdrawn',
            reason: 'User-initiated change via Clarity Hub',
            policyVersion: POLICY_VERSION
          }
        });
      });

      PERMISSION_CATEGORIES.forEach((origCat, ci) => {
        origCat.permissions.forEach((origPerm, pi) => {
          this.state.permissions[ci].permissions[pi].status = origPerm.status;
        });
      });

      this.state.pendingChanges.forEach(change => {
        const cat = this.state.permissions.find(c => c.id === change.categoryId);
        const perm = cat?.permissions.find(p => p.id === change.permissionId);
        if (perm) perm.status = change.newStatus;

        const origCat = PERMISSION_CATEGORIES.find(c => c.id === change.categoryId);
        const origPerm = origCat?.permissions.find(p => p.id === change.permissionId);
        if (origPerm) origPerm.status = change.newStatus;
      });

      this.state.pendingChanges = [];
      this.updateScore();
      this.navigate('success');
    }, 1800);
  },

  simulateDownload() {
    this.state.downloadProgress = 0;
    const interval = setInterval(() => {
      this.state.downloadProgress += Math.random() * 8 + 2;
      const bar = document.querySelector('.download-progress-fill');
      const percent = document.querySelector('[data-download-percent]');
      if (this.state.downloadProgress >= 100) {
        this.state.downloadProgress = 100;
        clearInterval(interval);
        if (bar) bar.style.width = '100%';
        if (percent) percent.textContent = '100%';
        setTimeout(() => this.showToast('Archive sent to your email', 'success'), 500);
        return;
      }
      if (bar) bar.style.width = `${this.state.downloadProgress}%`;
      if (percent) percent.textContent = `${Math.round(this.state.downloadProgress)}%`;
    }, 400);
  },

  startDeleteFlow() {
    this.showDialog({
      title: 'Delete your data?',
      message: 'This will permanently delete all your Instagram data. You have 30 days to recover your account before deletion is final.',
      confirmText: 'Delete My Data',
      confirmClass: 'btn--danger',
      onConfirm: () => {
        this.closeDialog();
        this.state.deleteStep = 1;
        this.navigate('delete-data');
        setTimeout(() => {
          this.state.deleteStep = 2;
          const el = document.getElementById('screen-delete-data');
          if (el) {
            el.innerHTML = this.renderDeleteProcessing();
            this.bindScreenEvents('delete-data');
          }
          setTimeout(() => {
            this.state.deleteStep = 3;
            if (el) {
              el.innerHTML = this.renderDeleteComplete();
              this.bindScreenEvents('delete-data');
            }
          }, 3000);
        }, 2000);
      }
    });
  },

  toggleOffline() {
    this.state.isOffline = !this.state.isOffline;
    document.getElementById('offline-banner').hidden = !this.state.isOffline;
    this.showToast(this.state.isOffline ? 'Simulating offline mode' : 'Back online', this.state.isOffline ? 'warning' : 'success');
  },

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'alert');
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('toast--exit');
      setTimeout(() => toast.remove(), 250);
    }, 3000);
  },

  showSheet(title, content) {
    document.getElementById('sheet-content').innerHTML = `
      <h2 class="sheet-title">${title}</h2>
      <div class="sheet-desc">${content}</div>
      <button class="btn btn--primary btn--full" data-action="close-sheet">Got it</button>
    `;
    document.getElementById('sheet-overlay').hidden = false;
    document.getElementById('sheet-content').querySelector('[data-action="close-sheet"]')
      ?.addEventListener('click', () => this.closeSheet());
  },

  closeSheet() {
    document.getElementById('sheet-overlay').hidden = true;
  },

  showDialog({ title, message, confirmText = 'OK', cancelText = 'Cancel', confirmClass = 'btn--primary', onConfirm }) {
    document.getElementById('dialog-content').innerHTML = `
      <h2 class="dialog-title">${title}</h2>
      <p class="dialog-message">${message}</p>
      <div class="dialog-actions">
        <button class="btn ${confirmClass} btn--full" id="dialog-confirm">${confirmText}</button>
        <button class="btn btn--ghost btn--full" id="dialog-cancel">${cancelText}</button>
      </div>
    `;
    document.getElementById('dialog-overlay').hidden = false;
    document.getElementById('dialog-confirm')?.addEventListener('click', onConfirm);
    document.getElementById('dialog-cancel')?.addEventListener('click', () => this.closeDialog());
  },

  closeDialog() {
    document.getElementById('dialog-overlay').hidden = true;
  },

  icon(name) {
    const icons = {
      shield: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      chevron: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="chevron"><path d="M9 18l6-6-6-6"/></svg>',
      back: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>',
      home: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>',
      search: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>',
      add: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8M8 12h8"/></svg>',
      reels: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>',
      heart: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>',
      profile: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      check: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>',
      download: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
      trash: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>',
      history: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
      settings: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
      sparkle: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>',
      megaphone: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l18-5v12l-18-5v-2z"/><path d="M11.6 16.8a3 3 0 11-5.8-1.6"/></svg>',
      location: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>',
      contacts: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>',
      camera: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>',
      microphone: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/></svg>',
      photos: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
      chart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
      share: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>',
      lock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>',
      arrow: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>',
      alert: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>',
      wifi: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z"/></svg>',
      send: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>',
      heartOutline: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>',
      more: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
      verified: '<svg width="14" height="14" viewBox="0 0 24 24" fill="#0095F6"><path d="M12 2l2.4 1.3 2.7-.3 1.3 2.4 2.4 1.3-.3 2.7 1.3 2.4-1.3 2.4.3 2.7-2.4 1.3-1.3 2.4-2.7-.3L12 22l-2.4-1.3-2.7.3-1.3-2.4-2.4-1.3.3-2.7L2.2 12l1.3-2.4-.3-2.7 2.4-1.3L6.9 3.2l2.7.3z"/><path d="M9 12l2 2 4-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      plusCircle: '<svg width="14" height="14" viewBox="0 0 24 24" fill="#0095F6" stroke="#000" stroke-width="1.5"><circle cx="12" cy="12" r="11"/><path d="M12 8v8M8 12h8" stroke="#fff" stroke-width="2"/></svg>'
    };
    return icons[name] || '';
  },

  scoreRing(score) {
    const circumference = 2 * Math.PI * 70;
    const offset = circumference - (score / 100) * circumference;
    return `
      <div class="score-ring" role="img" aria-label="Privacy Health Score: ${score} out of 100">
        <svg width="160" height="160" viewBox="0 0 160 160">
          <circle class="score-ring-bg" cx="80" cy="80" r="70"/>
          <circle class="score-ring-fill" cx="80" cy="80" r="70"
            style="stroke-dasharray: ${circumference}; stroke-dashoffset: ${circumference}"/>
        </svg>
        <div class="score-ring-value">
          <span class="score-number" data-score-value>${score}</span>
          <span class="score-max">/ 100</span>
        </div>
      </div>
    `;
  },

  navBar(title, options = {}) {
    return `
      <nav class="nav-bar" role="navigation">
        <button class="nav-btn" data-action="${options.backAction || 'go-back'}" aria-label="Go back">
          ${options.showBack !== false ? this.icon('back') : ''}
        </button>
        <h1 class="nav-bar-title">${title}</h1>
        <button class="nav-btn nav-btn--primary" data-action="${options.rightAction || ''}" aria-label="${options.rightLabel || ''}">
          ${options.rightLabel || ''}
        </button>
      </nav>
    `;
  },

  tabBar() {
    return `
      <nav class="tab-bar" role="navigation" aria-label="Main navigation">
        <button class="tab-item" aria-label="Home" data-action="return-home">${this.icon('home')}</button>
        <button class="tab-item" aria-label="Search">${this.icon('search')}</button>
        <button class="tab-item" aria-label="Create">${this.icon('add')}</button>
        <button class="tab-item" aria-label="Reels">${this.icon('reels')}</button>
        <button class="tab-item" aria-label="Profile">${this.icon('profile')}</button>
      </nav>
    `;
  },

  /* ─── SCREEN RENDERERS ─── */

  renderHome() {
    const stories = [
      { name: 'Your story', you: true },
      { name: 'priya_k', seen: false },
      { name: 'arjun.codes', seen: false },
      { name: 'meta.design', seen: false },
      { name: 'ananya_m', seen: true },
      { name: 'rohit_tech', seen: true }
    ];
    return `
      <div class="nav-bar ig-header">
        <div class="ig-wordmark">Instagram</div>
        <div class="ig-header-actions">
          <button class="nav-btn" aria-label="Activity">${this.icon('heartOutline')}</button>
          <button class="nav-btn" aria-label="Direct messages" style="position:relative;">
            ${this.icon('send')}
            <span class="dm-badge">3</span>
          </button>
        </div>
      </div>

      <div class="screen-content">
        <div class="stories-rail">
          ${stories.map(s => `
            <div class="story-item">
              <div class="story-ring ${s.you ? 'story-ring--you' : s.seen ? 'story-ring--seen' : ''}">
                <div class="story-avatar">${s.name.charAt(0).toUpperCase()}</div>
                ${s.you ? `<div class="story-add">${this.icon('add')}</div>` : ''}
              </div>
              <span class="story-name">${s.name}</span>
            </div>
          `).join('')}
        </div>

        ${!this.state.bannerDismissed ? `
        <div class="privacy-banner" data-action="open-hub" role="button" tabindex="0" aria-label="Privacy Center Available. Review your privacy settings.">
          <div class="privacy-banner-icon">${this.icon('shield')}</div>
          <div class="privacy-banner-content">
            <div class="privacy-banner-title">Privacy Center Available</div>
            <div class="privacy-banner-text">Review and manage your data permissions under India's DPDP Act. Withdrawing consent is just as easy as granting it.</div>
            <div class="privacy-banner-cta">Open Clarity Hub ${this.icon('chevron')}</div>
            <div class="trust-badge">${this.icon('lock')} DPDP Act Compliant</div>
          </div>
        </div>
        ` : ''}

        <div class="feed-post">
          <div class="feed-header">
            <div class="feed-avatar"><div class="feed-avatar-inner">M</div></div>
            <div class="feed-header-info">
              <span class="font-semibold text-base">meta.design ${this.icon('verified')}</span>
              <span class="feed-meta">Bengaluru, India · 2h</span>
            </div>
            <button class="feed-more" aria-label="More options">${this.icon('more')}</button>
          </div>
          <div class="feed-image feed-image--art1" role="img" aria-label="Illustration: Project Clarity, Privacy by Design">
            <svg viewBox="0 0 400 400" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="fg1bg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#0d2137"/>
                  <stop offset="55%" stop-color="#111a2e"/>
                  <stop offset="100%" stop-color="#0a0a0f"/>
                </linearGradient>
                <radialGradient id="fg1glow" cx="50%" cy="42%" r="55%">
                  <stop offset="0%" stop-color="#0095F6" stop-opacity="0.35"/>
                  <stop offset="100%" stop-color="#0095F6" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="fg1shield" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3fb0ff"/>
                  <stop offset="100%" stop-color="#0072c4"/>
                </linearGradient>
              </defs>
              <rect width="400" height="400" fill="url(#fg1bg)"/>
              <rect width="400" height="400" fill="url(#fg1glow)"/>
              <g opacity="0.16" stroke="#4db3ff" stroke-width="1">
                <circle cx="200" cy="180" r="90" fill="none"/>
                <circle cx="200" cy="180" r="130" fill="none"/>
                <circle cx="200" cy="180" r="170" fill="none"/>
              </g>
              <g opacity="0.5">
                <circle cx="90" cy="90" r="2.5" fill="#4db3ff"/>
                <circle cx="320" cy="70" r="2" fill="#4db3ff"/>
                <circle cx="340" cy="260" r="2.5" fill="#4db3ff"/>
                <circle cx="60" cy="300" r="2" fill="#4db3ff"/>
                <circle cx="120" cy="330" r="1.8" fill="#4db3ff"/>
                <circle cx="310" cy="330" r="2.2" fill="#4db3ff"/>
              </g>
              <g transform="translate(200,175)">
                <path d="M0,-70 L58,-46 V6 C58,52 30,80 0,96 C-30,80 -58,52 -58,6 V-46 Z"
                  fill="url(#fg1shield)" stroke="#8fd4ff" stroke-width="1.5" opacity="0.98"/>
                <path d="M0,-70 L58,-46 V6 C58,52 30,80 0,96 C-30,80 -58,52 -58,6 V-46 Z"
                  fill="none" stroke="#ffffff" stroke-opacity="0.15" stroke-width="10"/>
                <circle cx="0" cy="-2" r="20" fill="none" stroke="#0a1a2e" stroke-width="6"/>
                <rect x="-15" y="-6" width="30" height="26" rx="6" fill="#0a1a2e"/>
                <path d="M-10,-6 v-10 a10,10 0 0 1 20,0 v10" fill="none" stroke="#0a1a2e" stroke-width="6"/>
              </g>
              <text x="200" y="345" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif"
                font-size="20" font-weight="700" fill="#f5f5f5" letter-spacing="0.5">Project Clarity</text>
              <text x="200" y="368" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif"
                font-size="12.5" fill="#8fb8d9" letter-spacing="0.5">PRIVACY BY DESIGN</text>
            </svg>
          </div>
          <div class="feed-actions">
            <button aria-label="Like">${this.icon('heart')}</button>
            <button aria-label="Comment"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg></button>
            <button aria-label="Share"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"/></svg></button>
            <button aria-label="Save" style="margin-left:auto;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg></button>
          </div>
          <div class="feed-likes">Liked by <span class="font-semibold">ananya_m</span> and <span class="font-semibold">2,847 others</span></div>
          <div class="feed-caption"><span class="font-semibold">meta.design</span> Building trust through transparency. Project Clarity puts you in control of your data. 🇮🇳 #DPDP #Privacy</div>
          <div class="feed-comments-link">View all 132 comments</div>
        </div>

        <div class="feed-post">
          <div class="feed-header">
            <div class="feed-avatar"><div class="feed-avatar-inner">I</div></div>
            <div class="feed-header-info">
              <span class="font-semibold text-base">instagram ${this.icon('verified')}</span>
              <span class="feed-meta">Sponsored · Privacy</span>
            </div>
            <button class="feed-more" aria-label="More options">${this.icon('more')}</button>
          </div>
          <div class="feed-image feed-image--art2" role="img" aria-label="Illustration: Instagram privacy matters">
            <svg viewBox="0 0 400 400" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="fg2bg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#833ab4"/>
                  <stop offset="45%" stop-color="#fd1d1d"/>
                  <stop offset="100%" stop-color="#fcb045"/>
                </linearGradient>
                <radialGradient id="fg2ring" cx="50%" cy="50%" r="50%">
                  <stop offset="60%" stop-color="#ffffff" stop-opacity="0"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.12"/>
                </radialGradient>
              </defs>
              <rect width="400" height="400" fill="url(#fg2bg)"/>
              <rect width="400" height="400" fill="url(#fg2ring)"/>
              <g opacity="0.9" stroke="#ffffff" stroke-width="2.5" fill="none">
                <circle cx="200" cy="185" r="46"/>
                <circle cx="200" cy="185" r="70" opacity="0.6"/>
                <circle cx="200" cy="185" r="94" opacity="0.3"/>
              </g>
              <g transform="translate(200,185)" fill="#ffffff">
                <rect x="-16" y="-6" width="32" height="24" rx="6"/>
                <path d="M-11,-6 v-9 a11,11 0 0 1 22,0 v9" fill="none" stroke="#ffffff" stroke-width="5"/>
                <circle cx="0" cy="8" r="3.2" fill="#fd1d1d"/>
              </g>
              <text x="200" y="322" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif"
                font-size="19" font-weight="700" fill="#ffffff" letter-spacing="0.5">Your Privacy Matters</text>
              <text x="200" y="345" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif"
                font-size="12.5" fill="#ffffff" fill-opacity="0.85" letter-spacing="0.5">INSTAGRAM INDIA · DPDP ACT</text>
            </svg>
          </div>
          <div class="feed-actions">
            <button aria-label="Like">${this.icon('heart')}</button>
            <button aria-label="Comment"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg></button>
            <button aria-label="Share"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"/></svg></button>
          </div>
          <div class="feed-caption"><span class="font-semibold">instagram</span> Your privacy matters. Tap the banner above to review your consent settings.</div>
        </div>
      </div>

      ${this.tabBar()}
    `;
  },

  renderHub() {
    const scoreDelta = this.state.privacyScore - this.state.previousScore;
    return `
      ${this.navBar('Clarity Hub')}
      <div class="screen-content">
        <div class="hub-score-section">
          <span class="hub-score-label">Privacy Health Score</span>
          ${this.scoreRing(this.state.privacyScore)}
          ${scoreDelta !== 0 ? `<span class="hub-score-change">${scoreDelta > 0 ? '↑' : '↓'} ${Math.abs(scoreDelta)} points</span>` : ''}
          <p class="text-sm text-secondary" style="text-align:center;max-width:280px;line-height:1.5;">
            Your score reflects how well your privacy settings match your preferences. Review permissions to improve it.
          </p>
          <button class="btn btn--primary btn--sm" data-action="open-score">View Score Details</button>
        </div>

        <div class="section-header">
          <span class="section-title">Consent Health</span>
        </div>
        <div style="padding:0 16px 16px;">
          <div class="card">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span class="text-sm text-secondary">Active Permissions</span>
              <span class="text-sm font-semibold">${this.countActivePermissions()}</span>
            </div>
            <div class="progress-bar"><div class="progress-bar-fill" style="width:${this.countActivePermissions() / this.countTotalPermissions() * 100}%"></div></div>
            <p class="text-xs text-tertiary" style="margin-top:8px;">${this.countWithdrawnPermissions()} permissions withdrawn</p>
          </div>
        </div>

        <div class="section-header">
          <span class="section-title">Recent Privacy Activity</span>
          <button class="section-action" data-action="open-history">See all</button>
        </div>
        ${this.state.consentHistory.slice(0, 3).map(h => `
          <div class="activity-item">
            <div class="activity-dot activity-dot--${h.type}"></div>
            <div>
              <div class="text-base">${h.title}</div>
              <div class="text-sm text-secondary">${h.date}</div>
            </div>
          </div>
        `).join('')}

        <div class="section-header">
          <span class="section-title">Recommended Actions</span>
        </div>
        ${RECOMMENDED_ACTIONS.map(ra => `
          <div class="recommended-action" data-action="${ra.action === 'manage-consent' ? 'scroll-to-category' : 'open-hub'}" data-param="${ra.category || ''}">
            <div style="flex:1;">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:2px;">
                <span class="text-base">${ra.title}</span>
                <span class="priority-badge priority-badge--${ra.priority}">${ra.priority}</span>
              </div>
              <div class="text-sm text-secondary">${ra.description}</div>
            </div>
            ${this.icon('chevron')}
          </div>
        `).join('')}

        <div class="section-header">
          <span class="section-title">Privacy Timeline</span>
        </div>
        <div style="padding:0 16px 8px;">
          <div class="card card--interactive" data-action="open-history">
            <div class="text-sm text-secondary" style="margin-bottom:8px;">Last 30 days</div>
            ${this.state.consentHistory.slice(0, 2).map(h => `
              <div style="display:flex;gap:8px;padding:4px 0;">
                <div class="activity-dot activity-dot--${h.type}" style="margin-top:5px;"></div>
                <div class="text-sm">${h.title} <span class="text-tertiary">· ${h.date}</span></div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="section-header">
          <span class="section-title">Manage</span>
        </div>
        <div class="hub-grid">
          <div class="hub-grid-item" data-action="open-consent" role="button" tabindex="0">
            <div class="hub-grid-icon">${this.icon('settings')}</div>
            <span class="hub-grid-label">Manage Permissions</span>
          </div>
          <div class="hub-grid-item" data-action="open-history" role="button" tabindex="0">
            <div class="hub-grid-icon">${this.icon('history')}</div>
            <span class="hub-grid-label">Consent History</span>
          </div>
          <div class="hub-grid-item" data-action="open-download" role="button" tabindex="0">
            <div class="hub-grid-icon">${this.icon('download')}</div>
            <span class="hub-grid-label">Download My Data</span>
          </div>
          <div class="hub-grid-item" data-action="open-delete" role="button" tabindex="0">
            <div class="hub-grid-icon" style="color:var(--ig-error);">${this.icon('trash')}</div>
            <span class="hub-grid-label">Delete My Data</span>
          </div>
          <div class="hub-grid-item" data-action="open-faq" role="button" tabindex="0">
            <div class="hub-grid-icon">${this.icon('shield')}</div>
            <span class="hub-grid-label">Privacy FAQ</span>
          </div>
          <div class="hub-grid-item" data-action="open-data-usage" role="button" tabindex="0">
            <div class="hub-grid-icon">${this.icon('chart')}</div>
            <span class="hub-grid-label">Data Usage Summary</span>
          </div>
        </div>

        <div class="section-header">
          <span class="section-title">Recent Policy Updates</span>
          <button class="section-action" data-action="open-policy">See all</button>
        </div>
        ${POLICY_UPDATES.slice(0, 2).map(pu => `
          <div class="policy-item" data-action="open-policy">
            ${pu.isNew ? '<span class="policy-badge">New</span>' : ''}
            <div class="text-base font-semibold">${pu.title}</div>
            <div class="text-sm text-secondary">${pu.date} · v${pu.version}</div>
          </div>
        `).join('')}

        <div class="section-header">
          <span class="section-title text-tertiary" style="font-size:12px;">Prototype Controls</span>
        </div>
        <div style="padding:0 16px 32px;display:flex;flex-wrap:wrap;gap:8px;">
          <button class="btn btn--secondary btn--sm" data-action="simulate-error">Error: Unable to Save</button>
          <button class="btn btn--secondary btn--sm" data-action="simulate-conflict">Error: Conflict</button>
          <button class="btn btn--secondary btn--sm" data-action="open-empty-history">Empty: No History</button>
          <button class="btn btn--secondary btn--sm" data-action="toggle-offline">Toggle Offline</button>
        </div>
      </div>
    `;
  },

  renderPrivacyScore() {
    const factors = [
      { label: 'Permissions Reviewed', value: 85, status: 'good' },
      { label: 'Optional Permissions Minimized', value: this.countWithdrawnPermissions() > 2 ? 90 : 60, status: this.countWithdrawnPermissions() > 2 ? 'good' : 'fair' },
      { label: 'Consent History Active', value: 75, status: 'good' },
      { label: 'Policy Acknowledgment', value: 100, status: 'good' },
      { label: 'Two-Factor Authentication', value: 0, status: 'missing' }
    ];

    return `
      ${this.navBar('Privacy Health Score')}
      <div class="screen-content">
        <div class="hub-score-section">
          ${this.scoreRing(this.state.privacyScore)}
          <p class="text-base text-secondary" style="text-align:center;max-width:300px;line-height:1.5;">
            ${this.getScoreExplanation()}
          </p>
        </div>

        <div class="section-header">
          <span class="section-title">Score Factors</span>
        </div>
        ${factors.map(f => `
          <div style="padding:12px 16px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
              <span class="text-base">${f.label}</span>
              <span class="text-sm ${f.status === 'good' ? 'text-success' : f.status === 'missing' ? 'text-error' : 'text-warning'}">
                ${f.status === 'good' ? 'Good' : f.status === 'missing' ? 'Not set up' : 'Fair'}
              </span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar-fill" style="width:${f.value}%;${f.status === 'missing' ? 'background:var(--ig-border);' : ''}"></div>
            </div>
          </div>
        `).join('')}

        <div class="section-header">
          <span class="section-title">How to Improve</span>
        </div>
        <div style="padding:0 16px 24px;">
          <div class="card">
            <div class="list-item" style="padding:8px 0;" data-action="open-consent">
              <div class="list-item-content">
                <div class="list-item-title">Review optional permissions</div>
                <div class="list-item-subtitle">Disable permissions you don't need</div>
              </div>
              ${this.icon('chevron')}
            </div>
            <div class="list-item" style="padding:8px 0;" data-action="open-history">
              <div class="list-item-content">
                <div class="list-item-title">Check consent history</div>
                <div class="list-item-subtitle">Review recent changes to your settings</div>
              </div>
              ${this.icon('chevron')}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  renderManageConsent() {
    const pendingCount = this.state.pendingChanges.length;
    return `
      ${this.navBar('Manage Consent')}
      <div class="screen-content screen-content--footer">
        <p class="text-sm text-secondary" style="padding:12px 16px;line-height:1.5;">
          Control how Instagram uses your data. Required permissions are needed for core features. All optional permissions can be withdrawn at any time.
        </p>

        ${this.state.permissions.map(cat => `
          <div class="consent-category ${this.state.expandedCategories.has(cat.id) ? 'expanded' : ''}" data-expand="${cat.id}" data-expand-type="category">
            <div class="consent-category-header">
              <div class="consent-category-icon">${this.icon(cat.icon)}</div>
              <div class="consent-category-info">
                <div class="consent-category-name">${cat.name}</div>
                <div class="consent-category-count">${cat.permissions.length} permission${cat.permissions.length > 1 ? 's' : ''}</div>
              </div>
              <span class="chevron" style="transition:transform 0.25s;${this.state.expandedCategories.has(cat.id) ? 'transform:rotate(90deg);' : ''}">${this.icon('chevron')}</span>
            </div>
            ${cat.permissions.map(perm => `
              <div class="consent-permission">
                <div class="permission-row">
                  <div class="permission-header">
                    <div>
                      <div class="permission-name">${perm.name}</div>
                      <div class="permission-purpose">${perm.purpose}</div>
                      <span class="permission-status permission-status--${perm.required ? 'required' : perm.status ? 'on' : 'off'}">
                        ${perm.required ? 'Required' : perm.status ? 'Granted' : 'Withdrawn'}
                      </span>
                    </div>
                    <label class="toggle" aria-label="Toggle ${perm.name}">
                      <input type="checkbox" ${perm.status ? 'checked' : ''} ${perm.required ? 'disabled' : ''}
                        data-permission-id="${perm.id}" data-category-id="${cat.id}">
                      <div class="toggle-track"><div class="toggle-thumb"></div></div>
                    </label>
                  </div>
                  <button class="learn-more-btn" aria-expanded="false">Learn more</button>
                  <div class="permission-details">
                    <strong>Why Instagram needs this:</strong> ${perm.whyNeeded}<br><br>
                    ${perm.learnMore}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>

      <div class="sticky-footer">
        <button class="btn btn--primary btn--full" id="review-btn" data-action="review-changes"
          ${pendingCount === 0 ? 'disabled' : ''}>
          ${pendingCount > 0 ? `Review ${pendingCount} Change${pendingCount > 1 ? 's' : ''}` : 'No Changes'}
        </button>
      </div>
    `;
  },

  renderReviewChanges() {
    const now = new Date();
    return `
      ${this.navBar('Review Changes')}
      <div class="screen-content screen-content--footer">
        <p class="text-sm text-secondary" style="padding:12px 16px;line-height:1.5;">
          Please review your consent changes before saving. These changes will take effect immediately.
        </p>

        ${this.state.pendingChanges.map((change, i) => `
          <div class="review-change">
            <div class="review-change-header">Change ${i + 1} of ${this.state.pendingChanges.length}</div>
            <div class="text-base font-semibold" style="margin-bottom:12px;">${change.name}</div>

            <div class="review-permission-flow">
              <div class="review-status review-status--old">
                <div class="review-status-label">Previous</div>
                <div class="review-status-value">${change.oldStatus ? 'Granted' : 'Withdrawn'}</div>
              </div>
              <div class="review-arrow">${this.icon('arrow')}</div>
              <div class="review-status review-status--new">
                <div class="review-status-label">New</div>
                <div class="review-status-value">${change.newStatus ? 'Granted' : 'Withdrawn'}</div>
              </div>
            </div>

            <div class="review-impact">
              <div class="review-impact-item">
                <span class="review-impact-label">Reason</span>
                <span>User-initiated change via Clarity Hub</span>
              </div>
              <div class="review-impact-item">
                <span class="review-impact-label">Business impact</span>
                <span>${change.newStatus ? 'Full feature functionality enabled' : 'Some features may be limited'}</span>
              </div>
              <div class="review-impact-item">
                <span class="review-impact-label">Privacy impact</span>
                <span>${change.newStatus ? 'Additional data collection enabled' : 'Data collection stopped for this permission'}</span>
              </div>
              <div class="review-impact-item">
                <span class="review-impact-label">App changes</span>
                <span>${this.getAppImpact(change)}</span>
              </div>
            </div>

            <div class="review-meta">
              <div style="display:flex;justify-content:space-between;">
                <span class="text-tertiary">Consent timestamp</span>
                <span>${now.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
              </div>
              <div style="display:flex;justify-content:space-between;">
                <span class="text-tertiary">Version</span>
                <span>${CONSENT_VERSION}</span>
              </div>
              <div style="display:flex;justify-content:space-between;">
                <span class="text-tertiary">Processing time</span>
                <span>Immediate</span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="sticky-footer" style="display:flex;flex-direction:column;gap:8px;">
        <button class="btn btn--primary btn--full" data-action="confirm-changes">Confirm Changes</button>
        <button class="btn btn--ghost btn--full" data-action="go-back">Go Back & Edit</button>
      </div>
    `;
  },

  renderSuccess() {
    const receipt = this.state.lastReceipt;
    const ts = receipt ? new Date(receipt.timestamp) : new Date();
    return `
      <div class="success-screen">
        <div class="success-icon" role="img" aria-label="Success">${this.icon('check')}</div>
        <h2 class="success-title">Changes Saved</h2>
        <p class="success-subtitle">Your consent preferences have been updated. A digital receipt has been generated for your records.</p>

        <div class="success-details">
          <div class="success-detail-row">
            <span class="text-secondary">Consent Receipt</span>
            <span class="text-success font-semibold">Generated</span>
          </div>
          <div class="success-detail-row">
            <span class="text-secondary">Timestamp</span>
            <span>${ts.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
          </div>
          <div class="success-detail-row">
            <span class="text-secondary">Privacy Score</span>
            <span class="text-success font-semibold">${this.state.privacyScore} / 100 ↑</span>
          </div>
          <div class="success-detail-row">
            <span class="text-secondary">Receipt ID</span>
            <span class="text-sm">${receipt?.id || '—'}</span>
          </div>
        </div>

        <div class="success-actions">
          <button class="btn btn--primary btn--full" data-action="open-receipt">View Receipt</button>
          <button class="btn btn--secondary btn--full" data-action="download-pdf">Download Receipt</button>
          <button class="btn btn--ghost btn--full" data-action="return-hub">Return to Dashboard</button>
        </div>
      </div>
    `;
  },

  renderReceipt() {
    const r = this.state.lastReceipt;
    if (!r) return `${this.navBar('Consent Receipt')}<div class="empty-state"><div class="empty-title">No receipt available</div></div>`;

    const ts = new Date(r.timestamp);
    return `
      ${this.navBar('Consent Receipt', { rightAction: 'export-receipt', rightLabel: 'Export' })}
      <div class="screen-content">
        <div class="receipt">
          <div class="receipt-header">
            <div class="receipt-logo">Instagram</div>
            <div class="receipt-type">Digital Consent Receipt</div>
          </div>
          <div class="receipt-body">
            <div class="receipt-row">
              <span class="receipt-row-label">Consent ID</span>
              <span class="font-semibold">${r.id}</span>
            </div>
            <div class="receipt-row">
              <span class="receipt-row-label">Timestamp</span>
              <span>${ts.toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'medium' })}</span>
            </div>
            <div class="receipt-row">
              <span class="receipt-row-label">Version</span>
              <span>${r.version}</span>
            </div>
            <div class="receipt-row">
              <span class="receipt-row-label">Policy Version</span>
              <span>${r.policyVersion}</span>
            </div>

            ${r.granted.length > 0 ? `
              <div class="receipt-section">
                <div class="receipt-section-title">Permissions Granted</div>
                ${r.granted.map(p => `
                  <div class="receipt-permission"><span class="text-success">✓</span> ${p}</div>
                `).join('')}
              </div>
            ` : ''}

            ${r.withdrawn.length > 0 ? `
              <div class="receipt-section">
                <div class="receipt-section-title">Permissions Withdrawn</div>
                ${r.withdrawn.map(p => `
                  <div class="receipt-permission"><span class="text-warning">✕</span> ${p}</div>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <div class="receipt-footer">
            This receipt is generated under the Digital Personal Data Protection Act, 2023.<br>
            Instagram · Meta Platforms, Inc. · India
          </div>
        </div>

        <div style="padding:0 16px 24px;display:flex;flex-direction:column;gap:8px;">
          <button class="btn btn--primary btn--full" data-action="download-pdf">${this.icon('download')} Download PDF</button>
          <button class="btn btn--secondary btn--full" data-action="export-receipt">Export as JSON</button>
        </div>
      </div>
    `;
  },

  renderConsentHistory() {
    const grouped = {};
    this.state.consentHistory.forEach(h => {
      if (!grouped[h.date]) grouped[h.date] = [];
      grouped[h.date].push(h);
    });

    return `
      ${this.navBar('Consent History')}
      <div class="screen-content">
        <div class="timeline">
          ${Object.entries(grouped).map(([date, events]) => `
            <div class="timeline-group">
              <div class="timeline-date">${date}</div>
              ${events.map((h, i) => `
                <div class="timeline-event ${this.state.expandedTimeline.has(h.id) ? 'expanded' : ''}"
                  data-expand="${h.id}" data-expand-type="timeline" role="button" tabindex="0"
                  aria-expanded="${this.state.expandedTimeline.has(h.id)}">
                  <div class="timeline-line">
                    <div class="timeline-dot timeline-dot--${h.type}"></div>
                    ${i < events.length - 1 ? '<div class="timeline-connector"></div>' : ''}
                  </div>
                  <div class="timeline-content">
                    <div class="timeline-title">${h.title}</div>
                    <div class="timeline-desc">${h.description}</div>
                    <div class="timeline-details">
                      ${h.details.permission ? `<div><strong>Permission:</strong> ${h.details.permission}</div>` : ''}
                      ${h.details.previousStatus ? `<div><strong>Previous:</strong> ${h.details.previousStatus}</div>` : ''}
                      ${h.details.newStatus ? `<div><strong>New status:</strong> ${h.details.newStatus}</div>` : ''}
                      ${h.details.policyVersion ? `<div><strong>Policy version:</strong> ${h.details.policyVersion}</div>` : ''}
                      ${h.details.summary ? `<div style="margin-top:8px;">${h.details.summary}</div>` : ''}
                      ${h.details.effectiveDate ? `<div><strong>Effective:</strong> ${h.details.effectiveDate}</div>` : ''}
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  renderDownloadData() {
    return `
      ${this.navBar('Download My Data')}
      <div class="screen-content">
        <div class="process-screen">
          <div class="process-icon">${this.icon('download')}</div>
          <h2 class="process-title">Preparing Archive</h2>
          <p class="process-desc">We're compiling your Instagram data into a downloadable archive. You'll receive an email when it's ready.</p>

          <div class="process-progress">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span class="text-sm text-secondary">Progress</span>
              <span class="text-sm font-semibold" data-download-percent>0%</span>
            </div>
            <div class="progress-bar progress-bar--animated">
              <div class="progress-bar-fill download-progress-fill" style="width:0%"></div>
            </div>
          </div>

          <div class="process-stats">
            <div class="process-stat">
              <span class="text-secondary">Estimated file size</span>
              <span class="font-semibold">~1.4 GB</span>
            </div>
            <div class="process-stat">
              <span class="text-secondary">Delivery method</span>
              <span>Email link</span>
            </div>
            <div class="process-stat">
              <span class="text-secondary">Estimated time</span>
              <span>15–30 minutes</span>
            </div>
            <div class="process-stat">
              <span class="text-secondary">Link expires in</span>
              <span>4 days</span>
            </div>
          </div>
        </div>

        <div class="section-header">
          <span class="section-title">What's included</span>
        </div>
        ${DATA_USAGE_SUMMARY.map(d => `
          <div class="data-usage-item">
            <span class="data-usage-label">${d.label}</span>
            <div class="data-usage-meta">
              <div class="data-usage-size">${d.size}</div>
              <div class="data-usage-count">${d.items.toLocaleString()} items</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  },

  renderDeleteData() {
    if (this.state.deleteStep === 0) {
      return `
        ${this.navBar('Delete My Data')}
        <div class="screen-content screen-content--footer">
          <div class="warning-box">
            <div class="warning-box-title">${this.icon('alert')} Warning</div>
            <div class="warning-box-text">
              Deleting your data is permanent and cannot be undone after the recovery period. Please read carefully before proceeding.
            </div>
          </div>

          <div class="section-header"><span class="section-title">What will happen</span></div>
          <ul class="warning-list" style="padding:0 16px 16px 32px;">
            <li>All your posts, stories, reels, and messages will be permanently deleted</li>
            <li>Your profile, followers, and following lists will be removed</li>
            <li>Connected third-party apps will lose access to your data</li>
            <li>Your username will become available for others to use</li>
            <li>Consent records will be archived per DPDP Act requirements</li>
          </ul>

          <div class="section-header"><span class="section-title">Recovery Period</span></div>
          <div style="padding:0 16px;">
            <div class="card">
              <p class="text-sm" style="line-height:1.5;">
                You have <strong>30 days</strong> to recover your account after requesting deletion. Log in within this period to cancel the deletion. After 30 days, deletion is final and irreversible.
              </p>
            </div>
          </div>
        </div>

        <div class="sticky-footer" style="display:flex;flex-direction:column;gap:8px;">
          <button class="btn btn--danger btn--full" data-action="confirm-delete">Delete My Data</button>
          <button class="btn btn--ghost btn--full" data-action="go-back">Cancel</button>
        </div>
      `;
    }
    return this.renderDeleteProcessing();
  },

  renderDeleteProcessing() {
    return `
      ${this.navBar('Delete My Data')}
      <div class="process-screen" style="min-height:60vh;">
        <div class="spinner" style="width:48px;height:48px;border-width:3px;margin-bottom:24px;"></div>
        <h2 class="process-title">Processing Deletion</h2>
        <p class="process-desc">Your deletion request is being processed. This may take a few moments.</p>
        <div class="progress-bar progress-bar--animated" style="width:100%;">
          <div class="progress-bar-fill" style="width:65%"></div>
        </div>
      </div>
    `;
  },

  renderDeleteComplete() {
    return `
      ${this.navBar('Delete My Data')}
      <div class="success-screen">
        <div class="success-icon" style="background:rgba(88,195,34,0.15);">${this.icon('check')}</div>
        <h2 class="success-title">Deletion Requested</h2>
        <p class="success-subtitle">Your account is scheduled for deletion. You have 30 days to recover it by logging back in.</p>
        <div class="success-details">
          <div class="success-detail-row">
            <span class="text-secondary">Recovery deadline</span>
            <span>${new Date(Date.now() + 30 * 86400000).toLocaleDateString('en-IN', { dateStyle: 'long' })}</span>
          </div>
          <div class="success-detail-row">
            <span class="text-secondary">Status</span>
            <span class="text-warning font-semibold">Pending deletion</span>
          </div>
        </div>
        <button class="btn btn--primary btn--full" data-action="return-hub">Return to Dashboard</button>
      </div>
    `;
  },

  renderFaq() {
    return `
      ${this.navBar('Privacy FAQ')}
      <div class="screen-content">
        ${PRIVACY_FAQ.map((faq, i) => `
          <div class="faq-item ${this.state.expandedFaq.has(`faq-${i}`) ? 'expanded' : ''}"
            data-expand="faq-${i}" data-expand-type="faq">
            <div class="faq-question" role="button" tabindex="0" aria-expanded="${this.state.expandedFaq.has(`faq-${i}`)}">
              <span>${faq.q}</span>
              <span class="faq-chevron"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></span>
            </div>
            <div class="faq-answer">${faq.a}</div>
          </div>
        `).join('')}
      </div>
    `;
  },

  renderDataUsage() {
    const total = '1.4 GB';
    return `
      ${this.navBar('Data Usage Summary')}
      <div class="screen-content">
        <div style="padding:16px;text-align:center;">
          <div class="text-2xl font-bold">${total}</div>
          <div class="text-sm text-secondary">Total data stored</div>
        </div>

        ${DATA_USAGE_SUMMARY.map(d => `
          <div class="data-usage-item">
            <span class="data-usage-label">${d.label}</span>
            <div class="data-usage-meta">
              <div class="data-usage-size">${d.size}</div>
              <div class="data-usage-count">${d.items.toLocaleString()} items</div>
            </div>
          </div>
        `).join('')}

        <div style="padding:16px;">
          <button class="btn btn--primary btn--full" data-action="open-download">Download My Data</button>
        </div>
      </div>
    `;
  },

  renderPolicyUpdates() {
    return `
      ${this.navBar('Policy Updates')}
      <div class="screen-content">
        ${POLICY_UPDATES.map(pu => `
          <div class="policy-item">
            ${pu.isNew ? '<span class="policy-badge">New</span>' : ''}
            <div class="text-base font-semibold" style="margin-bottom:4px;">${pu.title}</div>
            <div class="text-sm text-secondary" style="margin-bottom:8px;">${pu.date} · Version ${pu.version}</div>
            <p class="text-sm" style="line-height:1.5;color:var(--ig-text-secondary);">${pu.summary}</p>
          </div>
        `).join('')}
      </div>
    `;
  },

  renderErrorSave() {
    return `
      ${this.navBar('Unable to Save')}
      <div class="error-state" style="min-height:60vh;">
        <div class="error-icon">${this.icon('alert')}</div>
        <h2 class="text-lg font-semibold" style="margin-bottom:8px;">Unable to Save Changes</h2>
        <p class="text-base text-secondary" style="line-height:1.5;max-width:280px;margin-bottom:24px;">
          We couldn't save your consent changes. Please check your connection and try again.
        </p>
        <div style="width:100%;padding:0 16px;display:flex;flex-direction:column;gap:8px;">
          <button class="btn btn--primary btn--full" data-action="retry-save">Retry</button>
          <button class="btn btn--ghost btn--full" data-action="go-back">Go Back</button>
        </div>
      </div>
    `;
  },

  renderErrorConflict() {
    return `
      ${this.navBar('Conflict Detected')}
      <div class="error-state" style="min-height:60vh;">
        <div class="error-icon" style="background:rgba(246,184,0,0.15);color:var(--ig-warning);">${this.icon('alert')}</div>
        <h2 class="text-lg font-semibold" style="margin-bottom:8px;">Settings Conflict</h2>
        <p class="text-base text-secondary" style="line-height:1.5;max-width:280px;margin-bottom:8px;">
          Your consent settings were updated on another device. Please review the latest state before saving.
        </p>
        <p class="text-sm text-tertiary" style="margin-bottom:24px;">Last synced: 2 minutes ago</p>
        <div style="width:100%;padding:0 16px;display:flex;flex-direction:column;gap:8px;">
          <button class="btn btn--primary btn--full" data-action="open-consent">Review Latest Settings</button>
          <button class="btn btn--ghost btn--full" data-action="go-back">Dismiss</button>
        </div>
      </div>
    `;
  },

  renderEmptyHistory() {
    return `
      ${this.navBar('Consent History')}
      <div class="empty-state" style="min-height:60vh;">
        <div class="empty-icon">${this.icon('history')}</div>
        <h2 class="empty-title">No History Yet</h2>
        <p class="empty-desc">Your consent changes and policy updates will appear here as you manage your privacy settings.</p>
        <button class="btn btn--primary btn--sm" data-action="open-consent" style="margin-top:16px;">Manage Permissions</button>
      </div>
    `;
  },

  /* ─── HELPERS ─── */

  countActivePermissions() {
    let count = 0;
    this.state.permissions.forEach(c => c.permissions.forEach(p => { if (p.status) count++; }));
    return count;
  },

  countTotalPermissions() {
    let count = 0;
    this.state.permissions.forEach(c => count += c.permissions.length);
    return count;
  },

  countWithdrawnPermissions() {
    let count = 0;
    this.state.permissions.forEach(c => c.permissions.forEach(p => { if (!p.status && !p.required) count++; }));
    return count;
  },

  getScoreExplanation() {
    const score = this.state.privacyScore;
    if (score >= 90) return 'Excellent! Your privacy settings are well-optimized. You\'ve minimized optional data sharing while keeping features you need.';
    if (score >= 75) return 'Good progress. Your privacy settings are mostly aligned with best practices. Review remaining optional permissions to improve further.';
    if (score >= 60) return 'Fair. Consider reviewing your optional permissions to reduce unnecessary data sharing and improve your score.';
    return 'Your privacy settings could use attention. We recommend reviewing all optional permissions in the Clarity Hub.';
  },

  getAppImpact(change) {
    const impacts = {
      ads_personalization: change.newStatus ? 'Ads will be personalized based on your activity' : 'Ads will be less relevant but still shown',
      feed_personalization: change.newStatus ? 'Feed will be ranked by relevance' : 'Feed will show posts chronologically',
      precise_location: change.newStatus ? 'Location features enabled in Stories and posts' : 'Location tagging will be unavailable',
      contact_sync: change.newStatus ? 'Friend suggestions from contacts enabled' : 'Contact-based friend discovery disabled',
      off_platform_activity: change.newStatus ? 'Off-platform activity used for ad targeting' : 'Off-platform activity excluded from ads'
    };
    return impacts[change.permissionId] || (change.newStatus ? 'Feature fully enabled' : 'Feature functionality reduced');
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
