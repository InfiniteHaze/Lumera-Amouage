// Lumera Parfum — Secure Order App Logic (Fixed Amouage Trio Pack)
(function () {
  'use strict';

  let wilayas = [];
  let deliveryType = 'domicile';
  let currentShippingPrice = 0; // Stopdesk is free by default
  const packPrice = 4800;

  // ═══════════════════════════════════════════
  // DOM REFS
  // ═══════════════════════════════════════════
  const orderForm       = document.getElementById('orderForm');
  const customerName    = document.getElementById('customerName');
  const customerPhone   = document.getElementById('customerPhone');
  const wilayaSelect    = document.getElementById('wilayaSelect');
  const baladiaSelect   = document.getElementById('baladiaSelect');
  const customBaladiaGroup = document.getElementById('customBaladiaGroup');
  const customBaladiaInput = document.getElementById('customBaladiaInput');
  const buySection      = document.getElementById('buy'); // The entire order section
  const stickyBuyBar    = document.querySelector('.mn-sticky-buy-bar');

  const perfumeSlot1 = document.getElementById('perfumeSlot1');
  const perfumeSlot2 = document.getElementById('perfumeSlot2');
  const perfumeSlot3 = document.getElementById('perfumeSlot3');

  const deliveryHomeBtn    = document.getElementById('deliveryHomeBtn');
  const deliveryStopdeskBtn = document.getElementById('deliveryStopdeskBtn');
  const homePriceTag       = document.getElementById('homePriceTag');
  const stopdeskPriceTag   = document.getElementById('stopdeskPriceTag');
  const deliveryLabel      = document.getElementById('deliveryLabel');
  const shippingCostSummary = document.getElementById('shippingCostSummary');
  const finalTotalDisplay  = document.getElementById('finalTotalDisplay');
  const submitBtn          = document.getElementById('submitBtn');
  const submitBtnText      = document.getElementById('submitBtnText');
  const submitSpinner      = document.getElementById('submitSpinner');

  const confirmationModal  = document.getElementById('confirmationModal');
  const modalOrderRef      = document.getElementById('modalOrderRef');
  const modalPerfumesList  = document.getElementById('modalPerfumesList');
  const modalFinalPrice    = document.getElementById('modalFinalPrice');
  const whatsappConfirmBtn = document.getElementById('whatsappConfirmBtn');
  const closeModalBtn      = document.getElementById('closeModalBtn');

  // Form load timestamp for bot check
  const formLoadTimestamp = Date.now();
  const formLoadEl = document.getElementById('formLoadTime');
  if (formLoadEl) formLoadEl.value = formLoadTimestamp;

  let lastSubmitTime = 0;
  const SUBMIT_COOLDOWN_MS = 15000;

  // ═══════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════
  async function init() {
    setupListeners();
    setupFaq();
    setupStickyBarObserver();
    await loadWilayas();
    // Set default perfume values (fixed trio)
    if (perfumeSlot1) perfumeSlot1.value = 'Reflection Man (Amouage)';
    if (perfumeSlot2) perfumeSlot2.value = 'Purpose (Amouage)';
    if (perfumeSlot3) perfumeSlot3.value = 'Decision (Amouage)';
    calculateAndUpdateTotals();
  }

  // ═══════════════════════════════════════════
  // DATA LOADING
  // ═══════════════════════════════════════════
  async function loadWilayas() {
    try {
      const res = await fetch('/api/wilayas');
      const data = await res.json();
      if (data.success && Array.isArray(data.wilayas)) {
        wilayas = data.wilayas;
        populateWilayas();
      }
    } catch (e) {
      console.error('[Lumera] Failed to load wilayas:', e.message);
    }
  }

  // ═══════════════════════════════════════════
  // WILAYAS & BALADIAS
  // ═══════════════════════════════════════════
  function populateWilayas() {
    wilayaSelect.innerHTML = '<option value="">اختر الولاية…</option>';
    wilayas.forEach(w => {
      const opt = document.createElement('option');
      opt.value = w.name;
      opt.textContent = w.name;
      wilayaSelect.appendChild(opt);
    });

    // Default Alger
    wilayaSelect.value = '16 - Alger';
    updateBaladias('16 - Alger');
    updateShippingRatesForWilaya('16 - Alger');
  }

  function updateBaladias(wilayaName) {
    baladiaSelect.innerHTML = '<option value="">اختر البلدية…</option>';
    if (!wilayaName) {
      baladiaSelect.disabled = true;
      if (customBaladiaGroup) customBaladiaGroup.style.display = 'none';
      return;
    }

    baladiaSelect.disabled = false;
    const wObj = wilayas.find(w => w.name === wilayaName);
    if (wObj && wObj.communes) {
      wObj.communes.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        baladiaSelect.appendChild(opt);
      });
    }

    const customOpt = document.createElement('option');
    customOpt.value = '__custom__';
    customOpt.textContent = 'بلدية أخرى…';
    baladiaSelect.appendChild(customOpt);

    if (customBaladiaGroup) customBaladiaGroup.style.display = 'none';
  }

  // ═══════════════════════════════════════════
  // SHIPPING RATES
  // ═══════════════════════════════════════════
  async function updateShippingRatesForWilaya(wilayaName) {
    if (!wilayaName) return;
    try {
      const [resHome, resStop] = await Promise.all([
        fetch(`/api/shipping-rate?wilaya=${encodeURIComponent(wilayaName)}&type=domicile`),
        fetch(`/api/shipping-rate?wilaya=${encodeURIComponent(wilayaName)}&type=stopdesk`)
      ]);
      const dataHome = await resHome.json();
      const dataStop = await resStop.json();

      if (dataHome.success && homePriceTag) {
        homePriceTag.innerHTML = `<bdi dir="ltr">${dataHome.rate} دج</bdi>`;
      }
      if (dataStop.success && stopdeskPriceTag) {
        stopdeskPriceTag.innerHTML = `<bdi dir="ltr">${dataStop.rate} دج</bdi>`;
      }

      currentShippingPrice = deliveryType === 'stopdesk' ? dataStop.rate : dataHome.rate;
      calculateAndUpdateTotals();
    } catch (e) {
      console.error('[Lumera] Failed to fetch rates:', e.message);
    }
  }

  function calculateAndUpdateTotals() {
    const finalTotal = packPrice + currentShippingPrice;

    if (shippingCostSummary) {
      shippingCostSummary.innerHTML = `<bdi dir="ltr">${currentShippingPrice} دج</bdi>`;
    }
    if (finalTotalDisplay) {
      finalTotalDisplay.innerHTML = `<bdi dir="ltr">${finalTotal} دج</bdi>`;
    }
    if (submitBtnText) {
      submitBtnText.innerHTML = `اشترِ الآن — <bdi dir="ltr">${finalTotal} دج</bdi>`;
    }
    if (deliveryLabel) {
      deliveryLabel.textContent = deliveryType === 'stopdesk' ? 'استلام من مكتب Yalidine' : 'توصيل للمنزل';
    }
  }

  // ═══════════════════════════════════════════
  // EVENT LISTENERS
  // ═══════════════════════════════════════════
  function setupListeners() {
    if (wilayaSelect) {
      wilayaSelect.addEventListener('change', e => {
        updateBaladias(e.target.value);
        updateShippingRatesForWilaya(e.target.value);
      });
    }

    if (baladiaSelect) {
      baladiaSelect.addEventListener('change', e => {
        if (e.target.value === '__custom__') {
          if (customBaladiaGroup) customBaladiaGroup.style.display = 'block';
          if (customBaladiaInput) customBaladiaInput.focus();
        } else {
          if (customBaladiaGroup) customBaladiaGroup.style.display = 'none';
        }
      });
    }

    if (deliveryHomeBtn) {
      deliveryHomeBtn.addEventListener('click', () => {
        deliveryType = 'domicile';
        deliveryHomeBtn.classList.add('active');
        deliveryStopdeskBtn.classList.remove('active');
        updateShippingRatesForWilaya(wilayaSelect.value);
      });
    }

    if (deliveryStopdeskBtn) {
      deliveryStopdeskBtn.addEventListener('click', () => {
        deliveryType = 'stopdesk';
        deliveryStopdeskBtn.classList.add('active');
        deliveryHomeBtn.classList.remove('active');
        updateShippingRatesForWilaya(wilayaSelect.value);
      });
    }

    if (orderForm) {
      orderForm.addEventListener('submit', handleOrderSubmit);
    }

    if (closeModalBtn) {
      closeModalBtn.addEventListener('click', () => {
        confirmationModal.classList.remove('active');
      });
    }

    if (confirmationModal) {
      confirmationModal.addEventListener('click', e => {
        if (e.target === confirmationModal) confirmationModal.classList.remove('active');
      });
    }
  }

  // ═══════════════════════════════════════════
  // FAQ ACCORDION
  // ═══════════════════════════════════════════
  function setupFaq() {
    const questions = document.querySelectorAll('.faq-question');
    questions.forEach(q => {
      q.addEventListener('click', () => {
        const item = q.closest('.faq-item');
        if (item) {
          document.querySelectorAll('.faq-item.open').forEach(open => {
            if (open !== item) open.classList.remove('open');
          });
          item.classList.toggle('open');
        }
      });
    });
  }

  // ═══════════════════════════════════════════
  // STICKY BUY BAR — Auto-hide when order form is in view
  // ═══════════════════════════════════════════
  function setupStickyBarObserver() {
    if (!buySection || !stickyBuyBar) return;

    // Use IntersectionObserver to detect when the buy section enters/leaves viewport
    // We want to hide the sticky bar when the ORDER FORM (submit button area) is visible
    // The rootMargin creates a trigger zone: hide when top of buy section reaches ~100px from bottom
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          // Buy section is entering the viewport from bottom — hide sticky bar
          stickyBuyBar.classList.add('is-hidden');
        } else {
          // Buy section is leaving the viewport — show sticky bar
          // Check if it's leaving from top (scrolled past) or bottom (scrolled up to it)
          const rect = entry.boundingClientRect;
          const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

          // If the top of buy section is above viewport bottom, user scrolled past it
          // If the bottom of buy section is below viewport top, user scrolled up to it
          // In both cases when not intersecting, we want to show the bar
          stickyBuyBar.classList.remove('is-hidden');
        }
      });
    }, {
      root: null, // viewport
      rootMargin: '0px 0px -100px 0px', // Trigger when buy section is ~100px from bottom of viewport
      threshold: 0
    });

    observer.observe(buySection);
  }

  // ═══════════════════════════════════════════
  // ORDER SUBMISSION
  // ═══════════════════════════════════════════
  async function handleOrderSubmit(e) {
    e.preventDefault();

    const now = Date.now();
    if (now - lastSubmitTime < SUBMIT_COOLDOWN_MS) {
      showAlert('يرجى الانتظار قليلاً قبل إرسال طلب آخر.');
      return;
    }

    // Honeypot check
    const honeypot = document.getElementById('b_field_address');
    if (honeypot && honeypot.value.trim() !== '') {
      console.warn('[Security] Honeypot triggered');
      showFakeSuccess();
      return;
    }

    // Gather Form Data
    const name    = customerName.value.trim();
    const phone   = customerPhone.value.trim();
    const wilaya  = wilayaSelect.value;
    let baladia   = baladiaSelect.value;

    if (baladia === '__custom__') {
      baladia = customBaladiaInput ? customBaladiaInput.value.trim() : '';
    }

    const p1 = perfumeSlot1 ? perfumeSlot1.value : '';
    const p2 = perfumeSlot2 ? perfumeSlot2.value : '';
    const p3 = perfumeSlot3 ? perfumeSlot3.value : '';

    if (!name || name.length < 2) {
      showAlert('يرجى إدخال الاسم الكامل (حرفين على الأقل)');
      customerName.focus();
      return;
    }

    if (!phone || phone.length < 9) {
      showAlert('يرجى إدخال رقم هاتف صحيح (مثال: 0553212633)');
      customerPhone.focus();
      return;
    }

    if (!wilaya) {
      showAlert('يرجى اختيار الولاية');
      wilayaSelect.focus();
      return;
    }

    if (!baladia) {
      showAlert('يرجى اختيار البلدية');
      baladiaSelect.focus();
      return;
    }

    if (!p1 || !p2 || !p3) {
      showAlert('يرجى اختيار العطور الثلاثة للباك');
      return;
    }

    lastSubmitTime = now;
    setLoadingState(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          phone: phone,
          wilaya: wilaya,
          baladia: baladia,
          perfumes: [p1, p2, p3],
          deliveryType: deliveryType,
          b_field_address: honeypot ? honeypot.value : '',
          _loadTime: formLoadTimestamp
        })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل تسجيل الطلب. يرجى المحاولة مرة أخرى.');
      }

      showSuccessModal(data.order);
      orderForm.reset();
      wilayaSelect.value = '16 - Alger';
      updateBaladias('16 - Alger');
      updateShippingRatesForWilaya('16 - Alger');
    } catch (err) {
      showAlert(err.message);
    } finally {
      setLoadingState(false);
    }
  }

  function setLoadingState(loading) {
    if (submitBtn) submitBtn.disabled = loading;
    if (submitSpinner) submitSpinner.style.display = loading ? 'inline-block' : 'none';
    if (submitBtnText) submitBtnText.style.opacity = loading ? '0.5' : '1';
  }

  function showSuccessModal(order) {
    if (!confirmationModal) return;

    if (modalOrderRef) modalOrderRef.textContent = `رقم الطلب : ${order.orderRef}`;
    if (modalPerfumesList) {
      modalPerfumesList.innerHTML = (order.perfumes || [])
        .map(p => `<li>✦ <strong>${escapeHtml(p)}</strong></li>`)
        .join('');
    }
    if (modalFinalPrice) {
      modalFinalPrice.innerHTML = `<bdi dir="ltr">${order.totalPrice || order.packPrice || 4800} دج</bdi>`;
    }

    if (whatsappConfirmBtn) {
      const message = encodeURIComponent(
        `السلام عليكم، قمت بطلب باك 3 عطور أمواج الفاخرة.\n` +
        `رقم الطلب : ${order.orderRef}\n` +
        `الاسم : ${order.customerName}\n` +
        `الولاية : ${order.wilaya}\n` +
        `المبلغ الإجمالي : ${order.totalPrice || 4800} دج\n` +
        `العطور : ${(order.perfumes || []).join(' + ')}\n` +
        `أرغب في تأكيد طلبي وشحنه في أقرب وقت. شكراً!`
      );
      whatsappConfirmBtn.href = `https://wa.me/213553212633?text=${message}`;
    }

    confirmationModal.classList.add('active');
  }

  function showFakeSuccess() {
    showSuccessModal({
      orderRef: 'LUM-' + Math.floor(100000 + Math.random() * 900000),
      customerName: customerName.value || 'Client',
      wilaya: wilayaSelect.value || '16 - Alger',
      perfumes: ['Reflection Man (Amouage)', 'Purpose (Amouage)', 'Decision (Amouage)'],
      totalPrice: 4800
    });
  }

  function showAlert(msg) {
    alert(msg);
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
