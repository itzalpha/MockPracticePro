/* ============================================================
   QuizMaster — Hub Logic
   Reads catalog.json and renders: Subjects → Years → Quiz link
   ============================================================ */

(function () {
    'use strict';

    let catalog = null;

    async function loadCatalog() {
        try {
            const r = await fetch('catalog.json');
            if (!r.ok) return null;
            return await r.json();
        } catch (e) {
            console.error('Could not load catalog.json', e);
            return null;
        }
    }

    function el(id) { return document.getElementById(id); }

    function renderSubjects() {
        const wrap = el('hubBody');
        el('hubSubtitle').textContent = 'Choose a Subject';
        el('hubBackBtn').classList.add('hidden');

        if (!catalog || !catalog.subjects || catalog.subjects.length === 0) {
            wrap.innerHTML = `<div class="hub-empty">No subjects found. Add entries to catalog.json.</div>`;
            return;
        }

        wrap.innerHTML = '';
        const list = document.createElement('div');
        list.className = 'hub-list';

        catalog.subjects.forEach(subject => {
            const count = (subject.years || []).length;
            const card = document.createElement('div');
            card.className = 'hub-card';
            card.innerHTML = `
                <div class="hub-card-main">
                    <span class="hub-card-title">${subject.name}</span>
                    <span class="hub-card-sub">${count} year${count === 1 ? '' : 's'} available</span>
                </div>
                <span class="hub-card-arrow">→</span>
            `;
            card.addEventListener('click', () => renderYears(subject));
            list.appendChild(card);
        });

        wrap.appendChild(list);
    }

    function renderYears(subject) {
        const wrap = el('hubBody');
        el('hubSubtitle').textContent = subject.name;
        el('hubBackBtn').classList.remove('hidden');

        wrap.innerHTML = '';

        if (!subject.years || subject.years.length === 0) {
            wrap.innerHTML = `<div class="hub-empty">No years added yet for ${subject.name}.</div>`;
            return;
        }

        const list = document.createElement('div');
        list.className = 'hub-list';

        // Sort years, most recent first
        const sortedYears = [...subject.years].sort((a, b) => b.year - a.year);

        sortedYears.forEach(y => {
            const link = document.createElement('a');
            link.className = 'hub-card';
            link.href = y.path;
            link.innerHTML = `
                <div class="hub-card-main">
                    <span class="hub-card-title">${y.year}</span>
                    <span class="hub-card-sub">${subject.name} Past Questions</span>
                </div>
                <span class="hub-card-arrow">→</span>
            `;
            list.appendChild(link);
        });

        wrap.appendChild(list);
    }

    async function init() {
        catalog = await loadCatalog();
        renderSubjects();

        el('hubBackBtn').addEventListener('click', renderSubjects);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
