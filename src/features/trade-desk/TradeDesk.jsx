'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import logo from '@/assets/logohmv.webp';
import Image from '@/lib/image';
import { QueryProvider } from '@/components/common/QueryProvider';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { segmentOfPage } from '@/i18n/routes';
import { VOLUME_UNITS, productById, recognizeProduct, segmentOf, unitsFor } from './rules';
import { track } from '@/lib/analytics';
import { contactChannels } from '@/lib/inquiry';
import { createInquiryMailto, hasEmailDraft } from '@/features/inquiries/inquiry';
import { MESSAGING_FIELDS, NO_MESSAGING, messagingLine, remainingErrors } from '@/features/inquiries/messaging';
import { useInquiryMutation } from '@/features/inquiries/useInquiryMutation';
import { emptyBrief, fieldId, routeOf, stageOf, summarize, toInquiry } from './brief';
import { contactErrors, validateInquiry } from './validation';
import { withKey } from './submission';
import { detectLanguage } from './language';
import { deskCopy } from './copy';
import { visitContext } from './visit';
import { followUpChannels } from './channels';
import {
  ContactForm, DestinationComposer, ProductComposer, RequirementPanel, RouteAction, SentCard, SourcingComposer, Thread, VolumeComposer,
} from './DeskChat';

// HMV Trade Desk: an inbound B2B sales conversation. HMV asks three things, product, destination and volume, then
// routes the buyer: a ready requirement to HMV Sales for quotation, one still being explored to HMV Customer Service.
// A product outside the catalogue is a sourcing request: the buyer describes it and chooses its product group, gives the
// destination (the volume may be skipped), and HMV's commercial team reviews it by hand (never a quotation route).
// Contact details are asked last, inline, and the inquiry goes to POST /api/inquiry, never to analytics. Deterministic:
// no generated text. Loaded and mounted by TradeDeskHost on the first openTradeDesk(); each call arrives as a new
// `request`.

// The contact card's fields in screen order: the first one with an error is focused.
const CONTACT_ORDER = ['contact.company', 'contact.name', 'contact.email', 'contact.phone', ...MESSAGING_FIELDS, 'consent.contact'];
const LANGUAGES = [['en', 'EN', 'English'], ['vi', 'VI', 'Tiếng Việt']];
const emptyContact = () => ({ company: '', email: '', name: '', phone: '' });

/**
 * Whether an open request starts a new conversation: after a sent inquiry, once the buyer has seen it; for a sourcing request,
 * unless one is already under way; otherwise for a known product with a requirement of its own (destination or volume),
 * another segment's page, or another product.
 */
function startsFresh({ request, reference, acknowledged, sourcingMode, brief, segment }) {
  if (reference) return acknowledged;
  if (request.mode === 'sourcing') return !(sourcingMode && !brief.product);
  const opened = segmentOf(request.segment);
  const carried = Boolean(request.destination || request.volume);
  // Another buyer segment's page asks its own question in its own units: a new conversation.
  const elsewhere = Boolean(opened) && opened !== segment;
  const product = request.product ?? null;
  return Boolean(productById(product)) && (carried || elsewhere || product !== brief.product);
}

/** What analytics may know of the brief: the catalogue product, or a sourcing request's category (never its description). */
const factsOf = brief => (brief.sourcing ? { product: 'non-catalog', category: brief.sourcing.category } : { product: brief.product ?? undefined });

/**
 * Where the send of the conversation on screen stands. The last one sent (`inquiry`, the mutation) is this conversation's while it
 * has the key of its `submission`; a new conversation has none.
 */
function progressOf(inquiry, submission, failure) {
  const own = submission !== null && inquiry.variables?.idempotencyKey === submission.key;
  const sending = own && inquiry.isPending;
  return { sending, reference: (own && inquiry.data?.reference) || '', status: sending ? 'sending' : (failure ?? 'idle') };
}

/**
 * @param {{ lang: 'en' | 'vi', request: { product?: string, destination?: string, volume?: { amount: string, unit: string }, source?: string } }} props
 * `lang`: the site's language; `request`: the open request (open.js)
 */
export function TradeDesk(props) {
  return (
    <QueryProvider>
      <Desk {...props} />
    </QueryProvider>
  );
}

function Desk({ lang: siteLang, request }) {
  const uid = useId().replaceAll(':', '');
  const [open, setOpen] = useState(false);
  // The desk's language: the buyer's own choice (EN | VI) stands until they change it; otherwise the language their
  // messages are written in; otherwise the site's.
  const [chosenLang, setChosenLang] = useState(/** @type {'en' | 'vi' | null} */ (null));
  const [writtenLang, setWrittenLang] = useState(/** @type {'en' | 'vi' | null} */ (null));
  const lang = chosenLang ?? writtenLang ?? siteLang;
  const t = deskCopy[lang];
  const [brief, setBrief] = useState(() => emptyBrief());
  // The buyer segment of the page the desk was opened on (golden passion fruit's pages): it words the volume question and
  // chooses the units. Not part of the inquiry: HMV reads the segment from the page it was sent from.
  const [segment, setSegment] = useState(/** @type {string | undefined} */ (undefined));
  // The page a segment's conversation started on: for golden passion fruit it is the inquiry's source page however the buyer
  // moves on, so HMV reads the segment the conversation was had in. Set and cleared together with `segment`, always from the
  // page the conversation starts on: a segment is never kept from an earlier page.
  const [startedOn, setStartedOn] = useState(/** @type {string | undefined} */ (undefined));
  // Opened with the product known (a product page): the conversation starts at the destination.
  const [preselected, setPreselected] = useState(false);
  // What the buyer typed for a product that named none (or several) of HMV's.
  const [unclear, setUnclear] = useState(/** @type {string[]} */ ([]));
  const [exploring, setExploring] = useState(false);
  // The buyer chose to describe a product outside the catalogue (a sourcing request).
  const [sourcingMode, setSourcingMode] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [contact, setContact] = useState(emptyContact);
  const [messaging, setMessaging] = useState(NO_MESSAGING);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [failure, setFailure] = useState(/** @type {'failed' | 'unconfirmed' | null} */ (null));
  const [fieldErrors, setFieldErrors] = useState(/** @type {string[]} */ ([]));
  // Whether the buyer has seen the accepted result: it is kept, and shown on the next open, until they have.
  const [acknowledged, setAcknowledged] = useState(false);
  // Counts the conversations of this desk: a response to an earlier one never changes the current one.
  const [generation, setGeneration] = useState(0);
  // The last submission of this conversation: its content fingerprint and idempotency key. An exact retry reuses the
  // key; a changed inquiry gets a new one, so a key always stands for one exact inquiry.
  const [submission, setSubmission] = useState(/** @type {{ fingerprint: string, key: string } | null} */ (null));
  const inquiry = useInquiryMutation();
  const { sending, reference, status } = progressOf(inquiry, submission, failure);
  // The last open request acted on (null before the first).
  const [handled, setHandled] = useState(/** @type {object | null} */ (null));
  // The generation whose submission is in flight: one request at a time per conversation.
  const inFlight = useRef(-1);
  const sentHeading = useRef(null);

  // A new conversation. Consent is given per inquiry, so it is asked again; after a sent inquiry the contact is
  // cleared too. The buyer's own language choice stays.
  const startConversation = ({ product = null, destination, volume, segment: named, page, sourcing = false } = {}) => {
    const opened = segmentOf(named);
    if (reference) {
      setContact(emptyContact());
      setWebsite('');
    }
    setMessaging(held => (reference ? NO_MESSAGING : { ...held, consent: false }));
    setConsent(false);
    const known = productById(product) ? product : null;
    // Destination and volume come from an opener that already asked them (the Quick RFQ): they are answers, shown and
    // editable like any other, and the conversation continues at the next question.
    setBrief(emptyBrief({ product: known, destination, volume, segment: opened }));
    setSegment(opened);
    setStartedOn(opened ? (page ?? window.location.pathname) : undefined);
    setPreselected(Boolean(known));
    setUnclear([]);
    setExploring(false);
    setSourcingMode(sourcing && !known);
    setContactOpen(false);
    setWrittenLang(null);
    setAcknowledged(false);
    setFailure(null);
    setFieldErrors([]);
    setSubmission(null);
    setGeneration(g => g + 1);
  };

  // Each open request (a new object from TradeDeskHost, which also counts it in analytics) opens the desk: a new
  // conversation after a sent inquiry the buyer has seen, when opened for another product, or when the opener carries
  // a requirement of its own (destination or volume); otherwise the conversation is kept. An acceptance the buyer has
  // not seen yet (it arrived while the desk was closed) is shown.
  if (request !== handled) {
    setHandled(request);
    const { product = null, destination, volume, openedOn } = request;
    // Opened for a sourcing request (Sourcing & International Trade): the conversation starts with the description.
    if (startsFresh({ request, reference, acknowledged, sourcingMode, brief, segment })) {
      startConversation({ product, destination, volume, segment: segmentOf(request.segment), page: openedOn, sourcing: request.mode === 'sourcing' });
    }
    setOpen(true);
  }
  const openChange = next => {
    setOpen(next);
    if (!next && reference) setAcknowledged(true);
  };

  const stage = stageOf(brief, { exploring, sourcing: sourcingMode });
  const route = routeOf(brief);
  // Analytics facts: the product id, or for a sourcing request the fixed slug and the product group's id (never its words).
  const facts = factsOf(brief);

  // Focus follows the conversation: the control that answers HMV's question, the route's action, the contact card's
  // first field, or the result. Focusing it also scrolls it, under the newest message, into view. On open, in place of
  // the dialog's own first-control focus (the desk's content mounts after this component's effects); and for a new
  // conversation while the desk is open, whose controls replace the previous ones even at the same question.
  const control = contactOpen ? 'contact.company' : stage;
  const focusTarget = useCallback(
    () => (reference ? sentHeading.current : document.getElementById(fieldId(uid, control))),
    [reference, uid, control],
  );
  useEffect(() => {
    if (open) focusTarget()?.focus();
  }, [open, focusTarget, generation]);
  const focusOnOpen = event => {
    const target = focusTarget();
    if (!target) return;
    event.preventDefault();
    target.focus();
  };

  // The control to focus once the screen is updated: an edited answer's question (its button is gone by then), or a
  // contact field the server refused (its answer arrives while the card is still locked).
  const pendingFocus = useRef(null);
  useEffect(() => {
    const target = !sending && pendingFocus.current && document.getElementById(fieldId(uid, pendingFocus.current));
    if (!target) return;
    target.focus();
    pendingFocus.current = null;
  });

  /** Learns the buyer's language from what they wrote, when it is clear evidence (never a place name or a number). */
  const listen = text => {
    const written = detectLanguage(text);
    if (written) setWrittenLang(written);
  };
  // A product (also after an edit): the destination stays; the volume starts over in the product's usual unit, so an
  // amount is never read in another product's unit.
  const chooseProduct = (product, words = '') => {
    setBrief(b => ({ ...emptyBrief({ product, notes: words, segment }), destination: b.destination }));
    track('trade_product_selected', { product, source: 'chosen' });
  };
  const answerProduct = words => {
    listen(words);
    const product = recognizeProduct(words);
    if (product) chooseProduct(product, words);
    else {
      setUnclear(u => [...u, words]);
      // Counted, never with the words.
      track('trade_product_unlisted', { source: handled?.source ?? 'unknown', locale: lang });
    }
  };
  const startSourcing = () => setSourcingMode(true);
  // The description and product group of a product outside the catalogue; a destination already given stays.
  const answerSourcing = ({ description, category }) => {
    listen(description);
    setBrief(b => ({ ...emptyBrief({ segment }), sourcing: { description, category }, destination: b.destination }));
    track('trade_product_selected', { product: 'non-catalog', source: 'sourcing', category });
  };
  const answerDestination = destination => {
    listen(destination);
    setBrief(b => ({ ...b, destination }));
    track('trade_destination_completed', facts);
  };
  // The third answer: product, destination and volume are known, so the requirement is ready for quotation.
  const answerVolume = volume => {
    setBrief(b => ({ ...b, volume }));
    track('trade_volume_completed', facts);
    // A sourcing request is never ready for quotation: HMV reviews it first.
    track(brief.sourcing ? 'trade_route_discovery' : 'trade_route_rfq', facts);
  };
  const explore = () => {
    setExploring(true);
    track('trade_route_discovery', facts);
  };
  // Counted once per conversation, however often the card reopens after an edit.
  const contactStarted = useRef(-1);
  const openContact = () => {
    setContactOpen(true);
    if (contactStarted.current === generation) return;
    contactStarted.current = generation;
    track('trade_contact_start', { ...facts, route });
  };

  /**
   * Corrects one answer from the requirement panel: that question is asked again and the other answers stay, except
   * that a new product also clears the volume (its unit follows the product). The contact card closes until the
   * requirement is settled again, its values kept; the next send of a changed inquiry gets a new idempotency key. A
   * sent inquiry is never edited (the panel offers no edit then).
   */
  const edit = key => {
    const next = {
      product: { ...emptyBrief({ segment }), destination: brief.destination },
      destination: { ...brief, destination: '' },
      volume: { ...brief, volume: { ...brief.volume, amount: '' } },
    }[key];
    setBrief(next);
    if (key === 'product') {
      setPreselected(false);
      setUnclear([]);
      setSourcingMode(false);
    }
    setExploring(false);
    setContactOpen(false);
    setPanelOpen(false);
    setFailure(null);
    pendingFocus.current = stageOf(next, { exploring: false, sourcing: key !== 'product' && sourcingMode });
  };

  const product = productById(brief.product);
  // The product name, never the buyer's free text: it goes into the follow-up links.
  const channels = reference ? followUpChannels(contactChannels, { lang, reference, subject: product?.[lang] }) : [];

  // The conversation on screen, for responses that arrive later: one for an earlier conversation changes nothing.
  const live = useRef(generation);
  useEffect(() => {
    live.current = generation;
  });

  /** Contact errors (from the validation, here or the server's): shown on their fields, the first one focused. */
  const showErrors = fields => {
    const own = CONTACT_ORDER.filter(f => fields.includes(f));
    setFieldErrors(own);
    if (!own.length) return false;
    pendingFocus.current = own[0];
    return true;
  };

  /** The inquiry as it would be sent now and its fingerprint: an exact retry keeps the key, any change takes a new one. */
  // The source page is the segment page the conversation started on only while it is about golden passion fruit: another
  // product, chosen later, is sent from the page the buyer is on, never as a passion fruit lead.
  const inquiryContext = () => (segment && startedOn && brief.product === 'passion-fruit' ? { ...visitContext(), page: startedOn } : visitContext());
  const prepare = () => withKey(toInquiry(brief, { contact, consent, messaging, locale: lang, context: inquiryContext(), website }), submission);

  /** The server refused the inquiry on screen (InquiryRefused), or gave no answer: the fields to correct, or the failure. */
  const refuse = error => {
    // 409: this key was used for other content; the next attempt takes a new one.
    if (error.status === 409) setSubmission(null);
    if (error.status === 400 && showErrors(error.fields)) return;
    // 'unconfirmed': the request may be stored. A retry (same key) is safe, another channel could make a second lead.
    setFailure(error.reason === 'unconfirmed' ? 'unconfirmed' : 'failed');
  };

  /** Sends a validated inquiry of conversation `sent.generation`: an accepted lead is counted, only that one updated. */
  async function deliver(request, sent) {
    inFlight.current = sent.generation;
    setFailure(null);
    try {
      const { test } = await inquiry.mutateAsync(request);
      // A TEST submission (a test session or a Preview deployment: the server says so) is not a lead.
      if (!test) track('generate_lead', { ...sent.facts, locale: request.locale, route: sent.route });
    } catch (error) {
      if (live.current === sent.generation) refuse(error);
    } finally {
      if (inFlight.current === sent.generation) inFlight.current = -1;
    }
  }

  async function send(event) {
    event.preventDefault();
    if (inFlight.current === generation) return;
    const { inquiry: request, fingerprint } = prepare();
    const check = validateInquiry(request);
    if (!check.ok) {
      if (!showErrors(check.errors)) setFailure('failed');
      return;
    }
    setFieldErrors([]);
    setSubmission({ fingerprint, key: request.idempotencyKey });
    // While it is sent the conversation cannot change (its controls are locked); a new one can be started.
    await deliver(request, { generation, facts, route });
  }

  // The fallback when the API cannot take the inquiry: the same requirement as an email draft.
  const mailto = () => {
    const en = summarize(brief, 'en');
    const draft = createInquiryMailto({ ...contact, product: en.product, destination: en.destination, volume: en.volume, requirements: [['Phone', contact.phone], ['Preferred contact', messagingLine(messaging)]], message: brief.notes });
    if (draft) window.location.assign(draft);
  };

  // A field with an error that the buyer corrects loses it at once, checked by the send's rules; an untouched or still
  // invalid field keeps its state, so no message appears before a send.
  const clearIfCorrected = (field, errorsNow) => {
    if (fieldErrors.includes(field) && !errorsNow().includes(field)) setFieldErrors(errors => errors.filter(f => f !== field));
  };
  const changeContact = (name, value) => {
    const next = { ...contact, [name]: value };
    setContact(next);
    clearIfCorrected(`contact.${name}`, () => contactErrors(next, consent));
  };
  const changeMessaging = next => {
    setMessaging(next);
    setFieldErrors(list => remainingErrors(list, next));
  };
  const changeConsent = checked => {
    setConsent(checked);
    clearIfCorrected('consent.contact', () => contactErrors(contact, checked));
  };
  /** The message for a contact field with an error, or null. */
  const errorFor = name => (fieldErrors.includes(name) ? t.errors[name] : null);

  return (
    <Dialog open={open} onOpenChange={openChange}>
      <DialogContent className="desk" showCloseButton={false} aria-describedby={`${uid}-description`} lang={lang} onOpenAutoFocus={focusOnOpen}>
        <header className="desk-head">
          <Image className="desk-logo" src={logo} alt="HMV Global" width={1536} height={1024} sizes="72px" />
          <div className="desk-brand">
            <DialogTitle className="desk-title">{t.deskName}</DialogTitle>
            <DialogDescription id={`${uid}-description`} className="desk-description">{t.description}</DialogDescription>
          </div>
          <fieldset className="desk-lang">
            <legend className="sr-only">{t.language}</legend>
            {LANGUAGES.map(([code, short, name]) => (
              <Button key={code} type="button" variant={lang === code ? 'default' : 'ghost'} size="sm" className="rounded-full text-xs font-bold" lang={code} aria-label={name} aria-pressed={lang === code} onClick={() => setChosenLang(code)}>
                {short}
              </Button>
            ))}
          </fieldset>
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="icon-lg" className="bg-surface" aria-label={t.close}>
              <X className="size-5" aria-hidden="true" />
            </Button>
          </DialogClose>
        </header>

        <div className="desk-body">
          <RequirementPanel
            t={t}
            lang={lang}
            brief={brief}
            route={route}
            open={panelOpen}
            onOpenChange={setPanelOpen}
            onEdit={reference ? null : edit}
            locked={sending}
          />
          <div className="desk-main">
            <Thread t={t} lang={lang} brief={brief} preselected={preselected} unclear={unclear} exploring={exploring} segment={segment} sourcing={sourcingMode} />
            {reference ? (
              <SentCard t={t} route={route} reference={reference} channels={channels} heading={sentHeading} sourcing={Boolean(brief.sourcing)}>
                <div className="desk-sent-actions">
                  <DialogClose asChild>
                    <Button type="button" size="pill">{t.done}</Button>
                  </DialogClose>
                  <Button type="button" variant="link" size="text" className="min-h-11" onClick={() => startConversation({ product: handled?.product, segment: segmentOfPage(window.location.pathname) })}>{t.newInquiry}</Button>
                </div>
              </SentCard>
            ) : (
              // Keyed by the conversation: a new one never inherits an unsent draft from a composer at the same question.
              <fieldset key={generation} className="desk-lock" disabled={sending}>
                {stage === 'product' && <ProductComposer uid={uid} t={t} lang={lang} onAnswer={answerProduct} onChoose={chooseProduct} onSourcing={startSourcing} unclear={unclear.length > 0} />}
                {stage === 'sourcing' && <SourcingComposer uid={uid} t={t} lang={lang} initial={unclear.at(-1) ?? ''} onAnswer={answerSourcing} />}
                {stage === 'destination' && <DestinationComposer uid={uid} t={t} onAnswer={answerDestination} onExplore={brief.sourcing ? undefined : explore} />}
                {stage === 'volume' && (
                  <VolumeComposer
                    uid={uid}
                    t={t}
                    lang={lang}
                    unit={brief.volume.unit}
                    units={brief.sourcing ? Object.keys(VOLUME_UNITS) : unitsFor(brief.product, segment)}
                    onAnswer={answerVolume}
                    onExplore={explore}
                    exploreLabel={brief.sourcing ? t.skipVolume : undefined}
                  />
                )}
                {stage === 'decision' && !contactOpen && <RouteAction uid={uid} t={t} route={route} onClick={openContact} />}
                {contactOpen && (
                  <ContactForm
                    uid={uid}
                    lang={lang}
                    t={t}
                    route={route}
                    contact={contact}
                    onContactChange={changeContact}
                    messaging={messaging}
                    onMessagingChange={changeMessaging}
                    errors={fieldErrors}
                    consent={consent}
                    onConsentChange={changeConsent}
                    website={website}
                    setWebsite={setWebsite}
                    status={status}
                    errorFor={errorFor}
                    onSubmit={send}
                    onMailto={hasEmailDraft() ? mailto : undefined}
                  />
                )}
              </fieldset>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
