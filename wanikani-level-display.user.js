// ==UserScript==
// @name         WaniKani Dashboard Level Display
// @namespace    https://github.com/tobiasgbg/wanikani-level-display
// @version      1.3.0
// @description  Displays your current WaniKani level in the top-right navigation bar across WaniKani using WaniKani Open Framework (WKOF).
// @author       tobiasgbg
// @license      MIT
// @homepageURL  https://github.com/tobiasgbg/wanikani-level-display
// @supportURL   https://github.com/tobiasgbg/wanikani-level-display/issues
// @match        https://www.wanikani.com/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    const SCRIPT_NAME = 'WaniKani Dashboard Level Display';
    const WIDGET_ID = 'wk-level-display-badge';
    const STYLE_ID = 'wk-level-display-style';
    const DARK_MODE_TOGGLE_ID = 'wk-dark-mode-toggle';

    // Ensure WaniKani Open Framework (WKOF) is installed
    if (!window.wkof) {
        if (
            confirm(
                `${SCRIPT_NAME} requires WaniKani Open Framework (WKOF).\n` +
                    'Do you want to open the WKOF installation guide?'
            )
        ) {
            window.location.href =
                'https://community.wanikani.com/t/installing-wanikani-open-framework/28549';
        }
        return;
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            #${WIDGET_ID} {
                display: inline-flex;
                align-items: center;
                align-self: center;
                list-style: none;
                margin: 0 8px 0 0;
                padding: 0;
            }

            #${WIDGET_ID} .wk-level-display__pill {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 6px 12px;
                border-radius: 999px;
                font-size: 16px;
                font-weight: 700;
                line-height: 1.2;
                white-space: nowrap;
                text-decoration: none;
                cursor: pointer;
                background: var(--color-wk-panel-background, rgba(0, 0, 0, 0.06));
                color: var(--color-text, #333333);
                border: 1px solid var(--color-wk-panel-border, rgba(0, 0, 0, 0.12));
                transition: filter 0.15s ease, border-color 0.15s ease;
            }

            #${WIDGET_ID} .wk-level-display__pill:hover,
            #${WIDGET_ID} .wk-level-display__pill:focus-visible {
                text-decoration: none;
                color: var(--color-text, #333333);
                border-color: var(--color-pink, #ff00aa);
                filter: brightness(0.96);
            }

            #${WIDGET_ID} .wk-level-display__num {
                color: var(--color-pink, #ff00aa);
            }
        `;
        document.head.appendChild(style);
    }

    async function getUserLevel() {
        // WKOF's Apiv2 module automatically populates wkof.user
        if (window.wkof.user && typeof window.wkof.user.level === 'number') {
            return window.wkof.user.level;
        }

        // Fallback: fetch the /user endpoint directly via WKOF Apiv2
        const userData = await window.wkof.Apiv2.get_endpoint('user');
        const level = userData?.level ?? userData?.data?.level;
        if (typeof level !== 'number') {
            throw new Error('Could not read user level from WKOF Apiv2.');
        }
        return level;
    }

    function isVisible(el) {
        return Boolean(el && el.isConnected && el.getClientRects().length > 0);
    }

    function findFirstVisible(selector, transform) {
        const nodes = document.querySelectorAll(selector);
        for (const node of nodes) {
            const target = transform ? transform(node) : node;
            if (isVisible(target)) return target;
        }
        return null;
    }

    function findInsertAnchor() {
        // Prefer sitting directly to the left of WaniKani Dark Mode toggle when present
        const darkModeToggle = document.getElementById(DARK_MODE_TOGGLE_ID);
        if (isVisible(darkModeToggle) && darkModeToggle.closest('header, .global-header')) {
            return darkModeToggle;
        }

        // Otherwise locate the visible account section (avatar) in the top navigation bar (.sitemap)
        const accountFromBtn = findFirstVisible(
            '.sitemap__section-header--account',
            (el) => el.closest('.sitemap__section, li') || el
        );
        if (accountFromBtn) return accountFromBtn;

        const accountSection = findFirstVisible('.sitemap__section--account');
        if (accountSection) return accountSection;

        const avatarEl = findFirstVisible(
            'header .sitemap__avatar, header .user-avatar, .global-header .sitemap__avatar',
            (el) => el.closest('.sitemap__section, li, button, a') || el
        );
        if (avatarEl) return avatarEl;

        const lastSitemapItem = findFirstVisible(
            '.global-header ul.sitemap > li:last-child, header ul.sitemap > li:last-child'
        );
        if (lastSitemapItem) return lastSitemapItem;

        return null;
    }

    function waitForInsertAnchor(timeoutMs = 2500) {
        const existing = findInsertAnchor();
        if (existing) return Promise.resolve(existing);
        if (!document.body) return Promise.resolve(null);

        return new Promise((resolve) => {
            const observer = new MutationObserver(() => {
                const anchor = findInsertAnchor();
                if (anchor) {
                    observer.disconnect();
                    clearTimeout(timer);
                    resolve(anchor);
                }
            });

            const timer = setTimeout(() => {
                observer.disconnect();
                resolve(null);
            }, timeoutMs);

            observer.observe(document.body, { childList: true, subtree: true });
        });
    }

    function createOrUpdateBadge(anchor, level) {
        let badge = document.getElementById(WIDGET_ID);

        if (badge && !isVisible(badge)) {
            badge.remove();
            badge = null;
        }

        if (!badge) {
            // Use <li> when the parent is a list (<ul class="sitemap">), otherwise <div>
            const parentTag = anchor.parentElement?.tagName;
            const tagName = parentTag === 'UL' || parentTag === 'OL' ? 'li' : 'div';

            badge = document.createElement(tagName);
            badge.id = WIDGET_ID;
            if (tagName === 'li') {
                badge.className = 'sitemap__section wk-level-display';
            }

            const pill = document.createElement('a');
            pill.className = 'wk-level-display__pill';
            pill.href = `/level/${level}`;
            pill.setAttribute('aria-label', `Current WaniKani level: ${level}`);

            const label = document.createElement('span');
            label.textContent = 'Level';

            const num = document.createElement('span');
            num.className = 'wk-level-display__num';

            pill.append(label, num);
            badge.append(pill);

            anchor.before(badge);
        }

        const numEl = badge.querySelector('.wk-level-display__num');
        const pillEl = badge.querySelector('.wk-level-display__pill');
        if (numEl) {
            numEl.textContent = String(level);
        }
        if (pillEl) {
            pillEl.href = `/level/${level}`;
            pillEl.setAttribute('aria-label', `Current WaniKani level: ${level}`);
            pillEl.title = `Go to Level ${level}`;
        }
    }

    async function renderLevel() {
        try {
            injectStyles();
            const [level, anchor] = await Promise.all([
                getUserLevel(),
                waitForInsertAnchor(),
            ]);

            if (!anchor) return;
            const currentAnchor = findInsertAnchor() || anchor;
            createOrUpdateBadge(currentAnchor, level);
        } catch (err) {
            console.error(`[${SCRIPT_NAME}]`, err);
        }
    }

    function initPage() {
        window.wkof.include('Apiv2');
        window.wkof.ready('Apiv2').then(renderLevel);
    }

    // Use WKOF's built-in Turbo support (wkof.on_pageload) when available,
    // falling back to turbo:load for older versions of WKOF.
    if (typeof window.wkof.on_pageload === 'function') {
        window.wkof.on_pageload(/.*/, initPage);
    } else {
        document.addEventListener('turbo:load', initPage);
        initPage();
    }
})();
