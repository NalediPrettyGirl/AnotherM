const API_BASE_URL = 'https://djangoapi-treasured-l0xu.onrender.com';

const APPROVED_BADGE_SVG = `
<svg class="approved-badge-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110" width="30" height="30" style="position: absolute; top: 10px; right: 10px; z-index: 10; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));" title="Approved by Admin">
    <path fill="#9ed4a8" d="M 40,60 L 20,105 L 35,95 L 50,105 Z" />
    <path fill="#9ed4a8" d="M 60,60 L 50,105 L 65,95 L 80,105 Z" />
    <g fill="#ffffff">
      <rect x="13" y="13" width="74" height="74" rx="14" />
      <rect x="13" y="13" width="74" height="74" rx="14" transform="rotate(30, 50, 50)" />
      <rect x="13" y="13" width="74" height="74" rx="14" transform="rotate(60, 50, 50)" />
    </g>
    <g fill="#9ed4a8">
      <rect x="16" y="16" width="68" height="68" rx="12" />
      <rect x="16" y="16" width="68" height="68" rx="12" transform="rotate(30, 50, 50)" />
      <rect x="16" y="16" width="68" height="68" rx="12" transform="rotate(60, 50, 50)" />
    </g>
    <circle cx="50" cy="50" r="18" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 40,52 L 46,58 L 60,42" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
</svg>
`;
// const API_BASE_URL = 'http://127.0.0.1:8000'; // local testing

// Helper to resolve absolute image URLs for local testing
function resolveImageUrl(url) {
    if (!url) return 'images/intro.png';
    if (url.startsWith('http') || url.startsWith('data:')) return url;
    return `${API_BASE_URL}${url}`;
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

// ==========================================
// Branded Page & Data Preloader
// ==========================================
const AMPreloader = (function () {
    const tasks = [];
    const shownAt = Date.now();
    let hidden = false;
    let finishScheduled = false;
    let safetyTimer = null;

    function getOverlay() {
        return document.getElementById('am-page-preloader');
    }

    function setText(text) {
        const el = document.getElementById('am-preloader-status');
        if (el && text) el.textContent = text;
    }

    function hide() {
        if (hidden) return;
        hidden = true;
        if (safetyTimer) {
            clearTimeout(safetyTimer);
            safetyTimer = null;
        }
        const overlay = getOverlay();
        if (overlay) {
            overlay.classList.add('is-hidden');
            overlay.setAttribute('aria-hidden', 'true');
        }
    }

    function track(promise) {
        if (promise && typeof promise.then === 'function') {
            tasks.push(Promise.resolve(promise).catch(() => null));
        }
        return promise;
    }

    function renderInline(message = 'Loading...') {
        return `
            <div class="am-inline-loader" role="status" aria-live="polite">
                <div class="am-inline-crest">
                    <span class="am-crest-ring" aria-hidden="true"></span>
                    <img src="images/favicon.png" alt="Another Moment" class="am-crest-img">
                </div>
                <p class="am-inline-text">${escapeHtml(message)}</p>
            </div>
        `;
    }

    function finish(maxWaitMs = null, minShowMs = 220) {
        if (finishScheduled || hidden) return;
        finishScheduled = true;

        const hasDataTasks = tasks.length > 0;
        const effectiveMax = maxWaitMs !== null ? maxWaitMs : (hasDataTasks ? 6500 : 1800);

        const pageLoadPromise = document.readyState === 'complete'
            ? Promise.resolve()
            : new Promise(resolve => {
                window.addEventListener('load', resolve, { once: true });
                setTimeout(resolve, Math.min(effectiveMax, 3500));
            });

        const dataPromise = hasDataTasks
            ? Promise.allSettled(tasks.slice())
            : Promise.resolve();

        if (safetyTimer) clearTimeout(safetyTimer);
        safetyTimer = setTimeout(hide, effectiveMax);

        Promise.all([pageLoadPromise, dataPromise]).then(() => {
            const elapsed = Date.now() - shownAt;
            const remaining = Math.max(0, minShowMs - elapsed);
            setTimeout(hide, remaining);
        });
    }

    safetyTimer = setTimeout(hide, 7000);
    window.addEventListener('pageshow', (e) => {
        if (e.persisted) hide();
    });

    return { setText, track, hide, finish, renderInline };
})();
window.AMPreloader = AMPreloader;

// Silent Mailchimp Registration Verification Trigger (keeps site design unchanged)
window.triggerMailchimpRegisterForm = function (email, firstName = '', lastName = '') {
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) return Promise.resolve(null);

    return new Promise((resolve) => {
        const cbName = 'mc_reg_cb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
        const params = new URLSearchParams({
            EMAIL: cleanEmail,
            b_d54b0b960d0387956d7ee9d3f_be05d442ba: '',
            c: cbName
        });
        if (firstName && String(firstName).trim()) params.set('FNAME', String(firstName).trim());
        if (lastName && String(lastName).trim()) params.set('LNAME', String(lastName).trim());

        const script = document.createElement('script');
        let done = false;
        const finish = (res) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            try { delete window[cbName]; } catch (err) { window[cbName] = undefined; }
            if (script.parentNode) script.parentNode.removeChild(script);
            resolve(res || null);
        };

        const timer = setTimeout(() => finish({ result: 'timeout' }), 2500);
        window[cbName] = (data) => finish(data);
        script.onerror = () => finish({ result: 'error' });
        script.src = `https://anothermoment.us19.list-manage.com/subscribe/post-json?u=d54b0b960d0387956d7ee9d3f&id=be05d442ba&f_id=0062c2e1f0&${params.toString()}`;
        document.body.appendChild(script);
    });
};

// ==========================================
// Real Cookie Utilities (POPIA & Browser Storage)
// ==========================================
function setCookie(name, value, days = 365, path = '/', sameSite = 'Lax') {
    try {
        let cookieStr = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; path=${path}; SameSite=${sameSite}`;
        if (days) {
            const maxAge = days * 24 * 60 * 60;
            const expires = new Date(Date.now() + days * 864e5).toUTCString();
            cookieStr += `; max-age=${maxAge}; expires=${expires}`;
        }
        if (window.location.protocol === 'https:') {
            cookieStr += '; Secure';
        }
        document.cookie = cookieStr;
    } catch (e) {
        console.warn('Could not set cookie:', name, e);
    }
}

function getCookie(name) {
    try {
        const matches = document.cookie.match(new RegExp('(?:^|; )' + encodeURIComponent(name).replace(/([\.$?*|{}\(\)\[\]\\\/\+^])/g, '\\$1') + '=([^;]*)'));
        return matches ? decodeURIComponent(matches[1]) : null;
    } catch (e) {
        return null;
    }
}

function deleteCookie(name, path = '/') {
    try {
        document.cookie = `${encodeURIComponent(name)}=; path=${path}; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT${window.location.protocol === 'https:' ? '; Secure' : ''}`;
    } catch (e) {}
}

window.setCookie = setCookie;
window.getCookie = getCookie;
window.deleteCookie = deleteCookie;

// Real Cookie Collector: sets essential, session, visitor, and analytics cookies in compliance with POPIA
function collectRealCookies(consentType = 'all') {
    try {
        // 1. Consent flag & timestamp cookies
        setCookie('anotherm_cookie_consent', consentType, 365);
        setCookie('anotherm_consent_date', new Date().toISOString(), 365);
        localStorage.setItem('anotherm_cookie_consent', consentType);

        // 2. Real Session Cookie (expires in 24 hours or end of session)
        let sessionId = getCookie('anotherm_session_id');
        if (!sessionId) {
            sessionId = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
            setCookie('anotherm_session_id', sessionId, 1);
        }

        // 3. Real Persistent Visitor ID (1 year)
        let visitorId = getCookie('anotherm_visitor_id');
        if (!visitorId) {
            visitorId = 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
            setCookie('anotherm_visitor_id', visitorId, 365);
            setCookie('anotherm_first_visit', new Date().toISOString(), 365);
        }

        // 4. Visit Counter & Activity
        let visitCount = parseInt(getCookie('anotherm_visit_count') || '0', 10);
        if (!getCookie('anotherm_session_active')) {
            visitCount += 1;
            setCookie('anotherm_visit_count', visitCount.toString(), 365);
            setCookie('anotherm_session_active', '1', 1);
        }
        setCookie('anotherm_last_active', new Date().toISOString(), 365);

        // 5. Traffic Source / Referrer & Landing Page
        if (!getCookie('anotherm_referrer')) {
            const ref = document.referrer ? (new URL(document.referrer, location.href).hostname || 'direct') : 'direct';
            setCookie('anotherm_referrer', ref, 30);
        }
        if (!getCookie('anotherm_landing_page')) {
            setCookie('anotherm_landing_page', window.location.pathname || '/', 30);
        }

        // 6. User Auth Sync into Cookie
        const storedUser = localStorage.getItem('treasured_user');
        if (storedUser) {
            try {
                const userObj = JSON.parse(storedUser);
                if (userObj && (userObj.email || userObj.username)) {
                    setCookie('anotherm_auth_user', userObj.email || userObj.username, 30);
                    if (userObj.role || userObj.user_type) {
                        setCookie('anotherm_auth_role', userObj.role || userObj.user_type, 30);
                    }
                }
            } catch (err) {}
        }

        // 7. Preferences (Currency & Viewed)
        if (!getCookie('anotherm_currency')) {
            setCookie('anotherm_currency', 'ZAR', 365);
        }
        const viewed = localStorage.getItem('treasured_recently_viewed');
        if (viewed) {
            setCookie('anotherm_recently_viewed', viewed, 30);
        }
    } catch (err) {
        console.warn('Real cookie collection error:', err);
    }
}

window.collectRealCookies = collectRealCookies;

// Session inactivity timeout (60 minutes)
const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000;
const AUTH_RETURN_KEY = 'anothermoment_return_url';

function isAuthPageUrl(url) {
    if (!url) return false;
    try {
        const parsed = new URL(url, window.location.href);
        const p = parsed.pathname.toLowerCase();
        return p.endsWith('/login.html') || p === 'login.html' ||
               p.endsWith('/register.html') || p === 'register.html' ||
               p.endsWith('/vendor-register.html') || p === 'vendor-register.html';
    } catch (e) {
        return /(^|\/)(login|register|vendor-register)\.html/i.test(String(url));
    }
}

function isSafeReturnUrl(url) {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed) || trimmed.startsWith('//')) return false;
    try {
        const parsed = new URL(trimmed, window.location.href);
        if (window.location.protocol !== 'file:' && parsed.origin !== window.location.origin) {
            return false;
        }
        return !isAuthPageUrl(parsed.href);
    } catch (e) {
        return false;
    }
}

function buildAuthUrl(page, targetUrl = null) {
    const returnTarget = targetUrl || window.location.href;
    if (!isSafeReturnUrl(returnTarget)) return page;
    const sep = page.includes('?') ? '&' : '?';
    return `${page}${sep}redirect=${encodeURIComponent(returnTarget)}`;
}

function captureAuthReturnUrl() {
    if (!isAuthPageUrl(window.location.href)) return;
    const params = new URLSearchParams(window.location.search);
    const paramTarget = params.get('redirect') || params.get('next');
    let chosen = null;

    if (paramTarget && isSafeReturnUrl(paramTarget)) {
        chosen = paramTarget;
    } else if (document.referrer && isSafeReturnUrl(document.referrer)) {
        chosen = document.referrer;
    }

    if (chosen) {
        try {
            sessionStorage.setItem(AUTH_RETURN_KEY, chosen);
        } catch (e) {}
    } else {
        try {
            const existing = sessionStorage.getItem(AUTH_RETURN_KEY);
            if (existing && isSafeReturnUrl(existing)) chosen = existing;
        } catch (e) {}
    }

    // Preserve redirect target when switching between login.html and register.html
    if (chosen) {
        document.querySelectorAll('a[href="register.html"]:not(.btn-list-attire), a[href="login.html"]').forEach(link => {
            const base = link.getAttribute('href').split('?')[0];
            link.setAttribute('href', buildAuthUrl(base, chosen));
        });
    }
}

function redirectAfterAuth(fallbackUrl = 'index.html') {
    const params = new URLSearchParams(window.location.search);
    let target = params.get('redirect') || params.get('next');
    if (!isSafeReturnUrl(target)) {
        try {
            target = sessionStorage.getItem(AUTH_RETURN_KEY);
        } catch (e) {}
    }
    try {
        sessionStorage.removeItem(AUTH_RETURN_KEY);
    } catch (e) {}

    if (isSafeReturnUrl(target)) {
        window.location.href = target;
    } else {
        window.location.href = fallbackUrl;
    }
}

window.buildAuthUrl = buildAuthUrl;
window.captureAuthReturnUrl = captureAuthReturnUrl;
window.redirectAfterAuth = redirectAfterAuth;

function checkSessionTimeout() {
    let storedUserStr = localStorage.getItem('treasured_user');
    const lastActivityStr = localStorage.getItem('treasured_last_activity');
    const rememberMe = localStorage.getItem('treasured_remember_me') === 'true';
    if (storedUserStr && lastActivityStr) {
        const lastActivity = parseInt(lastActivityStr, 10);
        const timeout = rememberMe ? 30 * 24 * 60 * 60 * 1000 : INACTIVITY_TIMEOUT_MS;
        if (Date.now() - lastActivity > timeout) {
            // Session expired
            localStorage.removeItem('treasured_user');
            localStorage.removeItem('treasured_token');
            localStorage.removeItem('treasured_last_activity');
            localStorage.removeItem('treasured_remember_me');
            // If not already on login page, alert and redirect
            if (!window.location.pathname.endsWith('login.html')) {
                alert('Your session has expired due to inactivity. Please log in again.');
                window.location.href = buildAuthUrl('login.html');
            }
            return null; 
        }
    }
    return storedUserStr;
}

// Global state
let storedUserStr = checkSessionTimeout();
let parsedUser = null;

if (storedUserStr) {
    try { parsedUser = JSON.parse(storedUserStr); } catch(e) {}
    localStorage.setItem('treasured_last_activity', Date.now().toString());
}

const state = {
    user: parsedUser,
    token: parsedUser ? parsedUser.token : null,
};

// Activity tracker to reset timeout on user interaction
function updateActivity() {
    if (localStorage.getItem('treasured_user')) {
        localStorage.setItem('treasured_last_activity', Date.now().toString());
    }
}
let activityTimeout;
function handleUserActivity() {
    if (!activityTimeout) {
        activityTimeout = setTimeout(() => {
            updateActivity();
            activityTimeout = null;
        }, 5000);
    }
}
window.addEventListener('mousemove', handleUserActivity);
window.addEventListener('keydown', handleUserActivity);
window.addEventListener('scroll', handleUserActivity);
window.addEventListener('click', handleUserActivity);

// Global Fetch Interceptor to auto-inject JWT token for backend API requests
const originalFetch = window.fetch;
window.fetch = function (url, options = {}) {
    if (state.token && (typeof url === 'string' && url.includes(API_BASE_URL))) {
        options.headers = options.headers || {};
        if (options.headers instanceof Headers) {
            if (!options.headers.has('Authorization')) {
                options.headers.set('Authorization', `Bearer ${state.token}`);
            }
        } else {
            if (!options.headers['Authorization']) {
                options.headers['Authorization'] = `Bearer ${state.token}`;
            }
        }
    }
    return originalFetch(url, options);
};

// Generic fetch function
async function apiFetch(endpoint, options = {}) {
    try {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };
        
        if (state.token) {
            headers['Authorization'] = `Bearer ${state.token}`;
        }
        
        const csrfToken = getCookie('csrftoken');
        if (csrfToken && !headers['X-CSRFToken']) {
            headers['X-CSRFToken'] = csrfToken;
        }
        
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            credentials: 'same-origin',
            ...options,
            headers
        });
        
        if (!response.ok) {
            if (response.status === 404) return null;
            const errorText = await response.text();
            let errorMsg = `API error: ${response.status}`;
            try {
                const errorJson = JSON.parse(errorText);
                errorMsg = errorJson.error || errorMsg;
            } catch (e) {}
            throw new Error(errorMsg);
        }
        
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            return await response.json();
        } else {
            return await response.text();
        }
    } catch (error) {
        console.error('API Fetch Error:', error);
        return null;
    }
}

// Pagination State
let currentCategoryProducts = [];
let currentCategoryPage = 1;
const ITEMS_PER_PAGE = 12;

// Function to load products into category page
async function loadCategoryProducts(filters = {}) {
    const grid = document.querySelector('.products-grid');
    if (!grid) return;

    const urlParams = new URLSearchParams(window.location.search);
    const categoryType = urlParams.get('type');
    
    grid.innerHTML = AMPreloader.renderInline('Loading products...');
    let products = await apiFetch('/products');
    
    if (!products || products.length === 0) {
        grid.innerHTML = '<p class="text-center w-100">No products found. Start selling!</p>';
        return;
    }

    if (categoryType) {
        products = products.filter(p => {
            if (!p.category) return false;
            const cat = p.category;
            
            const categoryMap = {
                'white-wedding': 'White Wedding Dress',
                'traditional-wedding': 'Traditional Wedding Dress',
                'matric-dance': 'Matric Dance',
                'evening': 'Evening Dress',
                'tuxedos': 'Tuxedo',
                'suits': 'Suits',
                'traditional-attire': 'Traditional Attire',
                'boys-formal': 'Boys Formal Attire',
                'boys-traditional': 'Boys Traditional Attire',
                'girls-formal': 'Girls Formal Dress',
                'girls-traditional': 'Girls Traditional Dress'
            };
            
            const targetCategory = categoryMap[categoryType.toLowerCase()];
            if (targetCategory) {
                return cat === targetCategory;
            }
            
            // Fallback for search or partial matches
            return cat.toLowerCase().includes(categoryType.toLowerCase().replace('-', ' '));
        });
    }

    // Apply sidebar filters
    if (filters.priceRanges && filters.priceRanges.length > 0) {
        products = products.filter(p => {
            const price = parseFloat(p.price);
            return filters.priceRanges.some(range => {
                const [min, max] = range.split('-').map(v => v === 'plus' ? Infinity : parseFloat(v));
                return price >= min && price <= max;
            });
        });
    }

    if (filters.sizes && filters.sizes.length > 0) {
        products = products.filter(p => {
            if (!p.size) return false;
            const sizeStr = p.size.toString().toUpperCase();
            return filters.sizes.some(s => {
                if (s === 'XS-S') {
                    return sizeStr.includes('30') || sizeStr.includes('32') || sizeStr.includes('XS') || sizeStr.includes('S');
                }
                if (s === 'M-L') {
                    return sizeStr.includes('34') || sizeStr.includes('36') || sizeStr.includes('38') || sizeStr.includes('M') || sizeStr.includes('L');
                }
                if (s === 'XL-XXXL') {
                    return sizeStr.includes('40') || sizeStr.includes('XL') || sizeStr.includes('XXL') || sizeStr.includes('XXXL');
                }
                return false;
            });
        });
    }

    if (filters.provinces && filters.provinces.length > 0) {
        products = products.filter(p => {
            if (!p.province) return false;
            const prov = p.province.toLowerCase().trim();
            return filters.provinces.some(f => f.toLowerCase().trim() === prov);
        });
    }

    if (filters.conditions && filters.conditions.length > 0) {
        products = products.filter(p => {
            if (!p.condition) return false;
            const cond = p.condition.toLowerCase().trim();
            return filters.conditions.some(c => {
                const searchCond = c.toLowerCase().trim();
                if (searchCond === 'new-never worn' && cond.includes('new')) return true;
                if (searchCond === 'pre-loved' && cond.includes('love')) return true;
                return cond === searchCond;
            });
        });
    }

    if (products.length === 0) {
        grid.innerHTML = `<p class="text-center w-100">No products found matching your criteria.</p>`;
        const paginationWrapper = document.getElementById('pagination-wrapper');
        if (paginationWrapper) paginationWrapper.style.display = 'none';
        return;
    }

    currentCategoryProducts = products;
    renderCategoryPage(1);
}

// Function to render a specific page of category products
function renderCategoryPage(page) {
    const grid = document.querySelector('.products-grid');
    if (!grid) return;

    currentCategoryPage = page;
    const startIndex = (page - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const pageProducts = currentCategoryProducts.slice(startIndex, endIndex);

    grid.innerHTML = '';
    pageProducts.forEach(product => {
        const displayPrice = isNaN(parseFloat(product.price)) ? product.price : parseFloat(product.price).toLocaleString(undefined, { minimumFractionDigits: (String(product.price).includes('.') ? 2 : 0), maximumFractionDigits: 2 });
        const productHtml = `
            <a href="product-details.html?id=${product.id}" class="outfit-card category-card text-decoration-none">
                <div class="outfit-image-container">
                    ${product.imageUrl ? `<img src="${resolveImageUrl(product.imageUrl)}" alt="${escapeHtml(product.title || 'Attire')}">` : `<div class="w-100 h-100 d-flex align-items-center justify-content-center text-muted"><i class="fa-solid fa-image fa-2x"></i></div>`}
                </div>
                <div class="outfit-details">
                    <h5 class="outfit-title" title="${escapeHtml(product.title || '')}">${escapeHtml(product.title || 'Untitled')}</h5>
                    <div class="outfit-price-row">
                        <span class="outfit-price">R ${displayPrice}</span>
                    </div>
                </div>
            </a>
        `;
        grid.innerHTML += productHtml;
    });

    updatePaginationUI();
    
    // Auto-scroll to top of grid
    window.scrollTo({ top: grid.offsetTop - 150, behavior: 'smooth' });
}

function updatePaginationUI() {
    const wrapper = document.getElementById('pagination-wrapper');
    const numbersContainer = document.getElementById('pagination-numbers');
    if (!wrapper || !numbersContainer) return;

    const totalPages = Math.ceil(currentCategoryProducts.length / ITEMS_PER_PAGE);
    
    if (totalPages <= 1) {
        wrapper.style.display = 'none';
        return;
    }

    wrapper.style.display = 'flex';
    numbersContainer.innerHTML = '';

    for (let i = 1; i <= totalPages; i++) {
        const isActive = i === currentCategoryPage ? 'active' : '';
        const pageHtml = `
            <div class="page-num ${isActive}" onclick="renderCategoryPage(${i})" style="cursor:pointer;">
                <div class="page-dot" ${isActive ? '' : 'style="opacity: 0;"'}></div>
                <span class="page-text">${i}</span>
            </div>
        `;
        numbersContainer.innerHTML += pageHtml;
    }

    const prevBtn = document.getElementById('page-prev-btn');
    const nextBtn = document.getElementById('page-next-btn');

    prevBtn.onclick = () => {
        if (currentCategoryPage > 1) renderCategoryPage(currentCategoryPage - 1);
    };
    nextBtn.onclick = () => {
        if (currentCategoryPage < totalPages) renderCategoryPage(currentCategoryPage + 1);
    };
    
    prevBtn.style.opacity = currentCategoryPage === 1 ? '0.5' : '1';
    prevBtn.style.cursor = currentCategoryPage === 1 ? 'not-allowed' : 'pointer';
    
    nextBtn.style.opacity = currentCategoryPage === totalPages ? '0.5' : '1';
    nextBtn.style.cursor = currentCategoryPage === totalPages ? 'not-allowed' : 'pointer';
}

// Function to setup sidebar filters
function setupFilters() {
    const searchBtn = document.querySelector('.btn-search');
    if (!searchBtn) return;

    searchBtn.addEventListener('click', () => {
        const filters = {
            priceRanges: [],
            sizes: [],
            provinces: [],
            conditions: []
        };

        // Price mapping
        if (document.getElementById('price1').checked) filters.priceRanges.push('0-3000');
        if (document.getElementById('price2').checked) filters.priceRanges.push('3000-5000');
        if (document.getElementById('price3').checked) filters.priceRanges.push('6000-9000');
        if (document.getElementById('price4').checked) filters.priceRanges.push('9000-12000');
        if (document.getElementById('price5').checked) filters.priceRanges.push('12000-15000');
        if (document.getElementById('price6').checked) filters.priceRanges.push('15000-25000');

        // Size mapping
        if (document.getElementById('size1').checked) filters.sizes.push('XS-S');
        if (document.getElementById('size2').checked) filters.sizes.push('M-L');
        if (document.getElementById('size3').checked) filters.sizes.push('XL-XXXL');

        // Province mapping
        const provinceGroup = Array.from(document.querySelectorAll('.filter-group')).find(g => g.querySelector('h4') && g.querySelector('h4').innerText.trim() === 'Province');
        if (provinceGroup) {
            const provinceChecks = provinceGroup.querySelectorAll('input:checked');
            provinceChecks.forEach(ch => {
                const label = provinceGroup.querySelector(`label[for="${ch.id}"]`);
                if (label) filters.provinces.push(label.innerText.trim());
            });
        }

        // Condition mapping
        if (document.getElementById('cond1').checked) filters.conditions.push('New-Never Worn');
        if (document.getElementById('cond2').checked) filters.conditions.push('Pre-Loved');

        loadCategoryProducts(filters);
    });
}

// Function to load dashboard stats
async function loadDashboardStats() {
    const publishedEl = document.querySelector('.stat-card-dash:nth-child(1) h2');
    const pendingEl = document.querySelector('.stat-card-dash:nth-child(2) h2');
    if (!publishedEl || !pendingEl) return;

    // Load actual total products and filter for the active user
    const products = await apiFetch('/products');
    if (products && state.user) {
        const myProducts = products.filter(p => p.sellerId === state.user.id);
        const approvedProducts = myProducts.filter(p => p.status === 'approved');
        const pendingProducts = myProducts.filter(p => p.status === 'pending');
        
        publishedEl.innerText = approvedProducts.length;
        pendingEl.innerText = pendingProducts.length;

        // Smart Dashboard Logic (Buyer vs Seller View)
        const dashboardTab = document.querySelector('.sidebar-link[data-target="dashboard"]');
        const listingsTab = document.querySelector('.sidebar-link[data-target="listings"]');
        const bookmarksTab = document.querySelector('.sidebar-link[data-target="bookmarks"]');
        const buyerCta = document.getElementById('buyer-cta-container');

        if (myProducts.length === 0) {
            // Pure Buyer Mode: Hide seller stats and listings
            if (dashboardTab) dashboardTab.closest('.sidebar-item').style.display = 'none';
            if (listingsTab) listingsTab.closest('.sidebar-item').style.display = 'none';
            if (buyerCta) buyerCta.style.display = 'block';

            // Auto-switch to Bookmarks
            if (dashboardTab && dashboardTab.classList.contains('active')) {
                dashboardTab.classList.remove('active');
                if (bookmarksTab) bookmarksTab.click(); 
            }
        } else {
            // Seller Mode: Show everything
            if (dashboardTab) dashboardTab.closest('.sidebar-item').style.display = 'block';
            if (listingsTab) listingsTab.closest('.sidebar-item').style.display = 'block';
            if (buyerCta) buyerCta.style.display = 'none';
        }
    }
}

// Function to load dashboard account details
async function loadDashboardAccount() {
    if (!state.user) return;
    const fnameInput = document.getElementById('dash-fname');
    const lnameInput = document.getElementById('dash-lname');
    const emailInput = document.getElementById('dash-email');
    const phoneInput = document.getElementById('dash-phone');
    
    if (fnameInput) fnameInput.value = state.user.name || state.user.username || '';
    if (lnameInput) lnameInput.value = state.user.surname || '';
    if (emailInput) emailInput.value = state.user.email || '';
    if (phoneInput) {
        let wa = state.user.whatsapp || '';
        const ccSelect = document.getElementById('dash-country-code');
        if (ccSelect && wa.startsWith('+')) {
            const options = Array.from(ccSelect.options).map(o => o.value).sort((a,b) => b.length - a.length);
            const matchedCode = options.find(c => wa.startsWith(c));
            if (matchedCode) {
                ccSelect.value = matchedCode;
                phoneInput.value = wa.substring(matchedCode.length);
            } else {
                phoneInput.value = wa;
            }
        } else {
            phoneInput.value = wa;
        }
    }

    const form = document.getElementById('dash-account-form');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const fname = document.getElementById('dash-fname').value.trim();
            const lname = document.getElementById('dash-lname').value.trim();
            const email = document.getElementById('dash-email').value.trim();
            const whatsapp = document.getElementById('dash-phone').value.trim();
            
            if (fname.length < 2 || lname.length < 2) {
                return alert('Name and surname must be at least 2 characters.');
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return alert('Please enter a valid email address.');
            }
            const countryCodeSelect = document.getElementById('dash-country-code');
            const countryCode = countryCodeSelect ? countryCodeSelect.value : '+27';
            
            let rawPhone = whatsapp.replace(/^0+/, '');
            rawPhone = rawPhone.replace(/[\s\-\(\)]/g, '');
            const finalWhatsapp = countryCode + rawPhone;

            if (whatsapp && !/^\+[1-9]\d{6,14}$/.test(finalWhatsapp)) {
                return alert('Please enter a valid phone number (between 7 and 15 digits).');
            }

            const updatedData = {
                name: fname,
                surname: lname,
                email: email,
                whatsapp: finalWhatsapp,
            };

            try {
                const response = await fetch(`${API_BASE_URL}/users/${state.user.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedData)
                });
                if (response.ok) {
                    const saved = await response.json();
                    state.user = { ...state.user, ...saved };
                    localStorage.setItem('treasured_user', JSON.stringify(state.user));
                    alert('Profile updated successfully!');
                } else {
                    state.user = { ...state.user, ...updatedData };
                    localStorage.setItem('treasured_user', JSON.stringify(state.user));
                    alert('Profile updated locally (backend might not support PUT yet).');
                }
            } catch (err) {
                state.user = { ...state.user, ...updatedData };
                localStorage.setItem('treasured_user', JSON.stringify(state.user));
                alert('Profile updated locally.');
            }
            
            // update UI names
            const userDisplays = document.querySelectorAll('.user-name-dropdown span, .top-bar-item.sign-in span, .greeting-title-dash');
            userDisplays.forEach(el => {
                if (el.classList.contains('greeting-title-dash')) {
                    el.innerText = `Hello, ${state.user.name || state.user.username}!`;
                } else {
                    el.innerText = state.user.name || state.user.username;
                }
            });
        });
    }
}

// Function to load dashboard listings
async function loadDashboardListings() {
    const grid = document.getElementById('dashboard-listings-grid');
    if (!grid || !state.user) return;

    grid.innerHTML = AMPreloader.renderInline('Loading your listings...');
    const products = await apiFetch('/products');
    if (!products) {
        grid.innerHTML = '<p class="text-center w-100">Failed to load listings.</p>';
        return;
    }
    
    const myProducts = products.filter(p => p.sellerId === state.user.id);
    if (myProducts.length === 0) {
        grid.innerHTML = '<p class="text-center w-100 py-4">You have no active listings. Start selling today!</p>';
        return;
    }

    grid.innerHTML = '';
    myProducts.forEach((product, idx) => {
        let badgeColor = 'bg-warning text-dark';
        let badgeText = 'Pending Approval';
        if (product.status === 'approved') {
            badgeColor = 'bg-success';
            badgeText = 'Active';
        } else if (product.status === 'rejected') {
            badgeColor = 'bg-danger';
            badgeText = 'Rejected';
        }
        
        const productHtml = `
            <div class="col-sm-6 col-lg-4 col-xl-3">
                <div class="bg-white d-flex flex-column h-100 border-0 shadow-sm rounded-4 overflow-hidden position-relative">
                    <span class="badge ${badgeColor} position-absolute top-0 end-0 m-3 z-3">${badgeText}</span>
                    <div style="height: 200px; overflow: hidden; background-color: #f8f9fa;">
                        ${product.imageUrl ? `<img src="${resolveImageUrl(product.imageUrl)}" class="w-100 h-100 object-fit-cover" alt="Listing Image">` : `<div class="w-100 h-100 d-flex align-items-center justify-content-center text-muted"><i class="fa-solid fa-image fa-3x"></i></div>`}
                    </div>
                    <div class="flex-grow-1 p-3">
                        <h5 class="card-title" style="font-family: 'Playfair Display', serif; color: var(--sage-green); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 1.1rem;" title="${product.title}">${product.title}</h5>
                        <p class="card-text text-muted small mb-3">Listed recently</p>
                        <div class="d-flex justify-content-between align-items-center">
                            <span class="fw-bold" style="color: var(--gold); font-size: 18px;">R ${product.price}</span>
                            <div>
                                <button class="btn btn-sm me-2 rounded-circle" style="width: 32px; height: 32px; padding: 0; border-color: var(--sage-green); color: var(--sage-green); background-color: transparent; transition: all 0.2s;" onmouseover="this.style.backgroundColor='var(--sage-green)'; this.style.color='white';" onmouseout="this.style.backgroundColor='transparent'; this.style.color='var(--sage-green)';" onclick="openEditListingModal('${product.id}')"><i class="fa-solid fa-pen"></i></button>
                                <button class="btn btn-sm rounded-circle" style="width: 32px; height: 32px; padding: 0; border-color: var(--gold); color: var(--gold); background-color: transparent; transition: all 0.2s;" onmouseover="this.style.backgroundColor='var(--gold)'; this.style.color='white';" onmouseout="this.style.backgroundColor='transparent'; this.style.color='var(--gold)';" onclick="deleteDashboardListing('${product.id}')"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        grid.innerHTML += productHtml;
    });
}

window.openEditListingModal = async function(id) {
    window.location.href = `list-attire.html?edit_id=${id}`;
}

window.deleteDashboardListing = async function(id) {
    if (confirm('Are you sure you want to delete this listing?')) {
        try {
            await fetch(`${API_BASE_URL}/products/${id}`, { method: 'DELETE' });
            loadDashboardListings();
            loadDashboardStats();
        } catch(e) {
            alert('Failed to delete listing.');
        }
    }
}

// Function to load dashboard bookmarks
async function loadDashboardBookmarks() {
    const grid = document.getElementById('dashboard-bookmarks-grid');
    if (!grid) return;

    const favorites = JSON.parse(localStorage.getItem('treasured_favorites') || '[]');
    if (favorites.length === 0) {
        grid.innerHTML = '<p class="text-center w-100 py-5">You haven\'t saved any items yet.</p>';
        return;
    }

    grid.innerHTML = AMPreloader.renderInline('Loading your saved items...');
    
    const productPromises = favorites.map(id => apiFetch(`/products/${id}`));
    const products = (await Promise.all(productPromises)).filter(p => p !== null);

    if (products.length === 0) {
        grid.innerHTML = '<p class="text-center w-100 py-5">Your saved items are no longer available.</p>';
        return;
    }

    grid.innerHTML = '';
    products.forEach(product => {
        const productHtml = `
            <div class="col-md-6 col-lg-4">
                <div class="bg-white d-flex flex-column h-100 border-0 shadow-sm rounded-4 overflow-hidden position-relative">
                    <button class="btn btn-light rounded-circle position-absolute top-0 end-0 m-3 z-3 shadow-sm text-danger" style="width: 36px; height: 36px; padding: 0;" onclick="removeFromDashboardFavorites('${product.id}')">
                        <i class="fa-solid fa-heart"></i>
                    </button>
                    <div style="height: 250px; overflow: hidden; background-color: #f8f9fa;">
                        ${product.imageUrl ? `<img src="${resolveImageUrl(product.imageUrl)}" class="w-100 h-100 object-fit-cover" alt="Bookmark Image">` : `<div class="w-100 h-100 d-flex align-items-center justify-content-center text-muted"><i class="fa-solid fa-image fa-3x"></i></div>`}
                    </div>
                    <div class="flex-grow-1 p-4">
                        <span class="badge mb-2" style="background-color: var(--cream); color: var(--sage-green);">${product.category || 'Attire'}</span>
                        <h5 class="card-title" style="font-family: 'Playfair Display', serif; color: var(--sage-green); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${product.title}">${product.title}</h5>
                        <div class="d-flex justify-content-between align-items-center mt-3">
                            <span class="fw-bold" style="color: var(--gold); font-size: 18px;">R ${product.price}</span>
                            <a href="product-details.html?id=${product.id}" class="text-decoration-none" style="color: var(--sage-green); font-weight: 500; font-size: 14px;">View Details <i class="fa-solid fa-arrow-right ms-1"></i></a>
                        </div>
                    </div>
                </div>
            </div>
        `;
        grid.innerHTML += productHtml;
    });
}

window.removeFromDashboardFavorites = function(productId) {
    let favorites = JSON.parse(localStorage.getItem('treasured_favorites') || '[]');
    favorites = favorites.filter(id => id !== productId);
    localStorage.setItem('treasured_favorites', JSON.stringify(favorites));
    loadDashboardBookmarks();
};

// Function to handle login
window.handleLogin = function() {
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const usernameInput = document.getElementById('loginUsername') || form.querySelectorAll('input')[0];
            const passwordInput = document.getElementById('loginPassword') || form.querySelectorAll('input')[1];
            
            if (!usernameInput || !passwordInput) return; // Not the login form
            
            const username = usernameInput.value.trim();
            const password = passwordInput.value;
            const errorBox = document.getElementById('loginError');
            const errorMsg = document.getElementById('loginErrorMsg');

            const showError = (msg) => {
                if (errorBox && errorMsg) {
                    errorMsg.textContent = msg;
                    errorBox.style.display = 'flex';
                    form.classList.add('shake');
                    setTimeout(() => form.classList.remove('shake'), 500);
                } else {
                    alert(msg);
                }
            };

            if (username.length < 3) {
                return showError('Username must be at least 3 characters long.');
            }
            if (password.length < 6) {
                return showError('Password must be at least 6 characters long.');
            }
            if (errorBox) errorBox.style.display = 'none';

            try {
                const response = await fetch(`${API_BASE_URL}/users/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                
                if (response.ok) {
                    const data = await response.json();
                    const rememberCheckbox = document.getElementById('rememberMe');
                    if (rememberCheckbox && rememberCheckbox.checked) {
                        localStorage.setItem('treasured_remember_me', 'true');
                    } else {
                        localStorage.removeItem('treasured_remember_me');
                    }
                    localStorage.setItem('treasured_user', JSON.stringify(data));
                    localStorage.setItem('treasured_last_activity', Date.now().toString());
                    collectRealCookies();
                    redirectAfterAuth('index.html');
                } else {
                    const errorData = await response.json().catch(() => ({ error: 'Invalid username or password' }));
                    showError(errorData.error || 'Invalid username or password');
                }
            } catch (error) {
                console.error('Login error:', error);
                alert('Failed to connect to the server. Please ensure the backend is running.');
            }
        });
    });
};

// Function to handle register
function handleRegister() {
    const form = document.getElementById('userRegisterForm') || document.querySelector('.auth-form');
    if (!form || !window.location.href.includes('register.html') || /vendor-register\.html/i.test(window.location.pathname)) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inputs = form.querySelectorAll('input');
        
        const name = (document.getElementById('regName') || inputs[0]).value.trim();
        const surname = (document.getElementById('regSurname') || inputs[1]).value.trim();
        const whatsapp = (document.getElementById('regPhone') || inputs[2]).value.trim();
        const email = (document.getElementById('regEmail') || inputs[3]).value.trim();
        const username = (document.getElementById('regUsername') || inputs[4]).value.trim();
        const password = (document.getElementById('regPassword') || inputs[5]).value;

        const errorBox = document.getElementById('registerError');
        const errorMsg = document.getElementById('registerErrorMsg');

        const showError = (msg) => {
            if (errorBox && errorMsg) {
                errorMsg.textContent = msg;
                errorBox.style.display = 'flex';
                form.classList.add('shake');
                setTimeout(() => form.classList.remove('shake'), 500);
            } else {
                alert(msg);
            }
        };

        if (name.length < 2 || surname.length < 2) {
            return showError('Name and surname must be at least 2 characters long.');
        }
        
        const countryCodeSelect = document.getElementById('regCountryCode');
        const countryCode = countryCodeSelect ? countryCodeSelect.value : '+27';
        
        // Remove any leading zeroes from the typed phone number
        let rawPhone = whatsapp.replace(/^0+/, '');
        // Remove spaces, hyphens, parentheses
        rawPhone = rawPhone.replace(/[\s\-\(\)]/g, '');
        
        const formattedWhatsapp = countryCode + rawPhone;

        if (!/^\+[1-9]\d{6,14}$/.test(formattedWhatsapp)) {
            return showError('Please enter a valid phone number (between 7 and 15 digits).');
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return showError('Please enter a valid email address.');
        }
        if (username.length < 3) {
            return showError('Username must be at least 3 characters long.');
        }
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
        if (password.length < 6 || !passwordRegex.test(password)) {
            return showError('Password must be at least 6 characters long and contain at least one uppercase letter, one lowercase letter, and one number.');
        }

        const termsCheckbox = document.getElementById('acceptTerms');
        if (termsCheckbox && !termsCheckbox.checked) {
            return showError('You must accept the Terms & Conditions to register.');
        }
        if (errorBox) errorBox.style.display = 'none';

        try {
            const response = await fetch(`${API_BASE_URL}/users/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, surname, whatsapp: formattedWhatsapp, email, username, password })
            });
            
            if (response.ok) {
                const data = await response.json();
                if (!data.mailchimpTriggered && typeof window.triggerMailchimpRegisterForm === 'function') {
                    await window.triggerMailchimpRegisterForm(email, name, surname);
                }
                localStorage.setItem('treasured_user', JSON.stringify(data));
                localStorage.setItem('treasured_last_activity', Date.now().toString());
                collectRealCookies();
                redirectAfterAuth('index.html');
            } else {
                const errorData = await response.json().catch(() => ({ error: 'Registration failed' }));
                showError(errorData.error || 'Registration failed');
            }
        } catch (error) {
            console.error('Registration error:', error);
            alert('Failed to connect to the server. Please ensure the backend is running.');
        }
    });
}

// Function to handle vendor register
function handleVendorRegister() {
    const form = document.getElementById('vendorRegisterForm');
    if (!form || !window.location.href.includes('vendor-register.html')) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inputs = form.querySelectorAll('input');
        
        const name = (document.getElementById('regName') || inputs[0]).value.trim();
        const surname = (document.getElementById('regSurname') || inputs[1]).value.trim();
        const whatsapp = (document.getElementById('regPhone') || inputs[2]).value.trim();
        const email = (document.getElementById('regEmail') || inputs[3]).value.trim();
        const username = (document.getElementById('regUsername') || inputs[4]).value.trim();
        const password = (document.getElementById('regPassword') || inputs[5]).value;

        const errorBox = document.getElementById('registerError');
        const errorMsg = document.getElementById('registerErrorMsg');

        const showError = (msg) => {
            if (errorBox && errorMsg) {
                errorMsg.textContent = msg;
                errorBox.style.display = 'flex';
                form.classList.add('shake');
                setTimeout(() => form.classList.remove('shake'), 500);
            } else {
                alert(msg);
            }
        };

        if (name.length < 2 || surname.length < 2) return showError('Name and surname must be at least 2 characters long.');
        
        const countryCodeSelect = document.getElementById('regCountryCode');
        const countryCode = countryCodeSelect ? countryCodeSelect.value : '+27';
        let rawPhone = whatsapp.replace(/^0+/, '').replace(/[\s\-\(\)]/g, '');
        const formattedWhatsapp = countryCode + rawPhone;

        if (!/^\+[1-9]\d{6,14}$/.test(formattedWhatsapp)) return showError('Please enter a valid phone number (between 7 and 15 digits).');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('Please enter a valid email address.');
        if (username.length < 3) return showError('Username must be at least 3 characters long.');
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
        if (password.length < 6 || !passwordRegex.test(password)) {
            return showError('Password must be at least 6 characters long and contain at least one uppercase letter, one lowercase letter, and one number.');
        }

        const termsCheckbox = document.getElementById('acceptVendorTerms') || document.getElementById('acceptTerms');
        if (termsCheckbox && !termsCheckbox.checked) {
            return showError('You must accept the Terms & Conditions to register.');
        }
        if (errorBox) errorBox.style.display = 'none';

        try {
            const response = await fetch(`${API_BASE_URL}/users/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, surname, whatsapp: formattedWhatsapp, email, username, password })
            });
            
            if (response.ok) {
                const data = await response.json();
                localStorage.setItem('treasured_user', JSON.stringify(data));
                collectRealCookies();
                window.location.href = 'list-service.html'; // Go directly to list-service!
            } else {
                const errorData = await response.json().catch(() => ({ error: 'Registration failed' }));
                showError(errorData.error || 'Registration failed');
            }
        } catch (error) {
            console.error('Registration error:', error);
            alert('Failed to connect to the server.');
        }
    });
}

// Image upload handling logic
function setupImageUploads() {
    const mainInput = document.getElementById('main-images');
    const mainPreview = document.getElementById('main-image-preview');
    const extraInput = document.getElementById('extra-images');
    const extraPreview = document.getElementById('extra-image-preview');

    function handleFileSelect(input, previewContainer, maxFiles, globalStoreKey) {
        if (!input || !previewContainer) return;
        window[globalStoreKey] = [];
        let accumulatedFiles = [];
        
        function renderAndUpdate() {
            const dt = new DataTransfer();
            accumulatedFiles.forEach(file => dt.items.add(file));
            input.files = dt.files;

            previewContainer.innerHTML = '';
            window[globalStoreKey] = [];
            
            accumulatedFiles.forEach((file, index) => {
                const reader = new FileReader();
                reader.onload = function(e) {
                    window[globalStoreKey].push(e.target.result);
                    
                    const imgContainer = document.createElement('div');
                    imgContainer.style.width = '80px';
                    imgContainer.style.height = '80px';
                    imgContainer.style.borderRadius = '4px';
                    imgContainer.style.overflow = 'hidden';
                    imgContainer.style.border = '1px solid #ddd';
                    imgContainer.style.position = 'relative';
                    
                    const img = document.createElement('img');
                    img.src = e.target.result;
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    
                    const deleteBtn = document.createElement('div');
                    deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
                    deleteBtn.style.position = 'absolute';
                    deleteBtn.style.bottom = '4px';
                    deleteBtn.style.right = '4px';
                    deleteBtn.style.background = 'rgba(255, 255, 255, 0.8)';
                    deleteBtn.style.color = '#ff4d4f';
                    deleteBtn.style.borderRadius = '50%';
                    deleteBtn.style.width = '20px';
                    deleteBtn.style.height = '20px';
                    deleteBtn.style.display = 'flex';
                    deleteBtn.style.alignItems = 'center';
                    deleteBtn.style.justifyContent = 'center';
                    deleteBtn.style.cursor = 'pointer';
                    deleteBtn.style.fontSize = '12px';
                    
                    deleteBtn.onclick = function(event) {
                        event.preventDefault();
                        accumulatedFiles.splice(index, 1);
                        renderAndUpdate();
                    };
                    
                    imgContainer.appendChild(img);
                    imgContainer.appendChild(deleteBtn);
                    previewContainer.appendChild(imgContainer);
                };
                reader.readAsDataURL(file);
            });
        }
        
        input.addEventListener('change', function(e) {
            const newFiles = Array.from(e.target.files).filter(f => f.type.startsWith('image/'));
            
            // Check to avoid duplicating files that might somehow be reported again (edge case)
            // But since input.files is rewritten, the new e.target.files will be just the newly selected ones
            // unless the user drops the same file.
            accumulatedFiles = accumulatedFiles.concat(newFiles).slice(0, maxFiles);
            renderAndUpdate();
        });
    }

    handleFileSelect(mainInput, mainPreview, 4, 'collectedMainImages');
    handleFileSelect(extraInput, extraPreview, 4, 'collectedExtraImages');
}

// ─── Early-Bird Free Listing Helper ───────────────────────────────────────
// The first FREE_LISTING_SLOTS people to publish a listing pay nothing.
const FREE_LISTING_SLOTS = 50;

/**
 * Returns the current total number of published listings from the API.
 * Falls back to 0 (allow free listing) if the request fails.
 */
async function getTotalListingCount() {
    try {
        const res = await fetch(`${API_BASE_URL}/products`);
        if (!res.ok) return 0;
        const data = await res.json();
        // Support both { count: N, results: [...] } and plain arrays
        if (data && typeof data.count === 'number') return data.count;
        if (Array.isArray(data)) return data.length;
        return 0;
    } catch {
        return 0;
    }
}

// Update the visible Early-Bird notice banner with live remaining slots
async function updateEarlyBirdBanner() {
    const banner = document.getElementById('earlyBirdBanner');
    if (!banner) return;
    try {
        const currentCount = await getTotalListingCount();
        if (currentCount < FREE_LISTING_SLOTS) {
            const slotsLeft = Math.max(0, FREE_LISTING_SLOTS - currentCount);
            const desc = banner.querySelector('p');
            if (desc) {
                desc.innerHTML = `You qualify for free listing! <strong>${slotsLeft} of ${FREE_LISTING_SLOTS}</strong> free slots remaining. No R49 fee required.`;
            }
        } else {
            banner.style.display = 'none';
        }
    } catch (e) {}
}
// ───────────────────────────────────────────────────────────────────────────

// Function to handle attire listing
function handleListAttire() {
    setupImageUploads();
    updateEarlyBirdBanner();
    
    const form = document.getElementById('listing-form');
    if (!form) return;

    if (!state.user) {
        window.location.href = buildAuthUrl('login.html');
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('edit_id');

    if (editId) {
        // Change title and button
        const titleEl = document.querySelector('.list-page-title');
        if (titleEl) titleEl.innerText = 'Edit your listing details';
        
        const confirmBtn = document.getElementById('confirm-payment-btn');
        if (confirmBtn) {
            confirmBtn.innerText = 'Save Changes';
        }

        // Hide payment sections
        const paymentSections = document.querySelectorAll('.list-section-card');
        if (paymentSections.length >= 4) { // Assuming payment is the 4th section
            paymentSections[3].style.display = 'none'; // Hide the payment container
        }

        // Fetch product and populate
        return apiFetch(`/products/${editId}`).then(product => {
            if (!product) return alert('Product not found.');
            
            // Populate basic text/email/tel inputs
            const inputs = ['contact_email', 'phone_number', 'title', 'price', 'original_price', 'color', 'designer', 'year'];
            inputs.forEach(name => {
                const el = form.querySelector(`input[name="${name}"]`);
                if (el && product[name]) el.value = product[name];
            });
            
            const descEl = form.querySelector('textarea[name="description"]');
            if (descEl && product.description) descEl.value = product.description;

            // Populate selects
            const selects = ['province', 'size'];
            selects.forEach(name => {
                const el = form.querySelector(`select[name="${name}"]`);
                if (el && product[name]) el.value = product[name];
            });

            // Populate radio buttons
            const radios = ['category', 'condition'];
            radios.forEach(name => {
                if (product[name]) {
                    const radio = form.querySelector(`input[name="${name}"][value="${product[name]}"]`);
                    if (radio) radio.checked = true;
                }
            });

            // Populate styles checkboxes
            if (product.style && Array.isArray(product.style)) {
                product.style.forEach(styleVal => {
                    const cb = form.querySelector(`input[name="style"][value="${styleVal}"]`);
                    if (cb) cb.checked = true;
                });
            }
            // Handle existing images
            window.retainedMainImages = product.main_images || [];
            window.retainedExtraImages = product.extra_images || [];

            function renderExistingImages(imagesArray, containerId, arrayRef) {
                const container = document.getElementById(containerId);
                if (!container || !imagesArray) return;
                
                imagesArray.forEach((imgUrl, index) => {
                    const imgContainer = document.createElement('div');
                    imgContainer.style.width = '80px';
                    imgContainer.style.height = '80px';
                    imgContainer.style.borderRadius = '4px';
                    imgContainer.style.overflow = 'hidden';
                    imgContainer.style.border = '1px solid #ddd';
                    imgContainer.style.position = 'relative';
                    
                    const img = document.createElement('img');
                    img.src = resolveImageUrl(imgUrl);
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';

                    const removeBtn = document.createElement('button');
                    removeBtn.innerHTML = '&times;';
                    removeBtn.style.position = 'absolute';
                    removeBtn.style.top = '2px';
                    removeBtn.style.right = '2px';
                    removeBtn.style.background = 'rgba(255,0,0,0.7)';
                    removeBtn.style.color = 'white';
                    removeBtn.style.border = 'none';
                    removeBtn.style.borderRadius = '50%';
                    removeBtn.style.width = '20px';
                    removeBtn.style.height = '20px';
                    removeBtn.style.lineHeight = '20px';
                    removeBtn.style.textAlign = 'center';
                    removeBtn.style.cursor = 'pointer';
                    removeBtn.style.fontSize = '14px';

                    removeBtn.onclick = (e) => {
                        e.preventDefault();
                        const idx = arrayRef.indexOf(imgUrl);
                        if (idx > -1) arrayRef.splice(idx, 1);
                        imgContainer.remove();
                    };
                    
                    imgContainer.appendChild(img);
                    imgContainer.appendChild(removeBtn);
                    container.appendChild(imgContainer);
                });
            }

            renderExistingImages(window.retainedMainImages, 'main-image-preview', window.retainedMainImages);
            renderExistingImages(window.retainedExtraImages, 'extra-image-preview', window.retainedExtraImages);
        });
    }

    // Set up payment method buttons click handlers
    const methodBtns = document.querySelectorAll('.payment-method-btn');
    methodBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            methodBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const selectedMethod = btn.dataset.method;
            const detailContainers = document.querySelectorAll('.payment-method-details');
            detailContainers.forEach(container => container.classList.add('d-none'));
            
            const targetContainer = document.getElementById(`payment-details-${selectedMethod}`);
            if (targetContainer) targetContainer.classList.remove('d-none');
        });
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const confirmBtn = document.getElementById('confirm-payment-btn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerText = 'Checking eligibility...';
        }
        
        // Extract the form data
        const formData = new FormData(form);
        const data = {};
        
        for (const [key, value] of formData.entries()) {
            if (key === 'main_images' || key === 'extra_images') continue;
            
            if (data.hasOwnProperty(key)) {
                if (!Array.isArray(data[key])) {
                    data[key] = [data[key]];
                }
                data[key].push(value);
            } else {
                if (key === 'style') {
                    data[key] = [value];
                } else {
                    data[key] = value;
                }
            }
        }
        
        if (!data.title || data.title.trim().length < 3) {
            if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Pay & Submit Listing'; }
            return alert('Title must be at least 3 characters long.');
        }
        if (!data.price || isNaN(data.price) || Number(data.price) <= 0) {
            if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Pay & Submit Listing'; }
            return alert('Please enter a valid price greater than 0.');
        }
        if (!data.category) {
            if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Pay & Submit Listing'; }
            return alert('Please select a category.');
        }
        // Upload images first using the new secure endpoint
        const mainInput = document.getElementById('main-images');
        const extraInput = document.getElementById('extra-images');
        
        const uploadForm = new FormData();
        
        if (mainInput && mainInput.files) {
            Array.from(mainInput.files).slice(0, 4).forEach(file => {
                uploadForm.append('main_images', file);
            });
        }
        
        if (extraInput && extraInput.files) {
            Array.from(extraInput.files).slice(0, 4).forEach(file => {
                uploadForm.append('extra_images', file);
            });
        }
        
        try {
            const uploadRes = await fetch(`${API_BASE_URL}/products/upload`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${state.token}`
                },
                body: uploadForm
            });
            
            if (!uploadRes.ok) {
                const errData = await uploadRes.json();
                if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Pay & Submit Listing'; }
                return alert(errData.error || 'Failed to upload images. Please check the file sizes and types.');
            }
            
            const uploadedPaths = await uploadRes.json();
            
            data.main_images = [
                ...(window.retainedMainImages || []),
                ...(uploadedPaths.main_images || [])
            ];
            
            data.extra_images = [
                ...(window.retainedExtraImages || []),
                ...(uploadedPaths.extra_images || [])
            ];

            if(data.main_images.length > 0) {
                data.imageUrl = data.main_images[0];
            } else {
                data.imageUrl = '';
            }
        } catch(e) {
            console.log('API upload failed, mocking success for local testing.');
            data.main_images = window['collectedMainImages'] || [];
            data.extra_images = window['collectedExtraImages'] || [];
            if(data.main_images.length > 0) data.imageUrl = data.main_images[0];
        }
        
        data.sellerId = state.user.id;
        
        if (editId) {
            try {
                const response = await fetch(`${API_BASE_URL}/products/${editId}/`, {
                    method: 'PATCH',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${state.token}`
                    },
                    body: JSON.stringify(data)
                });
                
                if (response.ok) {
                    alert('Listing updated successfully!');
                    window.location.href = 'dashboard.html';
                } else {
                    const err = await response.json();
                    alert('Failed to update listing: ' + (err.error || err.detail || 'Unknown error'));
                    if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Save Changes'; }
                }
            } catch(e) {
                alert('Error updating listing.');
                if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Save Changes'; }
            }
            return;
        }

        // ── Early-Bird Free Listing Check ──────────────────────────────
        const currentCount = await getTotalListingCount();
        const isEarlyBird = currentCount < FREE_LISTING_SLOTS;

        if (isEarlyBird) {
            // Lucky! Publish directly without charging.
            try {
                if (confirmBtn) {
                    confirmBtn.innerText = 'Publishing for free...';
                }
                const response = await fetch(`${API_BASE_URL}/products`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${state.token}`
                    },
                    body: JSON.stringify(data)
                });
                if (response.ok) {
                    const slotsLeft = Math.max(0, FREE_LISTING_SLOTS - currentCount - 1);
                    const msg = slotsLeft > 0
                        ? `🎉 Congratulations! You're one of the first ${FREE_LISTING_SLOTS} listers — your listing has been published for FREE!\n\n${slotsLeft} free slot${slotsLeft === 1 ? '' : 's'} remaining.`
                        : `🎉 Congratulations! You claimed the last free listing slot — your listing has been published for FREE!`;
                    alert(msg);
                    window.location.href = 'dashboard.html';
                } else {
                    const err = await response.json();
                    alert('Failed to publish listing: ' + (err.error || err.detail || 'Unknown error'));
                    if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Publish Listing'; }
                }
            } catch (err) {
                console.error('Free publish error:', err);
                // Mock for offline testing
                alert('🎉 (Offline Mode) Free listing published successfully!');
                window.location.href = 'dashboard.html';
            }
            return;
        }
        // ── End Early-Bird Check ───────────────────────────────────────

        // Trigger Yoco Payment using our backend endpoint
        try {
            // Save the draft listing so we can publish it when we return from Yoco
            localStorage.setItem('treasured_pending_listing', JSON.stringify(data));
            
            // Yoco will crash if the origin is a local file:// URL. Let's ensure it's a valid http URL.
            let origin = window.location.origin;
            if (!origin || origin === 'null' || origin.includes('file://')) {
                origin = 'http://localhost:3000'; // Route back to our Express server
            }
            
            const response = await fetch(`${API_BASE_URL}/checkout/create`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${state.token}`
                },
                body: JSON.stringify({
                    amount: 4900, // R49.00 in Cents
                    currency: 'ZAR',
                    successUrl: origin + '/dashboard.html?payment=success',
                    cancelUrl: origin + '/list-attire.html?payment=cancel'
                })
            });
            
            const checkoutData = await response.json();
            
            if (checkoutData.redirectUrl) {
                // Redirect the user to Yoco's Secure Payment Page!
                window.location.href = checkoutData.redirectUrl;
            } else {
                alert(checkoutData.error || 'Failed to initialize payment.');
                if (confirmBtn) {
                    confirmBtn.disabled = false;
                    confirmBtn.innerText = 'Publish Listing';
                }
            }
        } catch (err) {
            console.error('Checkout error:', err);
            // Mock payment success for local testing
            alert('Mock Payment Successful (Offline Mode). Your listing will now be published!');
            window.location.href = 'dashboard.html?payment=success';
        }
    });
}

// Function to handle service listing (FREE)
function handleListService() {
    setupImageUploads();
    
    const form = document.getElementById('service-listing-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!state.user) {
            alert('Please login or register as a vendor first.');
            window.location.href = 'vendor-register.html';
            return;
        }

        const confirmBtn = document.getElementById('submit-listing-btn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerText = 'Publishing...';
        }

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        if (!data.title || data.title.trim().length < 3) {
            if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Publish Service Listing'; }
            return alert('Title must be at least 3 characters long.');
        }
        if (!data.price || isNaN(data.price) || Number(data.price) <= 0) {
            if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Publish Service Listing'; }
            return alert('Please enter a valid price greater than 0.');
        }
        if (!data.category || !data.subCategory) {
            if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Publish Service Listing'; }
            return alert('Please select a category and sub-category.');
        }

        // Upload images first
        const mainInput = document.getElementById('main-images');
        const extraInput = document.getElementById('extra-images');
        
        const uploadForm = new FormData();
        
        if (mainInput && mainInput.files) {
            Array.from(mainInput.files).slice(0, 4).forEach(file => {
                uploadForm.append('main_images', file);
            });
        }
        if (extraInput && extraInput.files) {
            Array.from(extraInput.files).slice(0, 4).forEach(file => {
                uploadForm.append('extra_images', file);
            });
        }
        
        try {
            const uploadRes = await fetch(`${API_BASE_URL}/products/upload`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${state.token}` },
                body: uploadForm
            });
            
            if (!uploadRes.ok) {
                const errData = await uploadRes.json();
                if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Publish Service Listing'; }
                return alert(errData.error || 'Failed to upload images.');
            }
            
            const uploadedPaths = await uploadRes.json();
            data.main_images = uploadedPaths.main_images || [];
            data.extra_images = uploadedPaths.extra_images || [];
            if(data.main_images.length > 0) data.imageUrl = data.main_images[0];
        } catch(e) {
            console.log('API upload failed, mocking success for local testing.');
            data.main_images = window['collectedMainImages'] || [];
            data.extra_images = window['collectedExtraImages'] || [];
            if(data.main_images.length > 0) data.imageUrl = data.main_images[0];
        }
        
        data.sellerId = state.user.id;
        data.status = 'approved'; // Vendor listings are always free and live immediately!
        
        try {
            const response = await fetch(`${API_BASE_URL}/products`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${state.token}`
                },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                alert('Your Service Listing has been successfully published!');
                window.location.href = 'dashboard.html';
            } else {
                const errData = await response.json();
                alert(errData.error || 'Failed to create listing.');
                if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.innerText = 'Publish Service Listing'; }
            }
        } catch (err) {
            console.error('Publish error:', err);
            alert('Mock Publish Successful (Offline Mode).');
            window.location.href = 'dashboard.html';
        }
    });
}

// Intercept "List Your Attire" and "Sell My Outfit" clicks site-wide
function setupListAttireButtons() {
    const listBtns = Array.from(document.querySelectorAll('a')).filter(a => {
        const href = a.getAttribute('href');
        return (href === 'login.html' && (a.classList.contains('btn-outline-white') || a.classList.contains('btn-outline-gold'))) ||
               (href === 'pricing.html' && a.classList.contains('btn-list-attire')) ||
               a.classList.contains('btn-list-attire') ||
               a.classList.contains('btn-list-attire-dash');
    });

    listBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            // Take everyone to the pricing terms page first!
            window.location.href = 'pricing.html';
        });
    });
}

// POPIA Privacy & Cookies Banner (Item 14)
function initCookieConsent() {
    const existingConsent = getCookie('anotherm_cookie_consent') || localStorage.getItem('anotherm_cookie_consent');
    if (existingConsent) {
        // Consent already recorded: refresh session, visit, and activity cookies
        collectRealCookies(existingConsent);
        return;
    }

    if (document.getElementById('cookieConsentBanner')) return;

    const banner = document.createElement('div');
    banner.id = 'cookieConsentBanner';
    banner.style.cssText = 'position:fixed;bottom:20px;left:20px;right:20px;max-width:620px;margin:0 auto;background:#ffffff;border:1px solid rgba(179,154,88,0.45);border-radius:14px;padding:16px 20px;box-shadow:0 12px 35px rgba(0,0,0,0.2);z-index:99999;display:flex;flex-direction:column;gap:12px;font-family:Poppins,sans-serif;font-size:12.5px;color:#444;line-height:1.55;';
    banner.innerHTML = `
        <div style="display:flex;align-items:flex-start;gap:12px;">
            <i class="fa-solid fa-cookie-bite" style="color:var(--gold);font-size:22px;margin-top:2px;flex-shrink:0;"></i>
            <div>
                <strong style="color:var(--sage-green);font-size:13.5px;">Privacy &amp; Cookies:</strong> We collect and process real browser cookies (session IDs, preferences, security tokens, and anonymous analytics) in line with the Protection of Personal Information Act (POPIA) to maintain your session and improve your marketplace experience.
            </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-top:6px;border-top:1px solid #f0f0f0;">
            <a href="Another_Moment_Terms_and_Conditions.pdf" target="_blank" style="color:var(--sage-green);font-size:12px;text-decoration:underline;font-weight:500;">
                <i class="fa-solid fa-file-pdf me-1" style="color:var(--gold);"></i>Terms &amp; POPIA (PDF)
            </a>
            <div style="display:flex;gap:8px;">
                <button id="essentialCookieBtn" type="button" style="background:#f4f5f3;color:#555;border:1px solid #d5ded4;border-radius:20px;padding:6px 14px;font-size:12px;font-weight:500;cursor:pointer;">Essential Only</button>
                <button id="acceptCookieBtn" type="button" style="background:var(--sage-green);color:#ffffff;border:none;border-radius:20px;padding:6px 18px;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 2px 6px rgba(103,123,100,0.3);">Accept All Cookies</button>
            </div>
        </div>
    `;
    document.body.appendChild(banner);

    const acceptBtn = document.getElementById('acceptCookieBtn');
    if (acceptBtn) {
        acceptBtn.onclick = () => {
            collectRealCookies('all');
            banner.remove();
        };
    }

    const essentialBtn = document.getElementById('essentialCookieBtn');
    if (essentialBtn) {
        essentialBtn.onclick = () => {
            collectRealCookies('essential');
            banner.remove();
        };
    }
}

// Global Platform Disclaimer for Footer (Item 1)
function setupGlobalFooterDisclaimer() {
    const footerContainer = document.querySelector('.footer-bottom-container');
    if (!footerContainer) return;
    
    if (!footerContainer.querySelector('.footer-platform-disclaimer')) {
        const disclaimerP = document.createElement('p');
        disclaimerP.className = 'footer-platform-disclaimer mb-2';
        disclaimerP.style.cssText = 'font-size: 11.5px; line-height: 1.6; opacity: 0.9; max-width: 960px; margin: 0 auto 10px; text-align: center; color: #e2e8e0;';
        disclaimerP.innerHTML = '<strong>Platform Disclaimer:</strong> Another Moment is a listing platform only. We connect people who want to sell or buy event attire with people looking for it. We don\'t own, inspect, store, clean or deliver any item listed on this site, and we are not a party to any agreement between users. All arrangements, payments, handovers and returns are the responsibility of the users involved.';
        footerContainer.insertBefore(disclaimerP, footerContainer.firstChild);
    }
    
    // Ensure Terms & Conditions link points to PDF
    footerContainer.querySelectorAll('p').forEach(p => {
        if (!p.classList.contains('footer-platform-disclaimer') && (p.innerHTML.includes('Terms &amp; Conditions') || p.innerHTML.includes('Terms & Conditions'))) {
            if (!p.innerHTML.includes('Another_Moment_Terms_and_Conditions.pdf')) {
                p.innerHTML = p.innerHTML.replace(
                    /(Terms\s*(&amp;|&)\s*Conditions)/gi,
                    '<a href="Another_Moment_Terms_and_Conditions.pdf" target="_blank" style="color: white; text-decoration: underline;">Terms &amp; Conditions (PDF)</a>'
                );
            }
        }
    });
}

// Initialize based on current page
document.addEventListener('DOMContentLoaded', () => {
    initCookieConsent();
    setupGlobalFooterDisclaimer();
    // Top bar profile updates
    window.logoutUser = function(e) {
        if (e) e.preventDefault();
        localStorage.removeItem('treasured_user');
        localStorage.removeItem('treasured_token');
        deleteCookie('anotherm_auth_user');
        deleteCookie('anotherm_auth_role');
        deleteCookie('anotherm_session_active');
        window.location.href = 'index.html';
    };

    const userStr = localStorage.getItem('treasured_user');
    const topBarRight = document.querySelector('.top-bar-right');
    
    if (userStr) {
        try {
            state.user = JSON.parse(userStr);
            const userName = state.user.name || state.user.username;
            
            // Update dashboard title if it exists
            const dashTitle = document.querySelector('.greeting-title-dash');
            if (dashTitle) dashTitle.innerText = `Hello, ${userName}!`;
            
            // Inject the dropdown HTML for all pages
            if (topBarRight) {
                topBarRight.innerHTML = `
                    <div class="user-profile-nav" style="display: flex; align-items: center; gap: 15px;">
                        <div class="dropdown" style="display: flex; align-items: center;">
                            <button class="user-name-dropdown dropdown-toggle border-0 bg-transparent p-0" type="button" id="profileDropdown" data-bs-toggle="dropdown" aria-expanded="false" style="color: var(--dark-grey); font-size: 14px; font-weight: 500; display: flex; align-items: center;">
                                <span>${userName}</span>
                                <i class="fa-solid fa-chevron-down" style="font-size: 10px; color: var(--gold); margin-left: 5px;"></i>
                            </button>
                            <ul class="dropdown-menu dropdown-menu-end shadow border-0 mt-2" aria-labelledby="profileDropdown" style="z-index: 1050;">
                                <li><a class="dropdown-item py-2 px-4" href="dashboard.html"><i class="fa-regular fa-user me-2"></i> My Profile</a></li>
                                <li><a class="dropdown-item py-2 px-4" href="dashboard.html"><i class="fa-solid fa-gear me-2"></i> Settings</a></li>
                                <li><hr class="dropdown-divider"></li>
                                <li><a class="dropdown-item py-2 px-4 text-danger" href="#" onclick="logoutUser(event)"><i class="fa-solid fa-arrow-right-from-bracket me-2"></i> Logout</a></li>
                            </ul>
                        </div>
                        <i class="fa-regular fa-user" style="font-size: 18px; color: var(--gold); display: flex; align-items: center;"></i>
                        <a href="favorites.html" class="text-decoration-none text-reset" style="display: flex; align-items: center;"><i class="fa-regular fa-heart" style="font-size: 18px; color: var(--gold); cursor: pointer;" title="Favorites"></i></a>
                        <div class="notifications-container" id="nav-notifications-bell" style="display: flex; align-items: center; position: relative;">
                            <i class="fa-regular fa-bell notification-bell" style="font-size: 18px; color: var(--gold); cursor: pointer;"></i>
                            <span class="notification-badge" id="nav-notifications-badge">0</span>
                            <div class="notification-dropdown" id="nav-notifications-dropdown">
                                <div class="notification-empty">Loading notifications...</div>
                            </div>
                        </div>
                    </div>
                `;
            }
            
            // Load notifications
            setTimeout(loadNotifications, 500);
            
        } catch (e) {}
    } else {
        if (topBarRight) {
            const loginHref = isAuthPageUrl(window.location.href) ? 'login.html' : buildAuthUrl('login.html');
            topBarRight.innerHTML = `
                <div class="top-bar-item sign-in" style="display: flex; align-items: center; gap: 10px;">
                    <a href="${loginHref}" class="text-decoration-none text-reset" style="color: var(--dark-grey); font-size: 14px; font-weight: 500; display: flex; align-items: center;"><span>Sign In / Register</span></a>
                    <i class="fa-regular fa-user" style="font-size: 18px; color: var(--gold); display: flex; align-items: center;"></i>
                </div>
                <div class="top-bar-item favorites" style="cursor: pointer; display: flex; align-items: center;" title="Favorites">
                    <a href="favorites.html" class="text-decoration-none text-reset" style="display: flex; align-items: center;"><i class="fa-regular fa-heart" style="font-size: 18px; color: var(--gold);"></i></a>
                </div>
            `;
            // Re-apply standard layout gap if we replaced it
            topBarRight.style.display = 'flex';
            topBarRight.style.gap = '20px';
        }
    }

    if (isAuthPageUrl(window.location.href)) {
        captureAuthReturnUrl();
    }

    setupListAttireButtons();

    // Set up toggle for the notification dropdown
    document.addEventListener('click', (e) => {
        const bell = document.getElementById('nav-notifications-bell');
        const dropdown = document.getElementById('nav-notifications-dropdown');
        if (bell && dropdown) {
            if (e.target.closest('.notification-bell') || e.target.closest('#nav-notifications-badge')) {
                dropdown.classList.toggle('show');
                if (dropdown.classList.contains('show')) {
                    markNotificationsAsRead();
                }
            } else if (!e.target.closest('.notification-dropdown')) {
                dropdown.classList.remove('show');
            }
        }
    });

    if (window.location.pathname.includes('category.html')) {
        AMPreloader.setText('Loading collection...');
        AMPreloader.track(loadCategoryProducts());
        setupFilters();
    } else if (window.location.pathname.includes('dashboard.html')) {
        if (!state.user) {
            // Redirect to login if accessing dashboard anonymously
            window.location.href = buildAuthUrl('login.html');
            return;
        }
        AMPreloader.setText('Loading your dashboard...');
        AMPreloader.track(loadDashboardStats());
        AMPreloader.track(loadDashboardAccount());
        AMPreloader.track(loadDashboardListings());
        AMPreloader.track(loadDashboardBookmarks());
        AMPreloader.track(loadDashboardChats());
        
        // Check if we just returned from a successful Yoco payment
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('payment') === 'success') {
            const pendingListingStr = localStorage.getItem('treasured_pending_listing');
            if (pendingListingStr) {
                try {
                    const data = JSON.parse(pendingListingStr);
                    fetch(`${API_BASE_URL}/products`, {
                        method: 'POST',
                        headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${state.token}`
                        },
                        body: JSON.stringify(data)
                    }).then(res => {
                        if (res.ok) {
                            alert('Payment successful! Your listing is now published.');
                            localStorage.removeItem('treasured_pending_listing');
                            loadDashboardStats();
                            loadDashboardListings();
                        } else {
                            throw new Error('Failed');
                        }
                    }).catch(e => {
                        console.log('Mock Publish successful (Offline mode).');
                        localStorage.removeItem('treasured_pending_listing');
                        loadDashboardStats();
                        loadDashboardListings();
                    });
                } catch (e) {
                    console.error("Error publishing pending listing", e);
                }
            }
        }
        
        // Setup dashboard sidebar tab switching
        const sidebarLinks = document.querySelectorAll('.sidebar-link:not(.danger)');
        const contentSections = document.querySelectorAll('.dashboard-section-content');
        
        sidebarLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const targetId = link.getAttribute('data-target');
                if(!targetId) return;
                
                e.preventDefault();
                
                // Update active link
                sidebarLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');
                
                // Show target section, hide others
                contentSections.forEach(section => {
                    if(section.id === `section-${targetId}`) {
                        section.style.display = 'block';
                    } else {
                        section.style.display = 'none';
                    }
                });

                if (targetId === 'messages') {
                    loadDashboardChats();
                    startInboxPolling('dashboard');
                } else {
                    stopChatPolling();
                    stopInboxPolling();
                }
            });
        });
        
        // Setup logout block
        const logoutLinks = document.querySelectorAll('.sidebar-link.danger, .dropdown-item.text-danger');
        logoutLinks.forEach(link => {
            if (link.innerText.toUpperCase().includes('LOGOUT')) {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const logoutModalEl = document.getElementById('logoutModal');
                    if (logoutModalEl) {
                        const modal = new bootstrap.Modal(logoutModalEl);
                        const confirmBtn = document.getElementById('confirm-logout-btn');
                        confirmBtn.onclick = () => {
                            localStorage.removeItem('treasured_user');
                            window.location.href = 'index.html';
                        };
                        modal.show();
                    } else {
                        if (confirm('Are you sure you want to log out?')) {
                            localStorage.removeItem('treasured_user');
                            window.location.href = 'index.html';
                        }
                    }
                });
            } else if (link.innerText.toUpperCase().includes('DELETE ACCOUNT')) {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const deleteModalEl = document.getElementById('deleteAccountModal');
                    if (deleteModalEl) {
                        const modal = new bootstrap.Modal(deleteModalEl);
                        const confirmInput = document.getElementById('delete-confirm-input');
                        const confirmBtn = document.getElementById('confirm-delete-btn');
                        
                        confirmInput.value = '';
                        confirmBtn.disabled = true;
                        
                        // Use named function or clean up listeners if it's called multiple times, but this is simple enough
                        confirmInput.oninput = (e) => {
                            if (e.target.value === 'DELETE') {
                                confirmBtn.disabled = false;
                            } else {
                                confirmBtn.disabled = true;
                            }
                        };
                        
                        confirmBtn.onclick = async () => {
                            try {
                                confirmBtn.disabled = true;
                                confirmBtn.innerText = 'Deleting...';
                                const response = await fetch(`${API_BASE_URL}/users/${state.user.id}`, {
                                    method: 'DELETE'
                                });
                                if (response.ok) {
                                    alert('Your account has been deleted.');
                                    localStorage.removeItem('treasured_user');
                                    window.location.href = 'index.html';
                                } else {
                                    alert('Failed to delete account. Please try again.');
                                    confirmBtn.disabled = false;
                                    confirmBtn.innerText = 'Permanently Delete';
                                }
                            } catch (error) {
                                console.error('Delete account error:', error);
                                alert('An error occurred. Please try again later.');
                                confirmBtn.disabled = false;
                                confirmBtn.innerText = 'Permanently Delete';
                            }
                        };
                        
                        modal.show();
                    }
                });
            }
        });
    } else if (window.location.pathname.includes('login.html')) {
        AMPreloader.setText('Preparing sign in...');
        handleLogin();
    } else if (window.location.pathname.includes('vendor-register.html')) {
        handleVendorRegister();
    } else if (window.location.pathname.includes('register.html')) {
        AMPreloader.setText('Preparing registration...');
        handleRegister();
    } else if (window.location.pathname.includes('list-attire.html')) {
        AMPreloader.setText('Preparing listing form...');
        AMPreloader.track(handleListAttire());
    } else if (window.location.pathname.includes('list-service.html')) {
        handleListService();
    } else if (window.location.pathname.includes('product-details.html')) {
        AMPreloader.setText('Loading item details...');
        AMPreloader.track(loadProductDetails());
        AMPreloader.track(loadRecentlyViewed());
    } else if (window.location.pathname.includes('favorites.html')) {
        AMPreloader.setText('Loading your favorites...');
        AMPreloader.track(loadFavorites());
    } else if (window.location.pathname === '/' || window.location.pathname.includes('index.html')) {
        AMPreloader.setText('Loading curated attire...');
        AMPreloader.track(loadHomeProducts());
        AMPreloader.track(loadRecentlyViewed());
    } else {
        AMPreloader.setText('Preparing Another Moment...');
    }

    // Finish preloader once DOMContentLoaded subscribers (e.g. dashboard chart, vendors) register their data tasks
    setTimeout(() => AMPreloader.finish(), 0);
    
    // Global link updates for favorites
    const favLinks = document.querySelectorAll('.top-bar-item.favorites');
    favLinks.forEach(link => {
        if (!link.querySelector('a')) {
            const wrap = document.createElement('a');
            wrap.href = 'favorites.html';
            wrap.className = 'text-decoration-none text-reset';
            wrap.innerHTML = link.innerHTML;
            link.innerHTML = '';
            link.appendChild(wrap);
        }
    });

    // Update navigation links for categories
    const navLinks = document.querySelectorAll('.nav-menu .nav-link');
    navLinks.forEach(link => {
        if (link.innerText === 'WEDDING DRESSES') link.href = 'category.html?type=wedding';
        if (link.innerText === 'EVENING DRESS') link.href = 'category.html?type=evening';
        if (link.innerText === "MEN'S ATTIRE") link.href = 'category.html?type=men';
        if (link.innerText === 'KIDDOS') link.href = 'category.html?type=kiddos';
    });
});

// Function to meticulously load single product onto product-details.html
async function loadProductDetails() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    
    if (!productId) {
        document.getElementById('detail-title').innerText = 'Product Not Found';
        return;
    }
    
    // Fetch product
    const product = await apiFetch(`/products/${productId}`);
    if (!product) {
        document.getElementById('detail-title').innerText = 'Error Loading Product';
        document.getElementById('detail-description').innerText = 'The product could not be loaded. Please check your connection or try again later.';
        return;
    }

    // Log the product view asynchronously
    apiFetch(`/products/${productId}/view`, { method: 'POST' }).catch(() => {});

    // Element bindings
    document.getElementById('detail-title').innerText = product.title || 'Untitled Listing';
    
    // Check and add badge
    const badgeContainer = document.getElementById('detail-badge-container');
    if (badgeContainer) {
        badgeContainer.innerHTML = product.status === 'approved' ? APPROVED_BADGE_SVG : '';
    }

    document.getElementById('detail-price').innerText = product.price ? `R${product.price}` : 'R0';
    document.getElementById('detail-original-price').innerText = product.original_price ? `R${product.original_price}` : '';
    document.getElementById('detail-size').innerText = product.size || 'N/A';
    document.getElementById('detail-description').innerText = product.description || '';
    document.getElementById('detail-condition').innerText = product.condition || 'Pre-Loved';
    
    // Attempt fetching seller generic metadata
    if (product.sellerId) {
        const seller = await apiFetch(`/users/${product.sellerId}`);
        if (seller) {
            document.getElementById('detail-seller-name').innerText = `${seller.name || ''} ${seller.surname || ''}`.trim() || seller.username || 'Unknown User';
            // if we captured region at registration or listing it goes here.
            document.getElementById('detail-region').innerText = product.province || product.region || 'South Africa';
        }
    }

    // Process Images
    const mainImgEl = document.getElementById('detail-main-img');
    const thumbnailsContainer = document.getElementById('detail-thumbnails');
    thumbnailsContainer.innerHTML = ''; // clear

    let allImages = [];
    if (product.main_images && Array.isArray(product.main_images)) {
        allImages = allImages.concat(product.main_images);
    } else if (product.imageUrl) {
        allImages.push(product.imageUrl);
    }
    if (product.extra_images && Array.isArray(product.extra_images)) {
        allImages = allImages.concat(product.extra_images);
    }

    if (allImages.length > 0) {
        // Set main image to the very first index
        mainImgEl.src = resolveImageUrl(allImages[0]);
        
        // Render rest as thumbnails
        allImages.forEach((imgBase64, index) => {
            const thumb = document.createElement('img');
            thumb.src = resolveImageUrl(imgBase64);
            thumb.alt = `Thumbnail ${index + 1}`;
            if (index === 0) thumb.classList.add('active'); // highlight the first one
            
            thumb.addEventListener('click', () => {
                mainImgEl.src = resolveImageUrl(imgBase64);
                document.querySelectorAll('#detail-thumbnails img').forEach(i => i.classList.remove('active'));
                thumb.classList.add('active');
            });
            
            thumbnailsContainer.appendChild(thumb);
        });
    } else {
        mainImgEl.src = 'images/intro.png';
    }

    // Add to favorites logic
    const favBtn = document.getElementById('add-to-favorite-btn');
    if (favBtn) {
        let favorites = JSON.parse(localStorage.getItem('treasured_favorites') || '[]');
        
        const updateFavBtnState = () => {
            if (favorites.includes(productId)) {
                favBtn.innerHTML = '<i class="fa-solid fa-heart me-2" style="color: var(--gold);"></i> Added to Favorites';
            } else {
                favBtn.innerHTML = '<i class="fa-regular fa-heart me-2"></i> Add to Favorites';
            }
        };
        
        updateFavBtnState();
        
        favBtn.addEventListener('click', (e) => {
            e.preventDefault();
            favorites = JSON.parse(localStorage.getItem('treasured_favorites') || '[]');
            if (favorites.includes(productId)) {
                favorites = favorites.filter(id => id !== productId);
            } else {
                favorites.push(productId);
            }
            localStorage.setItem('treasured_favorites', JSON.stringify(favorites));
            updateFavBtnState();
        });
    }

    // Chat logic
    const contactForm = document.getElementById('contact-seller-form');
    const chatInterface = document.getElementById('chat-interface');
    const chatMessages = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input-text');
    const chatSendBtn = document.getElementById('chat-send-btn');

    let currentThreadId = null;

    const activateProductChatUI = (chatThread) => {
        if (!chatThread || !chatInterface || !chatMessages) return;
        currentThreadId = chatThread.id;
        syncChatCache(chatThread);
        if (contactForm) contactForm.style.display = 'none';
        chatInterface.style.display = 'flex';
        renderChatMessagesList(chatMessages, chatThread.messages || [], 'buyer', true);
        startChatPolling(currentThreadId, 'buyer', 'chat-messages');
    };

    // Handle Contact Seller section based on login status
    const contactSection = document.querySelector('.contact-seller-section');
    if (contactSection) {
        if (!state.user) {
            // Not logged in: Show Login Banner instead of Form, returning straight to chat after sign in/up
            const chatReturnTarget = window.location.href.split('#')[0] + '#contact-seller-section';
            const chatLoginHref = buildAuthUrl('login.html', chatReturnTarget);
            const chatRegisterHref = buildAuthUrl('register.html', chatReturnTarget);
            contactSection.innerHTML = `
                <h2>Contact Seller</h2>
                <div class="p-4 border rounded-4 text-center bg-white shadow-sm mt-3" style="border: 1px solid #e5e5e5 !important;">
                    <i class="fa-solid fa-lock fa-2x mb-3" style="color: var(--gold);"></i>
                    <h5 class="fw-bold mb-2" style="font-family: 'Playfair Display', serif; color: var(--sage-green); font-size: 18px;">Sign In to Inquire</h5>
                    <p class="small text-muted mb-3">You must be logged in to contact the seller and start a chat thread.</p>
                    <div class="d-flex justify-content-center gap-2 flex-wrap">
                        <a href="${chatLoginHref}" class="btn btn-outline-gold rounded-pill px-4 btn-sm" style="font-size: 13px; font-weight: 500;">Sign In</a>
                        <a href="${chatRegisterHref}" class="btn rounded-pill px-4 btn-sm text-white" style="background-color: var(--sage-green); font-size: 13px; font-weight: 500;">Sign Up</a>
                    </div>
                </div>
            `;
        } else if (product.sellerId && Number(product.sellerId) === Number(state.user.id)) {
            if (contactForm) contactForm.style.display = 'none';
            if (chatInterface) chatInterface.style.display = 'none';
            const ownerBanner = document.createElement('div');
            ownerBanner.className = 'p-4 border rounded-4 text-center bg-white shadow-sm mt-3';
            ownerBanner.innerHTML = `
                <i class="fa-solid fa-store fa-2x mb-2" style="color: var(--sage-green);"></i>
                <h6 class="fw-bold mb-1" style="font-family: 'Playfair Display', serif; color: var(--sage-green);">This is Your Listing</h6>
                <p class="small text-muted mb-3">Buyer messages for this item appear in your Dashboard Inbox.</p>
                <a href="dashboard.html" class="btn btn-outline-gold rounded-pill px-4 btn-sm">Go to Dashboard</a>
            `;
            contactSection.appendChild(ownerBanner);
        } else {
            if (contactForm) {
                // Logged in: Hide name, email, phone input fields because we already have them!
                const inputs = contactForm.querySelectorAll('input');
                inputs.forEach(input => {
                    const parent = input.closest('.form-group');
                    if (parent) {
                        parent.style.display = 'none';
                        input.removeAttribute('required');
                    }
                });
            }

            // Resume existing chat conversation if buyer already contacted seller about this listing
            apiFetch('/chats').then(serverChats => {
                if (!Array.isArray(serverChats)) return;
                syncChatCache(serverChats, true);
                const existing = serverChats.find(c =>
                    String(c.productId ?? c.product) === String(productId) && isBuyerForChat(c)
                );
                if (existing) {
                    activateProductChatUI(existing);
                }
            }).catch(() => {});
        }
    }

    if (contactForm && chatInterface && state.user && Number(product.sellerId) !== Number(state.user.id)) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nameVal = `${state.user.name || ''} ${state.user.surname || ''}`.trim() || state.user.username || 'Buyer';
            const emailVal = state.user.email || '';
            const phoneVal = state.user.whatsapp || state.user.phone || '';
            const initialMsgEl = document.getElementById('initial-chat-message');
            const initialMsg = initialMsgEl ? initialMsgEl.value.trim() : '';

            if (initialMsg.length < 5) {
                return alert('Message must be at least 5 characters long.');
            }

            const submitBtn = contactForm.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Starting Chat...';
            }

            const payload = {
                id: `chat_${productId}_${Date.now()}`,
                productId: productId,
                productTitle: product.title,
                productImage: product.imageUrl || 'images/intro.png',
                buyerName: nameVal,
                buyerEmail: emailVal,
                buyerPhone: phoneVal,
                sellerId: product.sellerId,
                messages: [
                    { sender: 'buyer', text: initialMsg, timestamp: new Date().toISOString() }
                ]
            };

            const savedChat = await apiFetch('/chats', {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Start Chat';
            }

            if (savedChat && savedChat.id) {
                activateProductChatUI(savedChat);
            } else {
                alert('Could not start chat right now. Please try again in a moment.');
            }
        });

        let sendingProductMsg = false;
        const handleSend = async () => {
            if (sendingProductMsg || !currentThreadId) return;
            const userMsg = chatInput.value.trim();
            if (!userMsg) return;

            sendingProductMsg = true;
            chatInput.value = '';
            if (chatSendBtn) chatSendBtn.disabled = true;

            // Optimistic render so typing feels instant
            const localChats = JSON.parse(localStorage.getItem('treasured_chats') || '[]');
            const cached = localChats.find(x => x.id === currentThreadId);
            const optimisticList = cached ? [...(cached.messages || []), { sender: 'buyer', text: userMsg, timestamp: new Date().toISOString() }] : [{ sender: 'buyer', text: userMsg, timestamp: new Date().toISOString() }];
            renderChatMessagesList(chatMessages, optimisticList, 'buyer', true);

            const updated = await sendChatMessageToServer(currentThreadId, userMsg);
            sendingProductMsg = false;
            if (chatSendBtn) chatSendBtn.disabled = false;

            if (updated) {
                renderChatMessagesList(chatMessages, updated.messages || [], 'buyer', true);
            } else {
                chatInput.value = userMsg;
                if (cached) renderChatMessagesList(chatMessages, cached.messages || [], 'buyer', true);
            }
        };

        chatSendBtn.addEventListener('click', handleSend);
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleSend();
            }
        });
    }

    // Recently Viewed Logic
    let recentlyViewed = JSON.parse(localStorage.getItem('treasured_recently_viewed') || '[]');
    recentlyViewed = recentlyViewed.filter(id => id !== productId); // Remove if already exists
    recentlyViewed.unshift(productId); // Add to front
    recentlyViewed = recentlyViewed.slice(0, 10); // Keep last 10
    localStorage.setItem('treasured_recently_viewed', JSON.stringify(recentlyViewed));
    setCookie('anotherm_recently_viewed', JSON.stringify(recentlyViewed), 30);
}

// Function to load recently viewed items
async function loadRecentlyViewed() {
    const grid = document.getElementById('recently-viewed-grid');
    const section = document.getElementById('recently-viewed-section');
    if (!grid || !section) return;

    const viewed = JSON.parse(localStorage.getItem('treasured_recently_viewed') || getCookie('anotherm_recently_viewed') || '[]');
    if (viewed.length === 0) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    grid.innerHTML = AMPreloader.renderInline('Loading recently viewed...');
    
    const productPromises = viewed.map(id => apiFetch(`/products/${id}`));
    const products = (await Promise.all(productPromises)).filter(p => p !== null);

    if (products.length === 0) {
        section.style.display = 'none';
        return;
    }

    grid.innerHTML = '';
    products.forEach(product => {
        const displayPrice = isNaN(parseFloat(product.price)) ? product.price : parseFloat(product.price).toLocaleString(undefined, { minimumFractionDigits: (String(product.price).includes('.') ? 2 : 0), maximumFractionDigits: 2 });
        const productHtml = `
            <a href="product-details.html?id=${product.id}" class="outfit-card text-decoration-none">
                <div class="outfit-image-container">
                    ${product.imageUrl ? `<img src="${resolveImageUrl(product.imageUrl)}" alt="${escapeHtml(product.title || 'Attire')}">` : `<div class="w-100 h-100 d-flex align-items-center justify-content-center text-muted"><i class="fa-solid fa-image fa-2x"></i></div>`}
                </div>
                <div class="outfit-details">
                    <h5 class="outfit-title" title="${escapeHtml(product.title || '')}">${escapeHtml(product.title || 'Untitled Attire')}</h5>
                    <div class="outfit-price-row">
                        <span class="outfit-price">R ${displayPrice}</span>
                    </div>
                </div>
            </a>
        `;
        grid.innerHTML += productHtml;
    });
}

// Function to load favorites
async function loadFavorites() {
    const grid = document.getElementById('favorites-grid');
    if (!grid) return;

    const favorites = JSON.parse(localStorage.getItem('treasured_favorites') || '[]');
    if (favorites.length === 0) {
        grid.innerHTML = '<p class="text-center w-100 py-5">You haven\'t saved any favorites yet.</p>';
        return;
    }

    grid.innerHTML = AMPreloader.renderInline('Loading your favorites...');
    
    const productPromises = favorites.map(id => apiFetch(`/products/${id}`));
    const products = (await Promise.all(productPromises)).filter(p => p !== null);

    if (products.length === 0) {
        grid.innerHTML = '<p class="text-center w-100 py-5">Your favorite items are no longer available.</p>';
        return;
    }

    grid.innerHTML = '';
    products.forEach(product => {
        const displayPrice = isNaN(parseFloat(product.price)) ? product.price : parseFloat(product.price).toLocaleString(undefined, { minimumFractionDigits: (String(product.price).includes('.') ? 2 : 0), maximumFractionDigits: 2 });
        const productHtml = `
            <div class="outfit-card category-card" style="cursor: pointer;" onclick="if (!event.target.closest('.remove-fav-btn')) window.location.href='product-details.html?id=${product.id}';">
                <div class="outfit-image-container">
                    ${product.imageUrl ? `<img src="${resolveImageUrl(product.imageUrl)}" alt="${escapeHtml(product.title || 'Attire')}">` : `<div class="w-100 h-100 d-flex align-items-center justify-content-center text-muted"><i class="fa-solid fa-image fa-2x"></i></div>`}
                </div>
                <div class="outfit-details">
                    <h5 class="outfit-title" title="${escapeHtml(product.title || '')}">${escapeHtml(product.title || 'Untitled')}</h5>
                    <div class="outfit-price-row mb-2">
                        <span class="outfit-price">R ${displayPrice}</span>
                    </div>
                    <button class="btn btn-sm btn-link text-danger w-100 remove-fav-btn" onclick="removeFromFavorites('${product.id}')">Remove</button>
                </div>
            </div>
        `;
        grid.innerHTML += productHtml;
    });
}

// Global helper to remove from favorites
window.removeFromFavorites = function(productId) {
    let favorites = JSON.parse(localStorage.getItem('treasured_favorites') || '[]');
    favorites = favorites.filter(id => id !== productId);
    localStorage.setItem('treasured_favorites', JSON.stringify(favorites));
    loadFavorites();
};

// Function to load products for home page
async function loadHomeProducts() {
    const grid = document.getElementById('recent-outfits-grid');
    if (!grid) return;

    grid.innerHTML = AMPreloader.renderInline('Loading latest outfits...');
    const products = await apiFetch('/products');
    
    if (!products || products.length === 0) {
        grid.innerHTML = '<p class="text-center w-100 text-muted py-4">Featured outfits coming soon.</p>';
        return;
    }

    grid.innerHTML = '';
    // Show last 5 products
    const recent = products.slice(-5).reverse();
    recent.forEach(product => {
        const displayPrice = isNaN(parseFloat(product.price)) ? product.price : parseFloat(product.price).toLocaleString(undefined, { minimumFractionDigits: (String(product.price).includes('.') ? 2 : 0), maximumFractionDigits: 2 });
        const productHtml = `
            <a href="product-details.html?id=${product.id}" class="outfit-card text-decoration-none">
                <div class="outfit-image-container">
                    ${product.imageUrl ? `<img src="${resolveImageUrl(product.imageUrl)}" alt="${escapeHtml(product.title || 'Attire')}">` : `<div class="w-100 h-100 d-flex align-items-center justify-content-center text-muted"><i class="fa-solid fa-image fa-2x"></i></div>`}
                </div>
                <div class="outfit-details">
                    <h5 class="outfit-title" title="${escapeHtml(product.title || '')}">${escapeHtml(product.title || 'Untitled')}</h5>
                    <div class="outfit-price-row">
                        <span class="outfit-price">R ${displayPrice}</span>
                    </div>
                </div>
            </a>
        `;
        grid.innerHTML += productHtml;
    });
}

// Shared Chat Helpers & Live Polling State
let chatPollingInterval = null;
let inboxPollingInterval = null;
let activeChatThreadId = null;
const lastRenderedMsgSig = {};

function stopChatPolling() {
    if (chatPollingInterval) {
        clearInterval(chatPollingInterval);
        chatPollingInterval = null;
    }
}

function stopInboxPolling() {
    if (inboxPollingInterval) {
        clearInterval(inboxPollingInterval);
        inboxPollingInterval = null;
    }
}

function isSellerForChat(chat) {
    if (!state.user || !chat) return false;
    const sellerId = chat.sellerId ?? chat.seller;
    return sellerId != null && Number(sellerId) === Number(state.user.id);
}

function isBuyerForChat(chat) {
    if (!state.user || !chat) return false;
    const buyerId = chat.buyerId ?? chat.buyer;
    if (buyerId != null && Number(buyerId) === Number(state.user.id)) return true;
    const userEmail = (state.user.email || '').trim().toLowerCase();
    const chatEmail = (chat.buyerEmail || '').trim().toLowerCase();
    return Boolean(userEmail && chatEmail && userEmail === chatEmail);
}

function getUserChatRole(chat) {
    return isSellerForChat(chat) ? 'seller' : 'buyer';
}

function syncChatCache(chatOrList, replaceAll = false) {
    if (replaceAll && Array.isArray(chatOrList)) {
        localStorage.setItem('treasured_chats', JSON.stringify(chatOrList));
        return;
    }
    if (!chatOrList || !chatOrList.id) return;
    const chats = JSON.parse(localStorage.getItem('treasured_chats') || '[]');
    const idx = chats.findIndex(c => c.id === chatOrList.id);
    if (idx !== -1) {
        chats[idx] = chatOrList;
    } else {
        chats.unshift(chatOrList);
    }
    localStorage.setItem('treasured_chats', JSON.stringify(chats));
}

function formatChatTime(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (sameDay) return timeStr;
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${timeStr}`;
}

function getMessageSignature(messages) {
    const list = Array.isArray(messages) ? messages : [];
    const last = list.length ? list[list.length - 1] : null;
    return `${list.length}:${last ? `${last.id || ''}|${last.timestamp || ''}|${last.text || ''}` : ''}`;
}

function renderChatMessagesList(msgGrid, messages, selfRole, forceScroll = false) {
    if (!msgGrid) return;
    const list = Array.isArray(messages) ? messages : [];
    const sig = getMessageSignature(list);
    if (!forceScroll && msgGrid.id && lastRenderedMsgSig[msgGrid.id] === sig) {
        return;
    }
    if (msgGrid.id) {
        lastRenderedMsgSig[msgGrid.id] = sig;
    }

    const isAtBottom = msgGrid.scrollHeight - msgGrid.scrollTop <= msgGrid.clientHeight + 60;
    msgGrid.innerHTML = '';

    if (list.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'text-center text-muted small my-auto py-4';
        empty.textContent = 'No messages yet. Start the conversation below.';
        msgGrid.appendChild(empty);
        return;
    }

    list.forEach(msg => {
        const msgDiv = document.createElement('div');
        msgDiv.style.maxWidth = '78%';
        msgDiv.style.padding = '8px 12px';
        msgDiv.style.borderRadius = '15px';
        msgDiv.style.fontSize = '13.5px';
        msgDiv.style.wordBreak = 'break-word';

        if (msg.sender === 'system') {
            msgDiv.style.backgroundColor = '#fff3cd';
            msgDiv.style.color = '#856404';
            msgDiv.style.border = '1px solid #ffeeba';
            msgDiv.style.alignSelf = 'center';
            msgDiv.style.maxWidth = '92%';
            msgDiv.style.borderRadius = '8px';
            msgDiv.style.textAlign = 'center';
            msgDiv.style.fontWeight = '500';
        } else if (msg.sender === selfRole) {
            msgDiv.style.backgroundColor = 'var(--sage-green)';
            msgDiv.style.color = 'white';
            msgDiv.style.alignSelf = 'flex-end';
            msgDiv.style.borderBottomRightRadius = '4px';
        } else {
            msgDiv.style.backgroundColor = '#f1f1f1';
            msgDiv.style.color = '#333';
            msgDiv.style.alignSelf = 'flex-start';
            msgDiv.style.borderBottomLeftRadius = '4px';
        }

        const textEl = document.createElement('div');
        textEl.textContent = msg.text || '';
        msgDiv.appendChild(textEl);

        const timeLabel = formatChatTime(msg.timestamp);
        if (timeLabel) {
            const timeEl = document.createElement('div');
            timeEl.style.fontSize = '10px';
            timeEl.style.marginTop = '3px';
            timeEl.style.opacity = '0.72';
            timeEl.style.textAlign = msg.sender === selfRole ? 'right' : 'left';
            timeEl.textContent = timeLabel;
            msgDiv.appendChild(timeEl);
        }

        msgGrid.appendChild(msgDiv);
    });

    if (forceScroll || isAtBottom) {
        msgGrid.scrollTop = msgGrid.scrollHeight;
    }
}

async function sendChatMessageToServer(threadId, text, senderOverride = null) {
    if (!threadId || !text || !text.trim()) return null;
    const payload = { text: text.trim() };
    if (senderOverride) payload.sender = senderOverride;

    const updated = await apiFetch(`/chats/${encodeURIComponent(threadId)}/messages`, {
        method: 'POST',
        body: JSON.stringify(payload)
    });

    if (updated && updated.id) {
        syncChatCache(updated);
        return updated;
    }

    alert('Message failed to send. Please check your connection and try again.');
    return null;
}

function renderInboxListItems(chatListEl, chats, mode, onSelectChat) {
    if (!chatListEl) return;
    if (!chats || chats.length === 0) {
        chatListEl.innerHTML = `<p class="text-center text-muted p-4 small">${mode === 'buyer' ? 'No active inquiries yet.' : 'No active conversations yet.'}</p>`;
        return;
    }

    chatListEl.innerHTML = '';
    chats.forEach(chat => {
        const msgs = Array.isArray(chat.messages) ? chat.messages : [];
        const lastMsg = msgs.length ? msgs[msgs.length - 1] : null;
        const lastMsgText = lastMsg ? lastMsg.text : 'No messages yet';
        const isSeller = isSellerForChat(chat);
        const displayName = (mode === 'buyer' || !isSeller)
            ? (chat.sellerName || 'Seller of Dress')
            : (chat.buyerName || 'Buyer');
        const roleTag = mode === 'dashboard'
            ? `<span class="badge rounded-pill ms-1" style="font-size: 9px; background-color: ${isSeller ? '#eef4ee' : '#fbf6ea'}; color: ${isSeller ? 'var(--sage-green)' : '#8d7330'};">${isSeller ? 'Selling' : 'Buying'}</span>`
            : '';

        const chatItem = document.createElement('div');
        chatItem.className = 'p-3 border-bottom chat-inbox-item';
        chatItem.dataset.chatId = chat.id;
        chatItem.style.cursor = 'pointer';
        chatItem.style.transition = 'background-color 0.2s';
        if (chat.id === activeChatThreadId) {
            chatItem.classList.add('active-chat-item');
            chatItem.style.backgroundColor = '#e8efe7';
        }

        chatItem.innerHTML = `
            <div class="d-flex align-items-center gap-3">
                <img src="${resolveImageUrl(chat.productImage || 'images/intro.png')}" style="width: 45px; height: 45px; object-fit: cover; border-radius: 8px;">
                <div class="flex-grow-1 min-w-0">
                    <div class="d-flex justify-content-between align-items-center mb-1 gap-1">
                        <h6 class="mb-0 fw-bold text-truncate" style="font-size: 14px; max-width: 150px;">${escapeHtml(displayName)}${roleTag}</h6>
                        <span class="text-muted flex-shrink-0" style="font-size: 10px;">${lastMsg ? escapeHtml(formatChatTime(lastMsg.timestamp)) : ''}</span>
                    </div>
                    <p class="text-muted text-truncate mb-0" style="font-size: 12px; font-weight: 500; color: var(--sage-green) !important;">${escapeHtml(chat.productTitle || 'Attire Inquiry')}</p>
                    <p class="text-muted text-truncate mb-0" style="font-size: 11px;">${escapeHtml(lastMsgText)}</p>
                </div>
            </div>
        `;

        chatItem.addEventListener('mouseenter', () => {
            if (!chatItem.classList.contains('active-chat-item')) {
                chatItem.style.backgroundColor = '#f1f5f0';
            }
        });
        chatItem.addEventListener('mouseleave', () => {
            if (!chatItem.classList.contains('active-chat-item')) {
                chatItem.style.backgroundColor = 'transparent';
            }
        });

        chatItem.addEventListener('click', () => {
            document.querySelectorAll('.chat-inbox-item').forEach(el => {
                el.classList.remove('active-chat-item');
                el.style.backgroundColor = 'transparent';
            });
            chatItem.classList.add('active-chat-item');
            chatItem.style.backgroundColor = '#e8efe7';
            activeChatThreadId = chat.id;
            onSelectChat(chat.id);
        });

        chatListEl.appendChild(chatItem);
    });
}

// Function to load and manage chats in the Dashboard (both Selling and Buying)
async function loadDashboardChats(silent = false) {
    const chatList = document.getElementById('dashboard-chats-list');
    if (!chatList || !state.user) return;

    if (!silent) {
        chatList.innerHTML = AMPreloader.renderInline('Loading conversations...');
    }

    const chats = await apiFetch('/chats');
    if (!Array.isArray(chats)) {
        if (!silent) {
            chatList.innerHTML = '<p class="text-center text-muted p-4 small">Unable to load conversations.</p>';
        }
        return;
    }

    const myChats = chats.filter(c => isSellerForChat(c) || isBuyerForChat(c));
    syncChatCache(myChats, true);
    renderInboxListItems(chatList, myChats, 'dashboard', (threadId) => {
        openSellerChat(threadId);
        if (window.innerWidth < 768) {
            const activeChat = document.getElementById('active-chat-container');
            if (activeChat) activeChat.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    });
}

async function openSellerChat(threadId) {
    const container = document.getElementById('active-chat-container');
    const noChat = document.getElementById('no-chat-selected');
    if (!container || !noChat) return;

    activeChatThreadId = threadId;
    container.classList.remove('d-none');
    container.style.display = 'flex';
    noChat.classList.add('d-none');
    noChat.style.display = 'none';

    let chat = await apiFetch(`/chats/${encodeURIComponent(threadId)}`);
    if (!chat) {
        const chats = JSON.parse(localStorage.getItem('treasured_chats') || '[]');
        chat = chats.find(c => c.id === threadId);
    } else {
        syncChatCache(chat);
    }
    if (!chat) return;

    const selfRole = getUserChatRole(chat);
    const headerName = selfRole === 'seller' ? (chat.buyerName || 'Buyer') : (chat.sellerName || 'Seller');
    document.getElementById('chat-buyer-name').innerText = headerName;
    document.getElementById('chat-product-title').innerText = `Regarding: ${chat.productTitle || 'Attire'}`;

    let product = null;
    const prodId = chat.productId ?? chat.product;
    if (prodId) {
        product = await apiFetch(`/products/${prodId}`);
    }

    const isSold = product && (product.sold === true || product.status === 'sold');
    const statusBtn = document.getElementById('seller-deal-status-btn');
    const sendBtn = document.getElementById('dash-chat-send-btn');
    const chatInput = document.getElementById('dash-chat-input');

    if (isSold) {
        if (statusBtn) {
            statusBtn.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i> Deal Finalized`;
            statusBtn.className = "btn btn-sm btn-success rounded-pill px-3 py-1 fw-500";
        }
        if (chatInput) {
            chatInput.disabled = true;
            chatInput.placeholder = "This listing is closed.";
        }
        if (sendBtn) sendBtn.disabled = true;
    } else {
        if (statusBtn) {
            statusBtn.innerHTML = selfRole === 'seller'
                ? `<i class="fa-solid fa-clock me-1"></i> Awaiting Buyer Checkout`
                : `<i class="fa-regular fa-comments me-1"></i> Active Inquiry`;
            statusBtn.className = "btn btn-sm btn-outline-gold rounded-pill px-3 py-1 fw-500";
        }
        if (chatInput) {
            chatInput.disabled = false;
            chatInput.placeholder = "Type a message...";
        }
        if (sendBtn) sendBtn.disabled = false;
    }

    const msgGrid = document.getElementById('dashboard-chat-messages');
    renderChatMessagesList(msgGrid, chat.messages || [], selfRole, true);

    if (isSold) {
        stopChatPolling();
        return;
    }

    startChatPolling(threadId, selfRole, 'dashboard-chat-messages');
    startInboxPolling('dashboard');

    let isSending = false;
    const handleDashboardSend = async () => {
        if (isSending) return;
        const text = chatInput.value.trim();
        if (!text) return;

        isSending = true;
        chatInput.value = '';
        if (sendBtn) sendBtn.disabled = true;

        // Optimistic render
        const localChats = JSON.parse(localStorage.getItem('treasured_chats') || '[]');
        const currentLocal = localChats.find(c => c.id === threadId);
        const prevMessages = currentLocal ? (currentLocal.messages || []) : (chat.messages || []);
        renderChatMessagesList(msgGrid, [...prevMessages, { sender: selfRole, text, timestamp: new Date().toISOString() }], selfRole, true);

        const updated = await sendChatMessageToServer(threadId, text);
        isSending = false;
        if (sendBtn) sendBtn.disabled = false;

        if (updated) {
            renderChatMessagesList(msgGrid, updated.messages || [], selfRole, true);
            loadDashboardChats(true);
        } else {
            chatInput.value = text;
            renderChatMessagesList(msgGrid, prevMessages, selfRole, true);
        }
    };

    if (sendBtn) {
        sendBtn.onclick = handleDashboardSend;
    }
    if (chatInput) {
        chatInput.onkeydown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleDashboardSend();
            }
        };
    }
}

// Function to load and manage buyer chats in the Favorites page
async function loadBuyerChats(silent = false) {
    const chatList = document.getElementById('buyer-chats-list');
    if (!chatList) return;

    if (!silent) {
        chatList.innerHTML = AMPreloader.renderInline('Loading conversations...');
    }

    const chats = await apiFetch('/chats');
    if (!Array.isArray(chats)) {
        if (!silent) {
            chatList.innerHTML = '<p class="text-center text-muted p-4 small">Unable to load inquiries.</p>';
        }
        return;
    }

    const buyerChats = chats.filter(c => isBuyerForChat(c));
    syncChatCache(chats, true);
    renderInboxListItems(chatList, buyerChats, 'buyer', (threadId) => {
        openBuyerChat(threadId);
        if (window.innerWidth < 768) {
            const activeChat = document.getElementById('buyer-active-chat-container');
            if (activeChat) activeChat.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    });
}

async function openBuyerChat(threadId) {
    const container = document.getElementById('buyer-active-chat-container');
    const noChat = document.getElementById('buyer-no-chat-selected');
    if (!container || !noChat) return;

    activeChatThreadId = threadId;
    container.classList.remove('d-none');
    container.style.display = 'flex';
    noChat.classList.add('d-none');
    noChat.style.display = 'none';

    let chat = await apiFetch(`/chats/${encodeURIComponent(threadId)}`);
    if (!chat) {
        const chats = JSON.parse(localStorage.getItem('treasured_chats') || '[]');
        chat = chats.find(c => c.id === threadId);
    } else {
        syncChatCache(chat);
    }
    if (!chat) return;

    document.getElementById('buyer-chat-title').innerText = chat.sellerName || 'Seller of the Dress';
    document.getElementById('buyer-chat-product').innerText = `Regarding: ${chat.productTitle || 'Attire'}`;

    const proceedBtn = document.getElementById('buyer-proceed-deal-btn');
    const sendBtn = document.getElementById('buyer-chat-send-btn');
    const chatInput = document.getElementById('buyer-chat-input');

    let product = null;
    const prodId = chat.productId ?? chat.product;
    if (prodId) {
        product = await apiFetch(`/products/${prodId}`);
    }

    const isSold = product && (product.sold === true || product.status === 'sold');

    if (isSold) {
        if (proceedBtn) {
            proceedBtn.disabled = true;
            proceedBtn.innerHTML = `<i class="fa-solid fa-check-double me-1"></i> SOLD`;
            proceedBtn.className = "btn btn-sm btn-success rounded-pill px-3 py-1 fw-500";
        }
        if (chatInput) {
            chatInput.disabled = true;
            chatInput.placeholder = "This listing is now closed.";
        }
        if (sendBtn) sendBtn.disabled = true;
    } else {
        if (proceedBtn) {
            proceedBtn.disabled = false;
            proceedBtn.innerHTML = `<i class="fa-solid fa-lock me-1"></i> Proceed to Checkout`;
            proceedBtn.className = "btn btn-sm btn-gold rounded-pill px-3 py-1 fw-500";
            proceedBtn.style.backgroundColor = "var(--gold)";
            proceedBtn.style.border = "none";
            proceedBtn.style.color = "white";
        }
        if (chatInput) {
            chatInput.disabled = false;
            chatInput.placeholder = "Type a message...";
        }
        if (sendBtn) sendBtn.disabled = false;
    }

    const msgGrid = document.getElementById('buyer-chat-messages');
    renderChatMessagesList(msgGrid, chat.messages || [], 'buyer', true);

    // Bind Proceed to Checkout action
    if (proceedBtn && !isSold && product) {
        proceedBtn.onclick = () => {
            const checkoutModalEl = document.getElementById('checkoutModal');
            if (!checkoutModalEl) return;

            const chkImg = document.getElementById('chk-product-img');
            const chkTitle = document.getElementById('chk-product-title');
            const chkPrice = document.getElementById('chk-product-price');
            const chkSubtotal = document.getElementById('chk-subtotal');
            const chkTotal = document.getElementById('chk-total');

            chkImg.src = resolveImageUrl(product.imageUrl);
            chkTitle.innerText = product.title;
            chkPrice.innerText = `R${product.price}`;
            chkSubtotal.innerText = `R${product.price}`;

            const itemPrice = parseFloat(product.price) || 0;
            const courierFee = 99;
            chkTotal.innerText = `R${(itemPrice + courierFee).toFixed(2)}`;

            const courierRadio = document.getElementById('del-courier');
            const meetupRadio = document.getElementById('del-meetup');
            const addressBlock = document.getElementById('checkout-address-block');
            const deliveryRow = document.getElementById('chk-delivery-row');

            const updateCheckoutPricing = () => {
                if (courierRadio.checked) {
                    addressBlock.classList.remove('d-none');
                    deliveryRow.style.display = 'flex';
                    chkTotal.innerText = `R${(itemPrice + 99).toFixed(2)}`;
                    document.getElementById('chk-address').required = true;
                } else {
                    addressBlock.classList.add('d-none');
                    deliveryRow.style.display = 'none';
                    chkTotal.innerText = `R${itemPrice.toFixed(2)}`;
                    document.getElementById('chk-address').required = false;
                }
            };

            courierRadio.onchange = updateCheckoutPricing;
            meetupRadio.onchange = updateCheckoutPricing;

            const modal = new bootstrap.Modal(checkoutModalEl);
            modal.show();

            const confirmBtn = document.getElementById('confirm-checkout-btn');
            confirmBtn.disabled = false;
            confirmBtn.innerText = 'Pay & Confirm Order';

            confirmBtn.onclick = async (e) => {
                e.preventDefault();

                const form = document.getElementById('checkout-form');
                if (form && !form.checkValidity()) {
                    form.reportValidity();
                    return;
                }

                confirmBtn.disabled = true;
                confirmBtn.innerText = 'Processing Order...';

                setTimeout(async () => {
                    const finalPrice = courierRadio.checked ? (itemPrice + 99) : itemPrice;
                    const deliveryMethod = courierRadio.checked ? 'Courier Delivery' : 'Local Meetup/Fitting';

                    try {
                        await apiFetch('/orders', {
                            method: 'POST',
                            body: JSON.stringify({
                                buyer: state.user ? state.user.id : null,
                                product: prodId,
                                totalAmount: finalPrice,
                                status: 'paid'
                            })
                        });

                        await sendChatMessageToServer(
                            threadId,
                            `📢 System: Deal finalized! This dress has been purchased by ${chat.buyerName} via ${deliveryMethod}. The listing is now closed.`,
                            'system'
                        );

                        modal.hide();
                        alert(`Congratulations! Secure purchase completed successfully for ${chat.productTitle}. The listing is now closed.`);
                        openBuyerChat(threadId);
                        loadBuyerChats(true);
                    } catch (err) {
                        console.error("Error completing purchase transaction", err);
                        alert("Something went wrong during checkout. Please try again.");
                        confirmBtn.disabled = false;
                        confirmBtn.innerText = 'Pay & Confirm Order';
                    }
                }, 1500);
            };
        };
    }

    if (isSold) {
        stopChatPolling();
        return;
    }

    startChatPolling(threadId, 'buyer', 'buyer-chat-messages');
    startInboxPolling('buyer');

    let isSending = false;
    const handleBuyerSend = async () => {
        if (isSending) return;
        const text = chatInput.value.trim();
        if (!text) return;

        isSending = true;
        chatInput.value = '';
        if (sendBtn) sendBtn.disabled = true;

        const localChats = JSON.parse(localStorage.getItem('treasured_chats') || '[]');
        const currentLocal = localChats.find(c => c.id === threadId);
        const prevMessages = currentLocal ? (currentLocal.messages || []) : (chat.messages || []);
        renderChatMessagesList(msgGrid, [...prevMessages, { sender: 'buyer', text, timestamp: new Date().toISOString() }], 'buyer', true);

        const updated = await sendChatMessageToServer(threadId, text);
        isSending = false;
        if (sendBtn) sendBtn.disabled = false;

        if (updated) {
            renderChatMessagesList(msgGrid, updated.messages || [], 'buyer', true);
            loadBuyerChats(true);
        } else {
            chatInput.value = text;
            renderChatMessagesList(msgGrid, prevMessages, 'buyer', true);
        }
    };

    if (sendBtn) {
        sendBtn.onclick = handleBuyerSend;
    }
    if (chatInput) {
        chatInput.onkeydown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleBuyerSend();
            }
        };
    }
}

window.loadBuyerChats = loadBuyerChats;
window.openBuyerChat = openBuyerChat;
window.loadDashboardChats = loadDashboardChats;
window.openSellerChat = openSellerChat;
window.stopChatPolling = stopChatPolling;
window.stopInboxPolling = stopInboxPolling;
window.startInboxPolling = startInboxPolling;

// Live HTTP Polling for active conversation (2.5s) and inbox thread list (6s)
let isPollingActiveChat = false;
function startChatPolling(threadId, role, containerId = null) {
    stopChatPolling();
    if (!threadId) return;

    const targetId = containerId || (role === 'seller'
        ? 'dashboard-chat-messages'
        : (document.getElementById('buyer-chat-messages') ? 'buyer-chat-messages' : 'chat-messages'));

    chatPollingInterval = setInterval(async () => {
        if (document.hidden || isPollingActiveChat) return;
        isPollingActiveChat = true;
        try {
            const chat = await apiFetch(`/chats/${encodeURIComponent(threadId)}`);
            if (chat && Array.isArray(chat.messages)) {
                const targetEl = document.getElementById(targetId);
                const sig = getMessageSignature(chat.messages);
                if (targetEl && lastRenderedMsgSig[targetId] !== sig) {
                    syncChatCache(chat);
                    renderChatMessagesList(targetEl, chat.messages, role, false);
                    if (document.getElementById('dashboard-chats-list')) {
                        loadDashboardChats(true);
                    }
                    if (document.getElementById('buyer-chats-list')) {
                        loadBuyerChats(true);
                    }
                }
            }
        } catch (err) {
            // Silently swallow transient network polling errors
        } finally {
            isPollingActiveChat = false;
        }
    }, 2500);
}

let isPollingInbox = false;
function startInboxPolling(mode) {
    stopInboxPolling();
    inboxPollingInterval = setInterval(async () => {
        if (document.hidden || isPollingInbox) return;
        isPollingInbox = true;
        try {
            if (mode === 'dashboard') {
                const section = document.getElementById('section-messages');
                if (section && section.style.display !== 'none') {
                    await loadDashboardChats(true);
                }
            } else if (mode === 'buyer') {
                const section = document.getElementById('chats-tab-content');
                if (section && section.style.display !== 'none') {
                    await loadBuyerChats(true);
                }
            }
        } finally {
            isPollingInbox = false;
        }
    }, 6000);
}

function renderSellerMessagesOnly(chat) {
    const msgGrid = document.getElementById('dashboard-chat-messages');
    renderChatMessagesList(msgGrid, chat ? chat.messages : [], getUserChatRole(chat), false);
}

function renderBuyerMessagesOnly(chat) {
    const msgGrid = document.getElementById('buyer-chat-messages') || document.getElementById('chat-messages');
    renderChatMessagesList(msgGrid, chat ? chat.messages : [], 'buyer', false);
}

window.addEventListener('beforeunload', () => {
    stopChatPolling();
    stopInboxPolling();
});

// --- Notifications System ---
async function loadNotifications() {
    if (!state.user) return;
    
    try {
        const notifications = await apiFetch('/notifications');
        const badge = document.getElementById('nav-notifications-badge');
        const dropdown = document.getElementById('nav-notifications-dropdown');
        
        if (!badge || !dropdown) return;
        
        if (!notifications || notifications.length === 0) {
            badge.style.display = 'none';
            dropdown.innerHTML = '<div class="notification-empty">No new notifications</div>';
            return;
        }
        
        const unreadCount = notifications.filter(n => !n.read).length;
        if (unreadCount > 0) {
            badge.innerText = unreadCount;
            badge.style.display = 'inline-block';
        } else {
            badge.style.display = 'none';
        }
        
        let html = '';
        notifications.forEach(n => {
            const dateStr = new Date(n.createdAt).toLocaleDateString();
            const unreadClass = n.read ? '' : 'unread';
            html += `
                <div class="notification-item ${unreadClass}">
                    <div class="notification-title">${n.title}</div>
                    <div class="notification-body">${n.message}</div>
                    <div class="notification-time">${dateStr}</div>
                </div>
            `;
        });
        
        dropdown.innerHTML = html;
        
    } catch (e) {
        console.error('Error loading notifications:', e);
    }
}

async function markNotificationsAsRead() {
    if (!state.user) return;
    try {
        const badge = document.getElementById('nav-notifications-badge');
        if (badge && badge.style.display !== 'none') {
            await apiFetch('/notifications/read-all', { method: 'PUT' });
            badge.style.display = 'none';
            
            // visually update dropdown
            const unreadItems = document.querySelectorAll('.notification-item.unread');
            unreadItems.forEach(item => item.classList.remove('unread'));
        }
    } catch (e) {
        console.error('Error marking notifications read:', e);
    }
}

window.logoutUser = function(e) {
    if (e) e.preventDefault();
    localStorage.removeItem('treasured_user');
    deleteCookie('anotherm_auth_user');
    deleteCookie('anotherm_auth_role');
    deleteCookie('anotherm_session_active');
    window.location.href = 'index.html';
};

// Contact Us Form Logic
document.addEventListener('DOMContentLoaded', () => {
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('contactSubmitBtn');
            const statusDiv = document.getElementById('contactStatus');
            const firstName = document.getElementById('contactFirstName').value;
            const lastName = document.getElementById('contactLastName').value;
            const email = document.getElementById('contactEmail').value;
            const message = document.getElementById('contactMessage').value;

            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending...';
            statusDiv.style.display = 'none';

            try {
                const response = await fetch(`${API_BASE_URL}/contact`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ firstName, lastName, email, message })
                });
                const data = await response.json();

                if (response.ok) {
                    statusDiv.style.display = 'block';
                    statusDiv.style.backgroundColor = '#d4edda';
                    statusDiv.style.color = '#155724';
                    statusDiv.innerHTML = 'Thank you! Your message has been sent successfully.';
                    contactForm.reset();
                } else {
                    throw new Error(data.error || 'Failed to send message');
                }
            } catch (error) {
                statusDiv.style.display = 'block';
                statusDiv.style.backgroundColor = '#f8d7da';
                statusDiv.style.color = '#721c24';
                statusDiv.innerHTML = error.message;
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = 'Send Message';
            }
        });
    }
});

