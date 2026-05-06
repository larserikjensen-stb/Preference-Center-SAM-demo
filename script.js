/* =========================================================
   Storebrand Asset Management – Preference Center
   Demo-skript: håndterer lagring, oppsummering og avmelding.
   Ingen backend – kun visuell konseptdemo.
   ========================================================= */

(function () {
    'use strict';

    // --- Element-referanser ---
    const form = document.getElementById('preference-form');
    const confirmation = document.getElementById('confirmation');
    const summaryEl = document.getElementById('summary');
    const editAgainBtn = document.getElementById('edit-again');
    const unsubscribeBtn = document.getElementById('unsubscribe-all');
    const yearEl = document.getElementById('year');

    // Sett dynamisk år i footer
    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }

    /**
     * Samler verdiene fra skjemaet til ett objekt.
     */
    function collectPreferences() {
        const data = new FormData(form);

        // Hent alle valgte topics og events (multiple checkboxes)
        const topics = data.getAll('topics');
        const events = data.getAll('events');

        return {
            language: data.get('language') || 'Ikke valgt',
            frequency: data.get('frequency') || 'Ikke valgt',
            topics: topics,
            events: events
        };
    }

    /**
     * Lager en HTML-streng for en liste av valg som "tags".
     */
    function renderTags(values) {
        if (!values || values.length === 0) {
            return '<span class="empty">Ingen valgt</span>';
        }
        return (
            '<span class="tags">' +
            values
                .map(function (v) {
                    return '<span class="tag">' + escapeHtml(v) + '</span>';
                })
                .join('') +
            '</span>'
        );
    }

    /**
     * Enkel HTML-escape for å unngå at brukerinput rendres som markup.
     */
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * Bygger oppsummerings-DL og viser bekreftelses-seksjonen.
     */
    function showConfirmation(prefs) {
        summaryEl.innerHTML =
            '<dt>Språk</dt><dd>' + escapeHtml(prefs.language) + '</dd>' +
            '<dt>Frekvens</dt><dd>' + escapeHtml(prefs.frequency) + '</dd>' +
            '<dt>Interesseområder</dt><dd>' + renderTags(prefs.topics) + '</dd>' +
            '<dt>Arrangementer</dt><dd>' + renderTags(prefs.events) + '</dd>';

        confirmation.hidden = false;

        // Skjul skjema for tydelig fokus på bekreftelsen
        form.setAttribute('aria-hidden', 'true');
        form.style.display = 'none';

        // Scroll og flytt fokus for tilgjengelighet
        confirmation.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const heading = confirmation.querySelector('h2');
        if (heading) {
            heading.setAttribute('tabindex', '-1');
            heading.focus({ preventScroll: true });
        }
    }

    /**
     * Tilbakestiller visningen til redigeringsmodus.
     */
    function showForm() {
        confirmation.hidden = true;
        form.removeAttribute('aria-hidden');
        form.style.display = '';
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // --- Event: Lagre preferanser ---
    form.addEventListener('submit', function (event) {
        event.preventDefault();
        const prefs = collectPreferences();
        showConfirmation(prefs);
    });

    // --- Event: Endre preferanser igjen ---
    editAgainBtn.addEventListener('click', showForm);

    // --- Event: Meld av all kommunikasjon ---
    unsubscribeBtn.addEventListener('click', function () {
        // Nullstill skjemaet visuelt
        form.reset();

        // Avhuk alle radio (reset velger default checked, men vi vil tomme valg)
        form.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach(function (el) {
            el.checked = false;
        });

        // Vis bekreftelse med "avmeldt"-status
        const prefs = {
            language: '—',
            frequency: 'Avmeldt – ingen kommunikasjon',
            topics: [],
            events: []
        };
        showConfirmation(prefs);
    });
})();
