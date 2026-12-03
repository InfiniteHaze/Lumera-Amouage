// Lumera Parfum — Admin Dashboard, Multi-Select & Yalidine / Telegram Integration
(function () {
  'use strict';

  let token = localStorage.getItem('lumera_admin_token') || '';
  let orders = [];
  let filter = 'all';
  let search = '';
  const selectedIds = new Set();

  const loginSection = document.getElementById('loginSection');
  const dashboardSection = document.getElementById('dashboardSection');
  const loginForm = document.getElementById('loginForm');
  const adminUser = document.getElementById('adminUser');
  const adminPass = document.getElementById('adminPass');
  const loginErr = document.getElementById('loginErr');
  const logoutBtn = document.getElementById('logoutBtn');

  const statTotal = document.getElementById('statTotal');
  const statPending = document.getElementById('statPending');
  const statConfirmed = document.getElementById('statConfirmed');
  const statYalidine = document.getElementById('statYalidine');
  const statRevenue = document.getElementById('statRevenue');
  const cAll = document.getElementById('cAll');
  const cPending = document.getElementById('cPending');
  const cConfirmed = document.getElementById('cConfirmed');
  const ordersTbody = document.getElementById('ordersTbody');
  const orderSearch = document.getElementById('orderSearch');
  const refreshBtn = document.getElementById('refreshBtn');

  const filterAllBtn = document.getElementById('filterAllBtn');
  const filterPendingBtn = document.getElementById('filterPendingBtn');
  const filterConfirmedBtn = document.getElementById('filterConfirmedBtn');

  // Bulk Multi-Select Bar
  const bulkActionsBar = document.getElementById('bulkActionsBar');
  const selectedCountEl = document.getElementById('selectedCount');
  const selectAllCheckbox = document.getElementById('selectAllCheckbox');
  const bulkConfirmBtn = document.getElementById('bulkConfirmBtn');
  const bulkPendingBtn = document.getElementById('bulkPendingBtn');
  const bulkYalidineBtn = document.getElementById('bulkYalidineBtn');
  const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
  const bulkDeselectBtn = document.getElementById('bulkDeselectBtn');

  // Yalidine Modal
  const openYalidineSettingsBtn = document.getElementById('openYalidineSettingsBtn');
  const yalidineModal = document.getElementById('yalidineModal');
  const closeYalidineModal = document.getElementById('closeYalidineModal');
  const yalidineForm = document.getElementById('yalidineForm');
  const yalidineApiId = document.getElementById('yalidineApiId');
  const yalidineApiToken = document.getElementById('yalidineApiToken');

  // Telegram Modal
  const openTelegramSettingsBtn = document.getElementById('openTelegramSettingsBtn');
  const telegramModal = document.getElementById('telegramModal');
  const closeTelegramModal = document.getElementById('closeTelegramModal');
  const telegramForm = document.getElementById('telegramForm');
  const telegramBotToken = document.getElementById('telegramBotToken');
  const telegramChatId = document.getElementById('telegramChatId');
  const testTelegramBtn = document.getElementById('testTelegramBtn');
  const telegramStatusBadge = document.getElementById('telegramStatusBadge');

  // ═══════════════════════════════════════════════════════════
  // SAFE API CLIENT (Eliminates JSON parse errors on server HTML)
  // ═══════════════════════════════════════════════════════════
  async function fetchJson(url, options = {}) {
    options.headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };

    let res;
    try {
      res = await fetch(url, options);
    } catch (netErr) {
      throw new Error('فشل الاتصال بالخادم. يرجى التأكد من تشغيل الخادم المحلي (localhost).');
    }

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (parseErr) {
      if (!res.ok) {
        throw new Error(`خطأ من الخادم (${res.status}): يرجى إعادة المحاولة.`);
      }
      throw new Error('استجابة غير متوقعة من الخادم.');
    }

    if (!res.ok || (data && data.success === false)) {
      throw new Error((data && data.error) || `خطأ (${res.status})`);
    }

    return data;
  }

  // ═══════════════════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════════════════
  async function init() {
    setupListeners();
    if (token) {
      const ok = await verifyAuth();
      if (ok) {
        showDashboard();
        loadOrders();
      } else {
        showLogin();
      }
    } else {
      showLogin();
    }
  }

  function showLogin() {
    loginSection.style.display = 'flex';
    dashboardSection.style.display = 'none';
  }

  function showDashboard() {
    loginSection.style.display = 'none';
    dashboardSection.style.display = 'block';
  }

  async function verifyAuth() {
    try {
      const data = await fetchJson('/api/admin/me', { method: 'GET' });
      return Boolean(data.success);
    } catch (e) {
      return false;
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    loginErr.style.display = 'none';

    try {
      const data = await fetchJson('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          username: adminUser.value.trim(),
          password: adminPass.value
        })
      });

      token = data.token;
      localStorage.setItem('lumera_admin_token', token);
      showDashboard();
      loadOrders();
    } catch (err) {
      loginErr.textContent = err.message;
      loginErr.style.display = 'block';
    }
  }

  async function loadOrders() {
    try {
      const data = await fetchJson('/api/admin/orders', { method: 'GET' });
      if (data.success && Array.isArray(data.orders)) {
        orders = data.orders;
        renderDashboard();
      }
    } catch (e) {
      console.error(e);
      if (e.message.includes('401')) {
        showLogin();
      }
    }
  }

  // ═══════════════════════════════════════════════════════════
  // RENDER ORDERS
  // ═══════════════════════════════════════════════════════════
  function getFilteredOrders() {
    return orders.filter(o => {
      if (filter !== 'all' && o.status !== filter) return false;
      if (!search.trim()) return true;
      const term = search.toLowerCase();
      return (
        (o.orderRef || '').toLowerCase().includes(term) ||
        (o.customerName || '').toLowerCase().includes(term) ||
        (o.phone || '').includes(term) ||
        (o.wilaya || '').toLowerCase().includes(term) ||
        (o.baladia || '').toLowerCase().includes(term) ||
        (o.yalidineTracking || '').toLowerCase().includes(term)
      );
    });
  }

  function renderDashboard() {
    const total = orders.length;
    const pending = orders.filter(o => o.status === 'Pending').length;
    const confirmed = orders.filter(o => o.status === 'Confirmed').length;
    const yalidineCount = orders.filter(o => o.yalidineTracking).length;
    const totalRev = orders.filter(o => o.status === 'Confirmed').reduce((sum, o) => sum + (o.totalPrice || 2800), 0);

    if (statTotal) statTotal.textContent = total;
    if (statPending) statPending.textContent = pending;
    if (statConfirmed) statConfirmed.textContent = confirmed;
    if (statYalidine) statYalidine.textContent = yalidineCount;
    if (statRevenue) statRevenue.textContent = `${totalRev.toLocaleString('fr-FR')} دج`;

    if (cAll) cAll.textContent = total;
    if (cPending) cPending.textContent = pending;
    if (cConfirmed) cConfirmed.textContent = confirmed;

    [filterAllBtn, filterPendingBtn, filterConfirmedBtn].forEach(b => b && b.classList.remove('active'));
    if (filter === 'all' && filterAllBtn) filterAllBtn.classList.add('active');
    if (filter === 'Pending' && filterPendingBtn) filterPendingBtn.classList.add('active');
    if (filter === 'Confirmed' && filterConfirmedBtn) filterConfirmedBtn.classList.add('active');

    const filtered = getFilteredOrders();
    updateBulkBar(filtered);

    if (filtered.length === 0) {
      ordersTbody.innerHTML = `
        <tr>
          <td colspan="10" style="text-align:center; padding:40px; color:var(--mist);">
            لا توجد طلبات تطابق هذا التصنيف أو البحث.
          </td>
        </tr>
      `;
      return;
    }

    ordersTbody.innerHTML = filtered.map(o => {
      const isConfirmed = o.status === 'Confirmed';
      const isStopdesk = o.deliveryType === 'stopdesk';
      const isSelected = selectedIds.has(o.id);
      const createdDate = o.createdAt ? new Date(o.createdAt).toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
      }) : '—';

      return `
        <tr class="${isSelected ? 'selected' : ''}">
          <td style="text-align:center;">
            <input type="checkbox" class="order-select-cb" data-id="${o.id}" ${isSelected ? 'checked' : ''}>
          </td>
          <td>
            <strong style="color:var(--gold-light); font-size:14px;">#${escapeHtml(o.orderRef || 'LUM-000')}</strong>
            <div style="font-size:11px; color:var(--mist); margin-top:2px;">${createdDate}</div>
          </td>
          <td>
            <div style="font-weight:700; color:#fff;">${escapeHtml(o.customerName)}</div>
            <div style="font-size:12px; font-family:monospace; color:var(--gold-light); direction:ltr; text-align:right;">
              <a href="tel:${escapeHtml(o.phone)}" style="color:inherit; text-decoration:none;">${escapeHtml(o.phone)}</a>
            </div>
            ${o.notes ? `<div style="font-size:11px; color:var(--warning); margin-top:4px;">📝 ${escapeHtml(o.notes)}</div>` : ''}
          </td>
          <td>
            <div style="font-weight:700; color:#fff;">${escapeHtml(o.wilaya)}</div>
            <div style="font-size:12px; color:var(--silver);">${escapeHtml(o.baladia || '')}</div>
            ${o.address ? `<div style="font-size:11px; color:var(--mist);">${escapeHtml(o.address)}</div>` : ''}
          </td>
          <td>
            <span style="font-size:12px; font-weight:700; color:${isStopdesk ? '#fb7185' : 'var(--gold-light)'};">
              ${isStopdesk ? '🏢 مكتب Yalidine' : '🏠 للمنزل'}
            </span>
            <div style="font-size:11px; color:var(--mist);"><bdi dir="ltr">${o.shippingPrice || 0}</bdi> دج</div>
          </td>
          <td>
            <ul style="list-style:none; font-size:12px; color:var(--silver);">
              ${(o.perfumes || []).map(p => `<li>✦ <strong>${escapeHtml(p)}</strong></li>`).join('')}
            </ul>
          </td>
          <td>
            <strong style="color:var(--gold-light); font-size:15px;"><bdi dir="ltr">${o.totalPrice || 2800}</bdi> دج</strong>
          </td>
          <td>
            <span class="badge ${isConfirmed ? 'badge-confirmed' : 'badge-pending'}">
              ${isConfirmed ? '✓ مؤكد' : '⏳ انتظار'}
            </span>
          </td>
          <td>
            ${o.yalidineTracking ? `
              <span class="badge badge-yalidine">
                📦 ${escapeHtml(o.yalidineTracking)}
              </span>
              <div style="font-size:10px; color:var(--mist); margin-top:2px;">جاهز للتوصيل</div>
            ` : `
              <span style="font-size:12px; color:var(--mist);">لم يتم الإرسال</span>
            `}
          </td>
          <td style="text-align:left;">
            <div style="display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
              <button class="btn-admin ${isConfirmed ? '' : 'btn-gold'}" style="font-size:12px; padding:5px 10px;"
                onclick="window.LumeraAdmin.toggleStatus(${o.id}, '${isConfirmed ? 'Pending' : 'Confirmed'}')">
                ${isConfirmed ? 'إلغاء التأكيد' : '✓ تأكيد'}
              </button>

              <button class="btn-admin btn-yalidine" style="font-size:12px; padding:5px 10px;"
                onclick="window.LumeraAdmin.dispatchYalidine(${o.id})" title="إرسال الطرد إلى Yalidine">
                🚚 Yalidine
              </button>

              <button class="btn-admin" style="font-size:12px; padding:5px 8px; color:var(--danger);"
                onclick="window.LumeraAdmin.deleteOrder(${o.id})" title="حذف الطلب">
                ✕
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    // Attach row checkbox event listeners
    const checkboxes = ordersTbody.querySelectorAll('.order-select-cb');
    checkboxes.forEach(cb => {
      cb.addEventListener('change', e => {
        const id = Number(e.target.dataset.id);
        if (e.target.checked) {
          selectedIds.add(id);
        } else {
          selectedIds.delete(id);
        }
        renderDashboard();
      });
    });
  }

  function updateBulkBar(filteredList) {
    if (!bulkActionsBar || !selectedCountEl) return;
    const count = selectedIds.size;
    selectedCountEl.textContent = count;

    if (count > 0) {
      bulkActionsBar.classList.add('active');
    } else {
      bulkActionsBar.classList.remove('active');
    }

    if (selectAllCheckbox) {
      const allSelected = filteredList.length > 0 && filteredList.every(o => selectedIds.has(o.id));
      selectAllCheckbox.checked = allSelected;
      selectAllCheckbox.indeterminate = count > 0 && !allSelected;
    }
  }

  // ═══════════════════════════════════════════════════════════
  // SINGLE ORDER ACTIONS
  // ═══════════════════════════════════════════════════════════
  async function toggleStatus(id, newStatus) {
    try {
      const data = await fetchJson(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus })
      });
      if (data.success && data.order) {
        const idx = orders.findIndex(o => o.id === id);
        if (idx !== -1) orders[idx] = data.order;
        renderDashboard();
      }
    } catch (e) {
      alert('خطأ في تعديل الحالة: ' + e.message);
    }
  }

  async function dispatchYalidine(id) {
    if (!confirm('هل تريد إرسال هذا الطلب إلى منصة Yalidine وتوليد رقم التتبع ؟')) return;

    try {
      const data = await fetchJson(`/api/admin/orders/${id}/yalidine`, {
        method: 'POST'
      });

      alert(`✅ تم إرسال الطرد بنجاح إلى Yalidine !\nرقم التتبع : ${data.tracking}`);
      const idx = orders.findIndex(o => o.id === id);
      if (idx !== -1 && data.order) orders[idx] = data.order;
      renderDashboard();
    } catch (e) {
      alert('خطأ Yalidine: ' + e.message);
    }
  }

  async function deleteOrder(id) {
    if (!confirm('هل أنت متأكد من حذف هذا الطلب نهائياً ؟')) return;
    try {
      await fetchJson(`/api/admin/orders/${id}`, {
        method: 'DELETE'
      });
      orders = orders.filter(o => o.id !== id);
      selectedIds.delete(id);
      renderDashboard();
    } catch (e) {
      alert('خطأ حذف: ' + e.message);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // BATCH MULTI-SELECT ACTIONS
  // ═══════════════════════════════════════════════════════════
  async function handleBulkStatus(newStatus) {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;

    const actionText = newStatus === 'Confirmed' ? 'تأكيد' : 'إعادة للانتظار';
    if (!confirm(`هل تريد ${actionText} ${ids.length} طلبية دفعة واحدة؟`)) return;

    try {
      const data = await fetchJson('/api/admin/orders/batch-status', {
        method: 'POST',
        body: JSON.stringify({ ids, status: newStatus })
      });

      if (data.success && Array.isArray(data.orders)) {
        data.orders.forEach(up => {
          const idx = orders.findIndex(o => o.id === up.id);
          if (idx !== -1) orders[idx] = up;
        });
        selectedIds.clear();
        renderDashboard();
        alert(`✅ تم ${actionText} ${data.count} طلبية بنجاح!`);
      }
    } catch (e) {
      alert('خطأ في العملية الجماعية: ' + e.message);
    }
  }

  async function handleBulkYalidine() {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;

    if (!confirm(`هل تريد إرسال ${ids.length} طلبية إلى Yalidine وتوليد التتبع لكل منها دفعة واحدة؟`)) return;

    try {
      const data = await fetchJson('/api/admin/orders/batch-yalidine', {
        method: 'POST',
        body: JSON.stringify({ ids })
      });

      if (data.success && Array.isArray(data.orders)) {
        data.orders.forEach(up => {
          const idx = orders.findIndex(o => o.id === up.id);
          if (idx !== -1) orders[idx] = up;
        });
        selectedIds.clear();
        renderDashboard();
        alert(`✅ تم إرسال ${data.count} طلبية إلى Yalidine بنجاح!`);
      }
    } catch (e) {
      alert('خطأ في إرسال الشحنات الجماعية: ' + e.message);
    }
  }

  async function handleBulkDelete() {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;

    if (!confirm(`⚠️ هل أنت متأكد من حذف ${ids.length} طلبية نهائياً؟ لا يمكن التراجع!`)) return;

    try {
      const data = await fetchJson('/api/admin/orders/batch-delete', {
        method: 'POST',
        body: JSON.stringify({ ids })
      });

      if (data.success) {
        orders = orders.filter(o => !ids.includes(o.id));
        selectedIds.clear();
        renderDashboard();
        alert(`✅ تم حذف ${data.count} طلبية بنجاح!`);
      }
    } catch (e) {
      alert('خطأ في الحذف الجماعي: ' + e.message);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // EVENT LISTENERS
  // ═══════════════════════════════════════════════════════════
  function setupListeners() {
    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        token = '';
        localStorage.removeItem('lumera_admin_token');
        showLogin();
      });
    }

    if (orderSearch) {
      orderSearch.addEventListener('input', e => {
        search = e.target.value;
        renderDashboard();
      });
    }

    if (refreshBtn) refreshBtn.addEventListener('click', loadOrders);

    if (filterAllBtn) {
      filterAllBtn.addEventListener('click', () => {
        filter = 'all';
        renderDashboard();
      });
    }
    if (filterPendingBtn) {
      filterPendingBtn.addEventListener('click', () => {
        filter = 'Pending';
        renderDashboard();
      });
    }
    if (filterConfirmedBtn) {
      filterConfirmedBtn.addEventListener('click', () => {
        filter = 'Confirmed';
        renderDashboard();
      });
    }

    // Select All Checkbox
    if (selectAllCheckbox) {
      selectAllCheckbox.addEventListener('change', e => {
        const filtered = getFilteredOrders();
        if (e.target.checked) {
          filtered.forEach(o => selectedIds.add(o.id));
        } else {
          filtered.forEach(o => selectedIds.delete(o.id));
        }
        renderDashboard();
      });
    }

    // Bulk buttons
    if (bulkConfirmBtn) bulkConfirmBtn.addEventListener('click', () => handleBulkStatus('Confirmed'));
    if (bulkPendingBtn) bulkPendingBtn.addEventListener('click', () => handleBulkStatus('Pending'));
    if (bulkYalidineBtn) bulkYalidineBtn.addEventListener('click', handleBulkYalidine);
    if (bulkDeleteBtn) bulkDeleteBtn.addEventListener('click', handleBulkDelete);
    if (bulkDeselectBtn) {
      bulkDeselectBtn.addEventListener('click', () => {
        selectedIds.clear();
        renderDashboard();
      });
    }

    // Yalidine Modal
    if (openYalidineSettingsBtn) {
      openYalidineSettingsBtn.addEventListener('click', async () => {
        try {
          const d = await fetchJson('/api/admin/yalidine/settings', { method: 'GET' });
          if (d.success && d.settings) {
            yalidineApiId.value = d.settings.apiId || '';
          }
        } catch (e) {}
        yalidineModal.classList.add('open');
      });
    }

    if (closeYalidineModal) {
      closeYalidineModal.addEventListener('click', () => {
        yalidineModal.classList.remove('open');
      });
    }

    if (yalidineForm) {
      yalidineForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const d = await fetchJson('/api/admin/yalidine/settings', {
            method: 'POST',
            body: JSON.stringify({
              apiId: yalidineApiId.value.trim(),
              apiToken: yalidineApiToken.value.trim()
            })
          });
          if (d.success) {
            alert('تم حفظ إعدادات Yalidine API بنجاح !');
            yalidineModal.classList.remove('open');
          }
        } catch (err) {
          alert('خطأ في حفظ الإعدادات: ' + err.message);
        }
      });
    }

    // Telegram Modal
    if (openTelegramSettingsBtn) {
      openTelegramSettingsBtn.addEventListener('click', async () => {
        try {
          const d = await fetchJson('/api/admin/telegram/settings', { method: 'GET' });
          if (d.success && d.settings) {
            telegramBotToken.value = d.settings.botToken || '';
            telegramChatId.value = d.settings.chatId || '';
            if (telegramStatusBadge) {
              if (d.settings.isConfigured) {
                telegramStatusBadge.className = 'badge badge-confirmed';
                telegramStatusBadge.textContent = '✓ مفعل ويعمل';
              } else {
                telegramStatusBadge.className = 'badge badge-pending';
                telegramStatusBadge.textContent = 'غير مهيأ';
              }
            }
          }
        } catch (e) {}
        telegramModal.classList.add('open');
      });
    }

    if (closeTelegramModal) {
      closeTelegramModal.addEventListener('click', () => {
        telegramModal.classList.remove('open');
      });
    }

    if (telegramForm) {
      telegramForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const d = await fetchJson('/api/admin/telegram/settings', {
            method: 'POST',
            body: JSON.stringify({
              botToken: telegramBotToken.value.trim(),
              chatId: telegramChatId.value.trim()
            })
          });
          if (d.success) {
            alert('تم حفظ إعدادات Telegram بنجاح!');
            if (telegramStatusBadge) {
              telegramStatusBadge.className = 'badge badge-confirmed';
              telegramStatusBadge.textContent = '✓ مفعل ويعمل';
            }
            telegramModal.classList.remove('open');
          }
        } catch (err) {
          alert('خطأ في حفظ إعدادات Telegram: ' + err.message);
        }
      });
    }

    if (testTelegramBtn) {
      testTelegramBtn.addEventListener('click', async () => {
        testTelegramBtn.disabled = true;
        testTelegramBtn.textContent = '⏳ جاري الإرسال...';
        try {
          const d = await fetchJson('/api/admin/telegram/test', { method: 'POST' });
          alert(d.message || '✅ تم إرسال رسالة الاختبار بنجاح!');
        } catch (err) {
          alert('❌ ' + err.message);
        } finally {
          testTelegramBtn.disabled = false;
          testTelegramBtn.textContent = '🔔 إرسال تجربة';
        }
      });
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Expose global methods for inline button onclicks
  window.LumeraAdmin = {
    toggleStatus,
    dispatchYalidine,
    deleteOrder
  };

  // Launch on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
