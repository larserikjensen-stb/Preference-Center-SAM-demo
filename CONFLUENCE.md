# Preference Center – Storebrand Asset Management (CloudPage)

> **Status:** Konseptdemo / Klar for review
> **Eier:** Marketing Operations
> **Plattform:** Salesforce Marketing Cloud (CloudPages)
> **Sist oppdatert:** 6. mai 2026
> **Kildekode:** `preference-center/cloudpage.html`

---

## 1. Formål

Preference Center lar mottakere av kommunikasjon fra **Storebrand Asset Management** selv styre:

- Hvilket **språk** de ønsker å motta innhold på
- Hvor **ofte** de ønsker å høre fra oss
- Hvilke **interesseområder** som er relevante
- Hvilke typer **arrangementer** de vil bli invitert til
- Mulighet for å **melde av all kommunikasjon** i ett klikk

Løsningen er bygget som en selvbetjent CloudPage i Salesforce Marketing Cloud, og lagrer valgene i en Data Extension som brukes til segmentering i Journey Builder og Email Studio.

---

## 2. Teknisk arkitektur

### 2.1 Komponenter

| Komponent | Type | Beskrivelse |
|---|---|---|
| `Preference_Center` CloudPage | Landing Page | Selve siden brukeren ser. Inneholder AMPscript + HTML/CSS i én fil. |
| `Preference_Center` Data Extension | Sendable DE | Lagrer valgene per abonnent. Brukes som kilde i Journeys. |
| Lenke fra epost | Personalization String | `%%=RedirectTo(CloudPagesURL(<assetId>, "sk", _subscriberkey))=%%` |

### 2.2 Dataflyt

```
[Email]  --(klikk på lenke ?sk=...)-->  [CloudPage GET]
                                              |
                                  LookupRows(Preference_Center, sk)
                                              |
                                       [Skjema vises (preutfylt)]
                                              |
                              <bruker submitter form>
                                              |
                                       [CloudPage POST]
                                              |
                              UpsertDE(Preference_Center, ...)
                                              |
                                  [Bekreftelse vises (oppsummering)]
```

### 2.3 Filstruktur i repo

```
preference-center/
├── index.html        # Lokal demo (statisk HTML+CSS+JS)
├── styles.css        # Felles styling for demo
├── script.js         # Klient-script for demo (kun visuelt)
└── cloudpage.html    # PRODUKSJONSFIL – AMPscript + HTML for CloudPage
```

---

## 3. Data Extension – `Preference_Center`

| Feltnavn | Datatype | Lengde | Primary Key | Nullable | Default | Beskrivelse |
|---|---|---|---|---|---|---|
| `SubscriberKey` | Text | 254 | ✅ | ❌ | – | Unik nøkkel per abonnent (matcher All Subscribers). |
| `Email` | EmailAddress | – | ❌ | ✅ | – | E-postadresse. |
| `Language` | Text | 50 | ❌ | ✅ | `Norsk` | Norsk / English / Svenska / Dansk |
| `Frequency` | Text | 50 | ❌ | ✅ | – | Ukentlig / Hver 14. dag / Månedlig / Kun viktige oppdateringer / Avmeldt |
| `Topics` | Text | 1000 | ❌ | ✅ | – | Semikolon-separert liste over valgte temaer. |
| `Events` | Text | 500 | ❌ | ✅ | – | Semikolon-separert liste over arrangementstyper. |
| `UnsubscribeAll` | Boolean | – | ❌ | ✅ | `false` | `true` hvis brukeren har meldt seg av all kommunikasjon. |
| `ModifiedDate` | Date | – | ❌ | ✅ | `Current Date` | Settes ved hver lagring. |

> **Tips:** Marker DE-en som **Sendable** med `SubscriberKey` som relasjon til All Subscribers, slik at den kan brukes som send-source i Journeys.

---

## 4. Innhold på siden

### 4.1 Header
- Logo (stilisert Storebrand-symbol, inline SVG)
- Brand-navn: **Storebrand** + undertittel **Asset Management**

### 4.2 Intro
- Eyebrow: *"Preference Center"*
- H1: **Tilpass kommunikasjonen du ønsker å motta**
- Ingress med kort forklaring

### 4.3 Skjemaseksjoner

| # | Seksjon | Type | Verdier |
|---|---|---|---|
| 1 | Språk | `<select>` | Norsk, English, Svenska, Dansk |
| 2 | Frekvens | Radio cards | Ukentlig, Hver 14. dag, Månedlig, Kun viktige oppdateringer |
| 3 | Interesseområder | Checkbox cards | Markedsoppdateringer, Makroøkonomi, ESG og bærekraft, Rente- og kredittmarked, Aksjemarked, Alternative investeringer, Fondsnyheter, CIO / ekspertkommentarer |
| 4 | Arrangementer | Checkbox cards | Webinarer, Fysiske konferanser, Eksklusive investorseminarer |
| 5 | Personvern | Tekstblokk | Lenke til personvernerklæring |

### 4.4 CTA
- **Primær:** *"Lagre preferanser"* → `action=save`
- **Sekundær (lenke-stil):** *"Meld av all kommunikasjon"* → `action=unsubscribe`

### 4.5 Bekreftelse (POST-back)
- Successful state: oppsummering av valg som "tags"
- Unsubscribe state: bekreftelse på avmelding
- Lenke for å redigere preferanser igjen

---

## 5. Visuell profil (design tokens)

CSS-variabler i `:root` styrer hele uttrykket. Alle farger er hentet fra Storebrands visuelle profil.

| Token | Verdi | Bruk |
|---|---|---|
| `--color-primary` | `#3D0F0A` | Mørk burgunder – knapper, overskrifter, primær |
| `--color-primary-dark` | `#2A0905` | Hover på primær |
| `--color-primary-soft` | `#F6E9E5` | Bakgrunn for valgte option-cards og tags |
| `--color-accent` | `#D85C44` | Korall – logo, aksent |
| `--color-bg` | `#FAF6F4` | Sidebakgrunn (varm off-white) |
| `--color-surface` | `#FFFFFF` | Cards |
| `--color-border` | `#ECE0DC` | Diskrete kantlinjer |
| `--color-text` | `#2A0905` | Brødtekst |
| `--color-text-muted` | `#6B5550` | Sekundær tekst |
| `--radius-lg` | `16px` | Cards |
| `--radius-md` | `10px` | Knapper, inputs |

---

## 6. AMPscript-logikk

### 6.1 Identifisering av abonnent

```ampscript
SET @subscriberKey = RequestParameter("sk")
IF EMPTY(@subscriberKey) THEN
    SET @subscriberKey = RequestParameter("SubscriberKey")
ENDIF
IF EMPTY(@subscriberKey) THEN
    SET @subscriberKey = _subscriberkey
ENDIF
```

### 6.2 Lagring (POST)

```ampscript
UpsertDE(@deName, 1,
    "SubscriberKey", @subscriberKey,
    "Email", @email,
    "Language", @language,
    "Frequency", @frequency,
    "Topics", @topics,
    "Events", @events,
    "UnsubscribeAll", @unsubAll,
    "ModifiedDate", Now()
)
```

### 6.3 Forhåndsutfylling (GET)

```ampscript
SET @prefRows = LookupRows(@deName, "SubscriberKey", @subscriberKey)
IF RowCount(@prefRows) > 0 THEN
    SET @prefRow = Row(@prefRows, 1)
    SET @curLanguage  = Field(@prefRow, "Language")
    ...
ENDIF
```

### 6.4 Pre-selected checkboxes

For å nøyaktig matche en verdi i en semikolon-separert liste brukes padding-pattern:

```ampscript
SET @topicsCheck = Concat(";", @curTopics, ";")
```

```html
<input type="checkbox" name="topics" value="Aksjemarked"
    %%[ IF IndexOf(@topicsCheck, ";Aksjemarked;") > 0 THEN ]%%checked%%[ ENDIF ]%% />
```

> ⚠️ Uten padding ville `IndexOf` på `"Aksjemarked"` også matche `"Aksjemarked Norden"` etc. Padding garanterer eksakt match.

### 6.5 Rendring av tags i bekreftelsen

```ampscript
SET @parts = BuildRowsetFromString(@topics, ";")
FOR @i = 1 TO RowCount(@parts) DO
    SET @item = Field(Row(@parts, @i), 1)
    /* render <span class="tag"> */
NEXT @i
```

---

## 7. Deploy-guide (steg for steg)

### Steg 1 – Opprett Data Extension
1. Gå til **Email Studio → Subscribers → Data Extensions**
2. Velg **Create**, type **Standard Data Extension**
3. Sett navn `Preference_Center`, marker som **Is Sendable** med relasjon `SubscriberKey ↔ Subscriber Key`
4. Legg til feltene fra tabellen i seksjon 3
5. Lagre

### Steg 2 – Opprett CloudPage
1. **Web Studio → CloudPages → [collection]**
2. **Create → Landing Page**
3. Navn: `Preference Center` | Type: **Code-based content**
4. Velg **HTML Layout**
5. Lim inn HELE innholdet fra `cloudpage.html` i kode-editoren
6. Verifiser at AMPscript-blokken på toppen er intakt
7. **Schedule → Publish**

### Steg 3 – Hent Asset ID til CloudPage
- Etter publisering, finn **Asset ID** i URL-en eller i CloudPage-detaljer
- Notér den (brukes i email-lenker)

### Steg 4 – Lenke fra epost
Bruk i HTML/CTA-blokk:

```ampscript
%%=RedirectTo(CloudPagesURL(<ASSET_ID>, "sk", _subscriberkey))=%%
```

Eksempel CTA-knapp:
```html
<a href="%%=RedirectTo(CloudPagesURL(12345, "sk", _subscriberkey))=%%">
    Oppdater preferanser
</a>
```

### Steg 5 – Test
1. Send testepost til deg selv
2. Klikk lenken → CloudPage skal åpne
3. Verifiser at skjema er forhåndsutfylt hvis du tidligere har lagret
4. Endre valg → klikk **Lagre preferanser**
5. Sjekk at raden i `Preference_Center` DE er oppdatert

---

## 8. Bruk i Journey Builder

### 8.1 Segmentering basert på preferanser

Eksempel SQL Query (Automation Studio) – hent alle som har valgt `ESG og bærekraft` med ukentlig frekvens:

```sql
SELECT SubscriberKey, Email, Language
FROM   [Preference_Center]
WHERE  Frequency = 'Ukentlig'
  AND  Topics LIKE '%ESG og bærekraft%'
  AND  UnsubscribeAll = 0
```

### 8.2 Decision Split eksempel

| Path | Kriterium |
|---|---|
| Ukentlig | `Preference_Center.Frequency == "Ukentlig"` |
| Månedlig | `Preference_Center.Frequency == "Månedlig"` |
| Default | Alle andre |

### 8.3 Språkbasert innhold i epost

```ampscript
%%[ VAR @lang
    SET @lang = Lookup("Preference_Center", "Language", "SubscriberKey", _subscriberkey)
]%%
%%[ IF @lang == "English" THEN ]%%
    Hello,
%%[ ELSEIF @lang == "Svenska" THEN ]%%
    Hej,
%%[ ELSE ]%%
    Hei,
%%[ ENDIF ]%%
```

---

## 9. Tilgjengelighet (WCAG 2.1 AA)

| Krav | Implementert |
|---|---|
| Semantisk HTML (`<header>`, `<main>`, `<fieldset>`, `<legend>`) | ✅ |
| Synlige labels på alle skjemafelter | ✅ |
| `aria-live="polite"` på bekreftelsen | ✅ |
| Synlige fokus-states (`:focus-visible` med box-shadow) | ✅ |
| Tilstrekkelig fargekontrast (primær på hvit ≥ 12:1) | ✅ |
| Støtte for `prefers-reduced-motion` | ✅ |
| Tastaturnavigasjon (alle CTA er knapper / lenker) | ✅ |

---

## 10. Sikkerhet og personvern

- **Ingen følsomme data eksponeres i URL** utover `SubscriberKey` (som ikke i seg selv er PII)
- All `RequestParameter`-input som rendres ut bruker `v()` som auto-encoder for HTML-kontekst
- `UpsertDE` er parameterized – ingen SQL injection-risiko
- DE-en er ikke `Public` – kun tilgjengelig via Marketing Cloud
- GDPR: bruker kan når som helst melde seg av via `action=unsubscribe`
- Lenke til personvernerklæring (`#` i demo, må byttes med ekte URL i prod)

---

## 11. Vedlikehold

### Legge til ny topic
1. Åpne `cloudpage.html`
2. Kopier en eksisterende `<label class="option-card">`-blokk i Topics-seksjonen
3. Endre `value="..."` og tekstene
4. Republish CloudPage
5. Verifiser at `Topics`-feltet i DE har nok lengde (default 1000 char)

### Endre språkliste
- Oppdater `<option>`-elementene i Language-seksjonen
- Oppdater eventuell ELSEIF-logikk i e-post-templates

### Endre branding
- Alle farger styres av CSS-variabler i `:root`
- Logo er inline SVG i `.brand-mark` – bytt ut med Storebrands offisielle SVG ved go-live

---

## 12. Kjente begrensninger / TODO før produksjon

- [ ] Bytt inline SVG-logo med offisiell Storebrand-logo (SVG eller Content Builder asset)
- [ ] Oppdater `href="#"` på personvernlenken til reell URL
- [ ] Sett opp **Throttle/Rate-limit** på CloudPage hvis åpen for ikke-autentiserte
- [ ] Vurder `EncryptedSubscriberKey` i lenken for ekstra sikkerhet
- [ ] Lokalisering av selve UI-tekstene basert på `Language`-valget (i dag vises alt på norsk uavhengig)
- [ ] Etablere `Preference_History` DE for audit-logg (insert ved hver endring)

---

## 13. Referanser

- [Salesforce: AMPscript Reference](https://developer.salesforce.com/docs/marketing/marketing-cloud/guide/ampscript-reference.html)
- [Salesforce: CloudPages Best Practices](https://help.salesforce.com/s/articleView?id=sf.mc_cp_best_practices.htm)
- [Storebrand Brand Guidelines (intern)](#)
- Repo: `preference-center/cloudpage.html`
