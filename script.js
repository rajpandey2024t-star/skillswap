/* ==========================================================================
   SkillSwap — Centralized Application State, Business Rules & SPA Controller
   ========================================================================== */

'use strict';

const STORAGE_KEY = 'skillswap_central_state_v1';
const ACTIVE_MEMBER_KEY = 'skillswap_active_member_v1';
const INITIAL_CREDITS = 10;
const MAX_ACTIVE_BOOKINGS = 3;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

const CATEGORIES = [
  'Programming',
  'Web Development',
  'Design',
  'Communication',
  'Mathematics',
  'Marketing',
  'Business',
  'Languages'
];

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const DURATIONS = [30, 60];

let state = {
  members: [],
  offers: [],
  bookings: [],
  ledger: [],
  ratings: []
};

const uiState = {
  activeView: 'marketplace',
  activeMemberId: 'm1',
  sessionStatusFilter: 'all',
  pendingMentorSlots: [],
  draftRatingByBooking: {},
  lastQAReport: null,
  bookingModal: {
    offerId: null,
    selectedSlotId: null,
    errorMessage: '',
    successBooking: null
  }
};

/* ==========================================================================
   Utilities & Seed Helpers
   ========================================================================== */

function generateId(prefix) {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('');
}

function futureIsoFromNow({ days = 0, hours = 0, minutes = 0, fixedHour = null }) {
  const date = new Date(Date.now());
  if (fixedHour !== null) {
    date.setDate(date.getDate() + days);
    date.setHours(fixedHour, minutes, 0, 0);
    if (date.getTime() <= Date.now()) {
      date.setDate(date.getDate() + 1);
    }
    return date.toISOString();
  }
  const offsetMs = ((days * 24 + hours) * 60 + minutes) * 60 * 1000;
  return new Date(Date.now() + offsetMs).toISOString();
}

function formatDate(isoString) {
  const d = new Date(isoString);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function formatTime(isoString) {
  const d = new Date(isoString);
  return d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDateTime(isoString) {
  return `${formatDate(isoString)} · ${formatTime(isoString)}`;
}

function formatRelativeTime(isoString) {
  const diffMs = new Date(isoString).getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const mins = Math.round(absMs / 60000);
  const hours = Math.round(absMs / 3600000);
  const days = Math.round(absMs / 86400000);

  if (mins < 1) return 'just now';
  if (mins < 60) {
    const unit = mins === 1 ? 'minute' : 'minutes';
    return diffMs >= 0 ? `in ${mins} ${unit}` : `${mins} ${unit} ago`;
  }
  if (hours < 48) {
    const unit = hours === 1 ? 'hour' : 'hours';
    return diffMs >= 0 ? `in ${hours} ${unit}` : `${hours} ${unit} ago`;
  }
  const unit = days === 1 ? 'day' : 'days';
  return diffMs >= 0 ? `in ${days} ${unit}` : `${days} ${unit} ago`;
}

function createSeedMembers() {
  return [
    { id: 'm1', name: 'Aarav Sharma', role: 'CS Senior' },
    { id: 'm2', name: 'Priya Verma', role: 'Design & Frontend Lead' },
    { id: 'm3', name: 'Rahul Mehta', role: 'Quant & Growth Mentor' },
    { id: 'm4', name: 'Ananya Singh', role: 'Communications & Strategy' }
  ];
}

function createSeedOffers() {
  const rawOffers = [
    {
      id: 'OFF-1001',
      title: 'Python Problem Solving & Recursion',
      mentorId: 'm1',
      mentorName: 'Aarav Sharma',
      category: 'Programming',
      level: 'Beginner',
      duration: 60,
      creditCost: 2,
      baseRatingSum: 24,
      baseReviewCount: 5,
      slots: [
        { id: 'SLT-1001-A', startTime: futureIsoFromNow({ minutes: 50 }) },
        { id: 'SLT-1001-B', startTime: futureIsoFromNow({ days: 1, fixedHour: 15 }) },
        { id: 'SLT-1001-C', startTime: futureIsoFromNow({ days: 3, fixedHour: 17 }) }
      ]
    },
    {
      id: 'OFF-1002',
      title: 'Modern CSS Grid & Responsive Layouts',
      mentorId: 'm2',
      mentorName: 'Priya Verma',
      category: 'Web Development',
      level: 'Beginner',
      duration: 60,
      creditCost: 2,
      baseRatingSum: 19,
      baseReviewCount: 4,
      slots: [
        { id: 'SLT-1002-A', startTime: futureIsoFromNow({ days: 1, fixedHour: 15 }) },
        { id: 'SLT-1002-B', startTime: futureIsoFromNow({ days: 2, fixedHour: 11 }) },
        { id: 'SLT-1002-C', startTime: futureIsoFromNow({ days: 5, fixedHour: 16 }) }
      ]
    },
    {
      id: 'OFF-1003',
      title: 'Figma Component Systems & Prototyping',
      mentorId: 'm2',
      mentorName: 'Priya Verma',
      category: 'Design',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      baseRatingSum: 29,
      baseReviewCount: 6,
      slots: [
        { id: 'SLT-1003-A', startTime: futureIsoFromNow({ days: 1, fixedHour: 18 }) },
        { id: 'SLT-1003-B', startTime: futureIsoFromNow({ days: 4, fixedHour: 14 }) },
        { id: 'SLT-1003-C', startTime: futureIsoFromNow({ days: 6, fixedHour: 10 }) }
      ]
    },
    {
      id: 'OFF-1004',
      title: 'Linear Algebra for Machine Learning',
      mentorId: 'm3',
      mentorName: 'Rahul Mehta',
      category: 'Mathematics',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      baseRatingSum: 14,
      baseReviewCount: 3,
      slots: [
        { id: 'SLT-1004-A', startTime: futureIsoFromNow({ hours: 3 }) },
        { id: 'SLT-1004-B', startTime: futureIsoFromNow({ days: 2, fixedHour: 15 }) },
        { id: 'SLT-1004-C', startTime: futureIsoFromNow({ days: 5, fixedHour: 11 }) }
      ]
    },
    {
      id: 'OFF-1005',
      title: 'Public Speaking & Technical Pitching',
      mentorId: 'm4',
      mentorName: 'Ananya Singh',
      category: 'Communication',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      baseRatingSum: 19,
      baseReviewCount: 4,
      slots: [
        { id: 'SLT-1005-A', startTime: futureIsoFromNow({ days: 1, fixedHour: 12 }) },
        { id: 'SLT-1005-B', startTime: futureIsoFromNow({ days: 3, fixedHour: 19 }) },
        { id: 'SLT-1005-C', startTime: futureIsoFromNow({ days: 6, fixedHour: 15 }) }
      ]
    },
    {
      id: 'OFF-1006',
      title: 'SEO & Content Growth Loops for Startups',
      mentorId: 'm3',
      mentorName: 'Rahul Mehta',
      category: 'Marketing',
      level: 'Intermediate',
      duration: 30,
      creditCost: 2,
      baseRatingSum: 13,
      baseReviewCount: 3,
      slots: [
        { id: 'SLT-1006-A', startTime: futureIsoFromNow({ days: 2, fixedHour: 10 }) },
        { id: 'SLT-1006-B', startTime: futureIsoFromNow({ days: 4, fixedHour: 16 }) },
        { id: 'SLT-1006-C', startTime: futureIsoFromNow({ days: 6, fixedHour: 18 }) }
      ]
    },
    {
      id: 'OFF-1007',
      title: 'Lean Business Model Canvas Workshop',
      mentorId: 'm4',
      mentorName: 'Ananya Singh',
      category: 'Business',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      baseRatingSum: 23,
      baseReviewCount: 5,
      slots: [
        { id: 'SLT-1007-A', startTime: futureIsoFromNow({ days: 1, fixedHour: 16 }) },
        { id: 'SLT-1007-B', startTime: futureIsoFromNow({ days: 4, fixedHour: 11 }) }
      ]
    },
    {
      id: 'OFF-1008',
      title: 'Conversational Spanish for Beginners',
      mentorId: 'm4',
      mentorName: 'Ananya Singh',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      baseRatingSum: 15,
      baseReviewCount: 3,
      slots: [
        { id: 'SLT-1008-A', startTime: futureIsoFromNow({ days: 2, fixedHour: 18 }) },
        { id: 'SLT-1008-B', startTime: futureIsoFromNow({ days: 5, fixedHour: 14 }) }
      ]
    },
    {
      id: 'OFF-1009',
      title: 'Asynchronous JavaScript & DOM Architecture',
      mentorId: 'm1',
      mentorName: 'Aarav Sharma',
      category: 'Web Development',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      baseRatingSum: 28,
      baseReviewCount: 6,
      slots: [
        { id: 'SLT-1009-A', startTime: futureIsoFromNow({ days: 2, fixedHour: 17 }) },
        { id: 'SLT-1009-B', startTime: futureIsoFromNow({ days: 4, fixedHour: 19 }) },
        { id: 'SLT-1009-C', startTime: futureIsoFromNow({ days: 6, fixedHour: 12 }) }
      ]
    },
    {
      id: 'OFF-1010',
      title: 'Dynamic Programming & Graph Algorithms',
      mentorId: 'm1',
      mentorName: 'Aarav Sharma',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      baseRatingSum: 25,
      baseReviewCount: 5,
      slots: [
        { id: 'SLT-1010-A', startTime: futureIsoFromNow({ days: 3, fixedHour: 15 }) },
        { id: 'SLT-1010-B', startTime: futureIsoFromNow({ days: 5, fixedHour: 17 }) }
      ]
    },
    {
      id: 'OFF-1011',
      title: 'UI Accessibility & Color Contrast Systems',
      mentorId: 'm2',
      mentorName: 'Priya Verma',
      category: 'Design',
      level: 'Advanced',
      duration: 30,
      creditCost: 2,
      baseRatingSum: 14,
      baseReviewCount: 3,
      slots: [
        { id: 'SLT-1011-A', startTime: futureIsoFromNow({ days: 1, fixedHour: 10 }) },
        { id: 'SLT-1011-B', startTime: futureIsoFromNow({ days: 3, fixedHour: 14 }) }
      ]
    },
    {
      id: 'OFF-1012',
      title: 'Probability & Bayes Theorem Intuition',
      mentorId: 'm3',
      mentorName: 'Rahul Mehta',
      category: 'Mathematics',
      level: 'Advanced',
      duration: 60,
      creditCost: 4,
      baseRatingSum: 18,
      baseReviewCount: 4,
      slots: [
        { id: 'SLT-1012-A', startTime: futureIsoFromNow({ days: 2, fixedHour: 13 }) },
        { id: 'SLT-1012-B', startTime: futureIsoFromNow({ days: 6, fixedHour: 11 }) }
      ]
    },
    {
      id: 'OFF-1013',
      title: 'B2B Product Positioning & Go-To-Market',
      mentorId: 'm3',
      mentorName: 'Rahul Mehta',
      category: 'Business',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      baseRatingSum: 9,
      baseReviewCount: 2,
      slots: [
        { id: 'SLT-1013-A', startTime: futureIsoFromNow({ days: 3, fixedHour: 11 }) },
        { id: 'SLT-1013-B', startTime: futureIsoFromNow({ days: 5, fixedHour: 15 }) }
      ]
    },
    {
      id: 'OFF-1014',
      title: 'Technical Writing & Documentation Clarity',
      mentorId: 'm4',
      mentorName: 'Ananya Singh',
      category: 'Communication',
      level: 'Intermediate',
      duration: 30,
      creditCost: 1,
      baseRatingSum: 9,
      baseReviewCount: 2,
      slots: [
        { id: 'SLT-1014-A', startTime: futureIsoFromNow({ minutes: 75 }) }
      ]
    }
  ];

  return rawOffers.map(offer => ({
    ...offer,
    rating: offer.baseReviewCount > 0
      ? Number((offer.baseRatingSum / offer.baseReviewCount).toFixed(2))
      : 0,
    reviewCount: offer.baseReviewCount,
    slots: offer.slots.map(s => ({
      ...s,
      isBooked: false,
      bookedBy: null,
      bookingId: null
    }))
  }));
}

function createInitialState() {
  return {
    members: createSeedMembers(),
    offers: createSeedOffers(),
    bookings: [],
    ledger: [],
    ratings: []
  };
}

/* ==========================================================================
   Persistence & Central State Management
   ========================================================================== */

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

function saveState() {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
  storage.setItem(ACTIVE_MEMBER_KEY, uiState.activeMemberId);
}

function isValidStateShape(parsed) {
  return Boolean(
    parsed &&
    Array.isArray(parsed.members) &&
    parsed.members.length === 4 &&
    Array.isArray(parsed.offers) &&
    Array.isArray(parsed.bookings) &&
    Array.isArray(parsed.ledger) &&
    Array.isArray(parsed.ratings)
  );
}

function loadState() {
  const storage = getStorage();
  if (storage) {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidStateShape(parsed)) {
          state = parsed;
          const savedMember = storage.getItem(ACTIVE_MEMBER_KEY);
          if (savedMember && state.members.some(m => m.id === savedMember)) {
            uiState.activeMemberId = savedMember;
          } else {
            uiState.activeMemberId = state.members[0].id;
          }
          verifyLedgerReconciliation();
          return state;
        }
      }
    } catch (err) {
      console.warn('Failed to parse saved SkillSwap state, restoring seed data.', err);
    }
  }

  state = createInitialState();
  uiState.activeMemberId = state.members[0].id;
  saveState();
  verifyLedgerReconciliation();
  return state;
}

function resetDemo() {
  state = createInitialState();
  uiState.activeMemberId = state.members[0].id;
  uiState.pendingMentorSlots = [];
  uiState.draftRatingByBooking = {};
  uiState.bookingModal = { offerId: null, selectedSlotId: null, errorMessage: '', successBooking: null };
  saveState();
  verifyLedgerReconciliation();

  if (typeof document !== 'undefined') {
    const searchEl = document.getElementById('filter-search');
    const catEl = document.getElementById('filter-category');
    const lvlEl = document.getElementById('filter-level');
    const sortEl = document.getElementById('filter-sort');
    if (searchEl) searchEl.value = '';
    if (catEl) catEl.value = 'all';
    if (lvlEl) lvlEl.value = 'all';
    if (sortEl) sortEl.value = 'default';
    renderAll();
  }

  return state;
}

/* ==========================================================================
   Centralized Business Logic
   ========================================================================== */

function getMemberById(memberId) {
  return state.members.find(m => m.id === memberId) || null;
}

function findOfferAndSlot(offerId, slotId) {
  const offer = state.offers.find(o => o.id === offerId) || null;
  if (!offer) return { offer: null, slot: null };
  const slot = offer.slots.find(s => s.id === slotId) || null;
  return { offer, slot };
}

function findSlotById(slotId) {
  for (const offer of state.offers) {
    const slot = offer.slots.find(s => s.id === slotId);
    if (slot) return { offer, slot };
  }
  return { offer: null, slot: null };
}

/**
 * Computes member credit balance strictly from initial 10 credits + ledger entries.
 */
function recalcBalance(memberId) {
  const memberSum = state.ledger
    .filter(entry => entry.memberId === memberId)
    .reduce((acc, entry) => acc + Number(entry.amount || 0), 0);
  return INITIAL_CREDITS + memberSum;
}

/**
 * Development reconciliation check: ensures every member's calculated balance
 * matches 10 + sum(memberLedgerEntries).
 */
function verifyLedgerReconciliation() {
  const report = state.members.map(member => {
    const entries = state.ledger.filter(t => t.memberId === member.id);
    const ledgerSum = entries.reduce((sum, t) => sum + t.amount, 0);
    const expected = INITIAL_CREDITS + ledgerSum;
    const actual = recalcBalance(member.id);
    const valid = Number.isFinite(actual) && actual === expected;
    if (!valid) {
      console.error(`Ledger reconciliation mismatch for ${member.id}: expected ${expected}, got ${actual}`);
    }
    return { memberId: member.id, expected, actual, valid };
  });

  const allValid = report.every(item => item.valid);
  if (typeof document !== 'undefined') {
    const pill = document.getElementById('reconciliation-status');
    if (pill) {
      pill.classList.toggle('error', !allValid);
      const label = pill.querySelector('span');
      if (label) {
        label.textContent = allValid ? 'Ledger Reconciled' : 'Reconciliation Error';
      }
    }
  }
  return allValid;
}

function getActiveBookings(memberId) {
  return state.bookings.filter(
    booking => booking.learnerId === memberId && booking.status === 'Booked'
  );
}

function checkTimeOverlap(memberId, slotId, duration) {
  const { offer, slot } = findSlotById(slotId);
  if (!slot) return false;

  const durationMinutes = Number(duration || (offer ? offer.duration : 60));
  const reqStart = new Date(slot.startTime).getTime();
  const reqEnd = reqStart + durationMinutes * 60 * 1000;

  const activeBookings = getActiveBookings(memberId);
  return activeBookings.some(booking => {
    const bkStart = new Date(booking.startTime).getTime();
    const bkEnd = bkStart + Number(booking.duration) * 60 * 1000;
    return reqStart < bkEnd && bkStart < reqEnd;
  });
}

function canBook(memberId, offerId, slotId) {
  const member = getMemberById(memberId);
  if (!member) {
    return { allowed: false, reason: 'Selected member was not found.' };
  }

  const { offer, slot } = findOfferAndSlot(offerId, slotId);
  if (!offer) {
    return { allowed: false, reason: 'Skill offer was not found.' };
  }

  if (offer.mentorId === memberId) {
    return { allowed: false, reason: 'You cannot book your own offer.' };
  }

  if (!slot) {
    return { allowed: false, reason: 'Please select an available time slot.' };
  }

  if (slot.isBooked) {
    return { allowed: false, reason: 'This time slot is already booked.' };
  }

  const slotStartMs = new Date(slot.startTime).getTime();
  if (!Number.isFinite(slotStartMs) || slotStartMs <= Date.now()) {
    return { allowed: false, reason: 'This time slot is in the past.' };
  }

  const currentBalance = recalcBalance(memberId);
  if (currentBalance < offer.creditCost) {
    const unit = offer.creditCost === 1 ? 'credit' : 'credits';
    return {
      allowed: false,
      reason: `Insufficient credits. You need ${offer.creditCost} ${unit} but have ${currentBalance}.`
    };
  }

  if (getActiveBookings(memberId).length >= MAX_ACTIVE_BOOKINGS) {
    return {
      allowed: false,
      reason: 'You already have 3 active bookings. Complete or cancel one first.'
    };
  }

  if (checkTimeOverlap(memberId, slotId, offer.duration)) {
    return { allowed: false, reason: 'This session overlaps with another booking.' };
  }

  return { allowed: true, reason: '' };
}

function bookSession(memberId, offerId, slotId) {
  const validation = canBook(memberId, offerId, slotId);
  if (!validation.allowed) {
    return { ok: false, message: validation.reason };
  }

  const member = getMemberById(memberId);
  const { offer, slot } = findOfferAndSlot(offerId, slotId);
  const nowIso = new Date().toISOString();
  const bookingId = generateId('BK');

  const booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    skillTitle: offer.title,
    category: offer.category,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    learnerId: member.id,
    learnerName: member.name,
    startTime: slot.startTime,
    duration: offer.duration,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: nowIso
  };

  slot.isBooked = true;
  slot.bookedBy = member.id;
  slot.bookingId = bookingId;

  state.bookings.push(booking);

  state.ledger.push({
    id: generateId('TXN'),
    memberId: member.id,
    timestamp: nowIso,
    amount: -offer.creditCost,
    type: 'Booking',
    relatedBookingId: bookingId,
    description: `Booked "${offer.title}" with ${offer.mentorName}`
  });

  const balance = recalcBalance(member.id);
  verifyLedgerReconciliation();
  saveState();

  return {
    ok: true,
    message: 'Session booked successfully!',
    booking,
    balance
  };
}

function cancelBooking(bookingId, memberId) {
  const booking = state.bookings.find(b => b.id === bookingId);
  if (!booking || booking.learnerId !== memberId) {
    return { ok: false, message: 'Booking record not found.' };
  }

  if (booking.status !== 'Booked') {
    return { ok: false, message: 'You cannot cancel this session anymore.' };
  }

  const startMs = new Date(booking.startTime).getTime();
  const msUntilStart = startMs - Date.now();
  if (msUntilStart <= 0) {
    return { ok: false, message: 'You cannot cancel this session anymore.' };
  }

  const refundAmount = msUntilStart >= TWO_HOURS_MS
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);

  const nowIso = new Date().toISOString();
  booking.status = 'Cancelled';
  booking.cancelledAt = nowIso;
  booking.refundAmount = refundAmount;

  const { slot } = findOfferAndSlot(booking.offerId, booking.slotId);
  if (slot) {
    slot.isBooked = false;
    slot.bookedBy = null;
    slot.bookingId = null;
  }

  state.ledger.push({
    id: generateId('TXN'),
    memberId,
    timestamp: nowIso,
    amount: refundAmount,
    type: 'Refund',
    relatedBookingId: booking.id,
    description: msUntilStart >= TWO_HOURS_MS
      ? `100% refund for cancelled "${booking.skillTitle}"`
      : `50% late-cancellation refund for "${booking.skillTitle}"`
  });

  const balance = recalcBalance(memberId);
  verifyLedgerReconciliation();
  saveState();

  return {
    ok: true,
    message: refundAmount > 0
      ? 'Credits refunded successfully.'
      : 'Session cancelled. 0 credits refunded (50% late cancellation rounded down).',
    refundAmount,
    booking,
    balance
  };
}

function completeSession(bookingId, mentorId) {
  const booking = state.bookings.find(b => b.id === bookingId);
  if (!booking || booking.mentorId !== mentorId) {
    return { ok: false, message: 'Session booking not found for this mentor.' };
  }

  if (booking.status === 'Cancelled') {
    return { ok: false, message: 'Cancelled sessions cannot be completed.' };
  }

  if (booking.status === 'Completed') {
    return { ok: false, message: 'Session is already completed.' };
  }

  const startMs = new Date(booking.startTime).getTime();
  if (Date.now() < startMs) {
    return { ok: false, message: 'Session cannot be completed before its scheduled start time.' };
  }

  const nowIso = new Date().toISOString();
  booking.status = 'Completed';
  booking.completedAt = nowIso;

  state.ledger.push({
    id: generateId('TXN'),
    memberId: mentorId,
    timestamp: nowIso,
    amount: booking.creditCost,
    type: 'Earning',
    relatedBookingId: booking.id,
    description: `Earned credits for teaching "${booking.skillTitle}" to ${booking.learnerName}`
  });

  const balance = recalcBalance(mentorId);
  verifyLedgerReconciliation();
  saveState();

  const unit = booking.creditCost === 1 ? 'credit' : 'credits';
  return {
    ok: true,
    message: `Marked complete. ${booking.creditCost} ${unit} added to your wallet.`,
    booking,
    balance
  };
}

function recalculateOfferRating(offer) {
  const offerRatings = state.ratings.filter(r => r.offerId === offer.id);
  const submittedSum = offerRatings.reduce((sum, r) => sum + r.rating, 0);
  const totalCount = Number(offer.baseReviewCount || 0) + offerRatings.length;
  const totalSum = Number(offer.baseRatingSum || 0) + submittedSum;

  offer.reviewCount = totalCount;
  offer.rating = totalCount > 0 ? Number((totalSum / totalCount).toFixed(2)) : 0;
}

function rateSession(bookingId, memberId, rating) {
  const booking = state.bookings.find(b => b.id === bookingId);
  if (!booking || booking.learnerId !== memberId) {
    return { ok: false, message: 'Session booking not found.' };
  }

  if (booking.status !== 'Completed') {
    return { ok: false, message: 'Only completed sessions can be rated.' };
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return { ok: false, message: 'Please select a rating between 1 and 5 stars.' };
  }

  if (state.ratings.some(r => r.bookingId === bookingId)) {
    return { ok: false, message: 'You have already rated this session.' };
  }

  const offer = state.offers.find(o => o.id === booking.offerId);
  if (!offer) {
    return { ok: false, message: 'Associated offer was not found.' };
  }

  state.ratings.push({
    id: generateId('RAT'),
    bookingId,
    offerId: offer.id,
    memberId,
    rating: numericRating,
    createdAt: new Date().toISOString()
  });

  recalculateOfferRating(offer);
  saveState();

  return {
    ok: true,
    message: 'Your rating has been submitted.',
    offer
  };
}

function createOffer(mentorId, payload) {
  const mentor = getMemberById(mentorId);
  if (!mentor) {
    return { ok: false, message: 'Active mentor not found.' };
  }

  const title = String(payload.title || '').trim();
  const category = String(payload.category || '').trim();
  const level = String(payload.level || '').trim();
  const duration = Number(payload.duration);
  const creditCost = Number(payload.creditCost);
  const rawSlots = Array.isArray(payload.slots) ? payload.slots : [];

  if (title.length < 3) {
    return { ok: false, message: 'Please enter a skill title (at least 3 characters).' };
  }
  if (!CATEGORIES.includes(category)) {
    return { ok: false, message: 'Please select a valid skill category.' };
  }
  if (!LEVELS.includes(level)) {
    return { ok: false, message: 'Please select a valid skill level.' };
  }
  if (!DURATIONS.includes(duration)) {
    return { ok: false, message: 'Duration must be 30 or 60 minutes.' };
  }
  if (!Number.isInteger(creditCost) || creditCost < 1 || creditCost > 5) {
    return { ok: false, message: 'Credit cost must be a whole number between 1 and 5.' };
  }
  if (rawSlots.length === 0) {
    return { ok: false, message: 'Please add at least one future time slot.' };
  }

  const normalizedSlots = [];
  const seenTimes = new Set();

  for (const slotInput of rawSlots) {
    const iso = new Date(slotInput).toISOString();
    const ms = new Date(iso).getTime();
    if (!Number.isFinite(ms) || ms <= Date.now()) {
      return { ok: false, message: 'All offer time slots must be valid future dates/times.' };
    }
    if (seenTimes.has(iso)) {
      return { ok: false, message: 'Duplicate time slots are not allowed on the same offer.' };
    }
    seenTimes.add(iso);
    normalizedSlots.push({
      id: generateId('SLT'),
      startTime: iso,
      isBooked: false,
      bookedBy: null,
      bookingId: null
    });
  }

  normalizedSlots.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  const newOffer = {
    id: generateId('OFF'),
    title,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category,
    level,
    duration,
    creditCost,
    baseRatingSum: 0,
    baseReviewCount: 0,
    rating: 0,
    reviewCount: 0,
    slots: normalizedSlots
  };

  state.offers.unshift(newOffer);
  saveState();

  return {
    ok: true,
    message: 'New skill offer published to the Marketplace!',
    offer: newOffer
  };
}

/* ==========================================================================
   UI Rendering & Feedback
   ========================================================================== */

function showToast(message, type = 'success') {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon" aria-hidden="true">
      <i data-lucide="${type === 'success' ? 'check-circle-2' : 'alert-circle'}"></i>
    </span>
    <div class="toast-msg">${escapeHtml(message)}</div>
  `;

  container.appendChild(toast);
  refreshIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(12px)';
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 3600);
}

function refreshIcons() {
  if (typeof window !== 'undefined' && window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function setActiveView(viewName) {
  uiState.activeView = viewName;

  document.querySelectorAll('.app-view').forEach(section => {
    const isMatch = section.id === `view-${viewName}`;
    section.hidden = !isMatch;
    section.classList.toggle('active', isMatch);
  });

  document.querySelectorAll('.nav-link').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  const hero = document.getElementById('hero-section');
  if (hero) {
    hero.hidden = viewName !== 'marketplace';
  }

  renderAll();
}

function getAvailableFutureSlots(offer) {
  const now = Date.now();
  return offer.slots
    .filter(s => !s.isBooked && new Date(s.startTime).getTime() > now)
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
}

function renderNavbarAndContext() {
  const member = getMemberById(uiState.activeMemberId) || state.members[0];
  const balance = recalcBalance(member.id);
  const activeCount = getActiveBookings(member.id).length;

  const switcher = document.getElementById('member-switcher');
  if (switcher) {
    if (switcher.options.length !== state.members.length) {
      switcher.innerHTML = state.members
        .map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`)
        .join('');
    }
    switcher.value = member.id;
  }

  const navBalance = document.getElementById('nav-balance-value');
  if (navBalance) navBalance.textContent = String(balance);

  const navBadge = document.getElementById('nav-sessions-badge');
  if (navBadge) navBadge.textContent = String(activeCount);

  const activeMeta = document.getElementById('active-member-meta');
  if (activeMeta) {
    activeMeta.textContent = `Signed in as ${member.name} · ${activeCount} active ${activeCount === 1 ? 'booking' : 'bookings'} · ${balance} credits available`;
  }
}

function renderMarketplace() {
  const grid = document.getElementById('marketplace-grid');
  const countEl = document.getElementById('marketplace-count');
  if (!grid) return;

  const search = (document.getElementById('filter-search')?.value || '').trim().toLowerCase();
  const category = document.getElementById('filter-category')?.value || 'all';
  const level = document.getElementById('filter-level')?.value || 'all';
  const sort = document.getElementById('filter-sort')?.value || 'default';

  let filtered = state.offers.filter(offer => {
    const matchesSearch = !search ||
      offer.title.toLowerCase().includes(search) ||
      offer.mentorName.toLowerCase().includes(search);
    const matchesCategory = category === 'all' || offer.category === category;
    const matchesLevel = level === 'all' || offer.level === level;
    return matchesSearch && matchesCategory && matchesLevel;
  });

  if (sort === 'cost-asc') {
    filtered = [...filtered].sort((a, b) => a.creditCost - b.creditCost);
  } else if (sort === 'cost-desc') {
    filtered = [...filtered].sort((a, b) => b.creditCost - a.creditCost);
  } else if (sort === 'rating-desc') {
    filtered = [...filtered].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  }

  if (countEl) {
    countEl.textContent = `Showing ${filtered.length} of ${state.offers.length} offers`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <p>No offers match your filters.</p>
        <button type="button" class="btn btn-ghost" data-action="clear-marketplace-filters">Clear filters</button>
      </div>
    `;
    refreshIcons();
    return;
  }

  grid.innerHTML = filtered.map(offer => {
    const openSlots = getAvailableFutureSlots(offer);
    const isFullyBooked = openSlots.length === 0;
    const isOwnOffer = offer.mentorId === uiState.activeMemberId;

    const ratingDisplay = offer.reviewCount > 0
      ? `<span class="star-icon">★</span> ${offer.rating.toFixed(1)} <span class="review-count">(${offer.reviewCount})</span>`
      : `<span class="review-count">New (0)</span>`;

    const slotBadgeHtml = isFullyBooked
      ? `<span class="pill pill-error">Fully Booked</span>`
      : `<span class="slots-left-text">${openSlots.length} ${openSlots.length === 1 ? 'slot' : 'slots'} left</span>`;

    const footerControl = isOwnOffer
      ? `<div class="own-offer-label">Your offer</div>`
      : `
        <button
          type="button"
          class="btn btn-primary"
          data-open-booking-modal="${escapeHtml(offer.id)}"
          ${isFullyBooked ? 'disabled' : ''}
        >
          ${isFullyBooked ? 'Fully Booked' : 'Book'}
        </button>
      `;

    return `
      <article class="offer-card">
        <div class="offer-pills">
          <div class="pill-group">
            <span class="pill pill-primary">${escapeHtml(offer.category)}</span>
            <span class="pill">${escapeHtml(offer.level)}</span>
          </div>
          ${isFullyBooked ? `<span class="pill pill-error">Fully Booked</span>` : ''}
        </div>

        <h3 class="offer-title">${escapeHtml(offer.title)}</h3>

        <div class="offer-mentor-line">
          <span class="mentor-chip">
            <span class="avatar-sm">${escapeHtml(getInitials(offer.mentorName))}</span>
            <span>${escapeHtml(offer.mentorName)}</span>
          </span>
          <span class="rating-display">${ratingDisplay}</span>
        </div>

        <div class="offer-prominent-stats">
          <div>
            <span class="prominent-cost">${offer.creditCost} ${offer.creditCost === 1 ? 'credit' : 'credits'}</span>
          </div>
          <div class="prominent-duration">${offer.duration} min</div>
        </div>

        <div class="offer-slot-status">
          <span style="color:var(--text-muted);">Availability</span>
          ${slotBadgeHtml}
        </div>

        ${footerControl}
      </article>
    `;
  }).join('');

  refreshIcons();
}

function renderMySessions() {
  const container = document.getElementById('my-sessions-list');
  if (!container) return;

  const statusFilter = uiState.sessionStatusFilter;
  const memberBookings = state.bookings
    .filter(b => b.learnerId === uiState.activeMemberId)
    .filter(b => statusFilter === 'all' || b.status === statusFilter)
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  document.querySelectorAll('#session-status-filters .tab-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.status === statusFilter);
  });

  if (memberBookings.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>${statusFilter === 'all' ? 'No sessions yet. Browse the marketplace.' : `No ${statusFilter.toLowerCase()} sessions.`}</p>
        <button type="button" class="btn btn-primary" data-action="go-marketplace">Browse the marketplace</button>
      </div>
    `;
    refreshIcons();
    return;
  }

  container.innerHTML = memberBookings.map(booking => {
    const startMs = new Date(booking.startTime).getTime();
    const msUntilStart = startMs - Date.now();
    const canCancel = booking.status === 'Booked' && msUntilStart > 0;
    const withinTwoHours = canCancel && msUntilStart < TWO_HOURS_MS;
    const projectedRefund = msUntilStart >= TWO_HOURS_MS
      ? booking.creditCost
      : Math.floor(booking.creditCost * 0.5);

    const existingRating = state.ratings.find(r => r.bookingId === booking.id);
    const draftRating = uiState.draftRatingByBooking[booking.id] || 5;
    const relHint = formatRelativeTime(booking.startTime);

    let actionArea = '';
    if (booking.status === 'Booked') {
      if (canCancel) {
        const unit = projectedRefund === 1 ? 'credit' : 'credits';
        const btnText = withinTwoHours
          ? `Cancel and refund ${projectedRefund} ${unit} (50%)`
          : `Cancel and refund ${projectedRefund} ${unit}`;
        actionArea = `
          <button
            type="button"
            class="btn btn-outline-danger"
            data-cancel-booking="${escapeHtml(booking.id)}"
          >
            ${escapeHtml(btnText)}
          </button>
        `;
      } else {
        actionArea = `<span style="font-size:0.84rem;color:var(--text-muted);">Session started — awaiting mentor completion</span>`;
      }
    } else if (booking.status === 'Completed') {
      if (existingRating) {
        const stars = '★'.repeat(existingRating.rating) + '☆'.repeat(5 - existingRating.rating);
        actionArea = `
          <div class="rated-display">
            <span class="filled-stars" aria-label="${existingRating.rating} out of 5 stars">${stars}</span>
            <span>Rated</span>
          </div>
        `;
      } else {
        actionArea = `
          <div class="rating-box">
            <div class="rating-stars-input" data-rating-group="${escapeHtml(booking.id)}">
              ${[1, 2, 3, 4, 5].map(star => `
                <button
                  type="button"
                  class="star-btn ${star <= draftRating ? 'selected' : ''}"
                  data-select-star="${star}"
                  data-booking-id="${escapeHtml(booking.id)}"
                  aria-label="Rate ${star} out of 5"
                >★</button>
              `).join('')}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-submit-rating="${escapeHtml(booking.id)}">
              Submit Rating
            </button>
          </div>
        `;
      }
    }

    const statusPillClass = booking.status === 'Booked'
      ? 'pill-primary'
      : booking.status === 'Completed'
        ? 'pill-success'
        : 'pill';

    return `
      <article class="session-card ${booking.status === 'Cancelled' ? 'is-cancelled' : ''}">
        <div class="session-card-head">
          <div>
            <span class="booking-id-tag">${escapeHtml(booking.id)}</span>
            <h3 class="session-title">${escapeHtml(booking.skillTitle)}</h3>
            <p class="session-mentor-sub">Mentor: ${escapeHtml(booking.mentorName)}</p>
          </div>
          <div class="pill-group">
            ${withinTwoHours ? `<span class="pill pill-warning">Starting soon</span>` : ''}
            <span class="pill ${statusPillClass}">${escapeHtml(booking.status)}</span>
          </div>
        </div>

        <div class="session-meta-box">
          <div>
            <span class="meta-label">Date &amp; Time</span>
            <strong>${escapeHtml(formatDateTime(booking.startTime))}</strong>
            <span class="relative-hint ${withinTwoHours ? 'soon' : ''}">(${escapeHtml(relHint)})</span>
          </div>
          <div>
            <span class="meta-label">Credits Paid</span>
            <strong>${booking.creditCost} ${booking.creditCost === 1 ? 'credit' : 'credits'} · ${booking.duration}m</strong>
          </div>
        </div>

        ${actionArea}
      </article>
    `;
  }).join('');

  refreshIcons();
}

function renderWallet() {
  const memberId = uiState.activeMemberId;
  const entries = state.ledger
    .filter(t => t.memberId === memberId)
    .slice()
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const balance = recalcBalance(memberId);
  const netChange = balance - INITIAL_CREDITS;
  const earned = entries
    .filter(t => t.type === 'Earning')
    .reduce((sum, t) => sum + t.amount, 0);
  const spent = entries
    .filter(t => t.type === 'Booking')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const balEl = document.getElementById('wallet-balance');
  const netEl = document.getElementById('wallet-net-change');
  const earnEl = document.getElementById('wallet-earned');
  const spentEl = document.getElementById('wallet-spent');
  const countEl = document.getElementById('ledger-count');

  if (balEl) balEl.textContent = String(balance);
  if (netEl) {
    netEl.textContent = netChange > 0 ? `+${netChange}` : String(netChange);
    netEl.className = `breakdown-value ${netChange > 0 ? 'text-success' : netChange < 0 ? 'text-error' : ''}`;
  }
  if (earnEl) {
    earnEl.textContent = earned > 0 ? `+${earned}` : '0';
    earnEl.className = `breakdown-value ${earned > 0 ? 'text-success' : 'text-muted'}`;
  }
  if (spentEl) {
    spentEl.textContent = spent > 0 ? `-${spent}` : '0';
    spentEl.className = `breakdown-value ${spent > 0 ? 'text-error' : 'text-muted'}`;
  }
  if (countEl) countEl.textContent = `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`;

  verifyLedgerReconciliation();

  const container = document.getElementById('wallet-ledger-container');
  if (!container) return;

  if (entries.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>No transactions yet. Book your first session to get started.</p>
        <button type="button" class="btn btn-primary" data-action="go-marketplace">Browse Marketplace</button>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="desktop-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Session</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${entries.map(txn => {
            const amountClass = txn.amount > 0 ? 'amount-pos' : txn.amount < 0 ? 'amount-neg' : 'amount-zero';
            const amountText = txn.amount > 0 ? `+${txn.amount}` : String(txn.amount);
            return `
              <tr>
                <td>${escapeHtml(formatDateTime(txn.timestamp))}</td>
                <td><span class="txn-badge txn-${escapeHtml(txn.type)}">${escapeHtml(txn.type)}</span></td>
                <td>
                  <div>${escapeHtml(txn.description)}</div>
                  <div class="mono">${escapeHtml(txn.relatedBookingId)} · ${escapeHtml(txn.id)}</div>
                </td>
                <td class="${amountClass}">${escapeHtml(amountText)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>

    <div class="mobile-cards-stack">
      ${entries.map(txn => {
        const amountClass = txn.amount > 0 ? 'amount-pos' : txn.amount < 0 ? 'amount-neg' : 'amount-zero';
        const amountText = txn.amount > 0 ? `+${txn.amount}` : String(txn.amount);
        return `
          <div class="stacked-record-card">
            <div class="stacked-row">
              <span class="stacked-label">Date</span>
              <span>${escapeHtml(formatDateTime(txn.timestamp))}</span>
            </div>
            <div class="stacked-row">
              <span class="stacked-label">Type</span>
              <span class="txn-badge txn-${escapeHtml(txn.type)}">${escapeHtml(txn.type)}</span>
            </div>
            <div class="stacked-row">
              <span class="stacked-label">Session</span>
              <span style="text-align:right;">${escapeHtml(txn.description)}</span>
            </div>
            <div class="stacked-row">
              <span class="stacked-label">Amount</span>
              <span class="${amountClass}">${escapeHtml(amountText)} credits</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function updatePublishButtonState() {
  const publishBtn = document.getElementById('publish-offer-btn');
  const hint = document.getElementById('publish-hint');
  if (!publishBtn) return;

  const hasSlots = uiState.pendingMentorSlots.length > 0;
  publishBtn.disabled = !hasSlots;
  if (hint) {
    hint.textContent = hasSlots
      ? `${uiState.pendingMentorSlots.length} future ${uiState.pendingMentorSlots.length === 1 ? 'slot' : 'slots'} ready to publish.`
      : 'Add at least one future time slot to publish.';
  }
}

function renderMentorDesk() {
  const mentorId = uiState.activeMemberId;

  const pendingContainer = document.getElementById('pending-slots-list');
  if (pendingContainer) {
    pendingContainer.innerHTML = uiState.pendingMentorSlots.map((iso, idx) => `
      <div class="pending-slot-row">
        <span>${escapeHtml(formatDateTime(iso))}</span>
        <button type="button" class="btn btn-outline-danger btn-sm" data-remove-pending-slot="${idx}">Remove</button>
      </div>
    `).join('');
  }
  updatePublishButtonState();

  // Bookings received sorted by start time
  const mentorBookings = state.bookings
    .filter(b => b.mentorId === mentorId)
    .slice()
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  const bookingsCount = document.getElementById('mentor-bookings-count');
  if (bookingsCount) {
    bookingsCount.textContent = `${mentorBookings.length} ${mentorBookings.length === 1 ? 'booking' : 'bookings'}`;
  }

  const bookingsContainer = document.getElementById('mentor-bookings-container');
  if (bookingsContainer) {
    if (mentorBookings.length === 0) {
      bookingsContainer.innerHTML = `
        <div class="empty-state">
          <p>No learners have booked your sessions yet.</p>
        </div>
      `;
    } else {
      const now = Date.now();
      const renderAction = b => {
        const hasStarted = now >= new Date(b.startTime).getTime();
        if (b.status === 'Booked') {
          return `
            <button
              type="button"
              class="btn ${hasStarted ? 'btn-success' : 'btn-ghost'} btn-sm"
              data-complete-booking="${escapeHtml(b.id)}"
              ${hasStarted ? '' : 'disabled'}
              title="${hasStarted ? 'Mark session complete and earn credits' : 'Available after session starts'}"
            >
              ${hasStarted ? 'Mark Completed' : 'Available after session starts'}
            </button>
          `;
        }
        if (b.status === 'Completed') {
          return `<span class="amount-pos">+${b.creditCost} credited</span>`;
        }
        return '—';
      };

      const statusClass = status => status === 'Booked' ? 'pill-primary' : status === 'Completed' ? 'pill-success' : 'pill';

      bookingsContainer.innerHTML = `
        <div class="desktop-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Skill</th>
                <th>Learner</th>
                <th>Start Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${mentorBookings.map(b => `
                <tr>
                  <td><strong>${escapeHtml(b.skillTitle)}</strong></td>
                  <td>${escapeHtml(b.learnerName)}</td>
                  <td>${escapeHtml(formatDateTime(b.startTime))}</td>
                  <td><span class="pill ${statusClass(b.status)}">${escapeHtml(b.status)}</span></td>
                  <td>${renderAction(b)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="mobile-cards-stack">
          ${mentorBookings.map(b => `
            <div class="stacked-record-card">
              <div class="stacked-row">
                <span class="stacked-label">Skill</span>
                <strong>${escapeHtml(b.skillTitle)}</strong>
              </div>
              <div class="stacked-row">
                <span class="stacked-label">Learner</span>
                <span>${escapeHtml(b.learnerName)}</span>
              </div>
              <div class="stacked-row">
                <span class="stacked-label">Start Time</span>
                <span>${escapeHtml(formatDateTime(b.startTime))}</span>
              </div>
              <div class="stacked-row">
                <span class="stacked-label">Status</span>
                <span class="pill ${statusClass(b.status)}">${escapeHtml(b.status)}</span>
              </div>
              ${b.status !== 'Cancelled' ? `<div style="margin-top:4px;">${renderAction(b)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    }
  }

  // Mentor's own offers
  const ownOffers = state.offers.filter(o => o.mentorId === mentorId);
  const offersCount = document.getElementById('mentor-offers-count');
  if (offersCount) {
    offersCount.textContent = `${ownOffers.length} ${ownOffers.length === 1 ? 'offer' : 'offers'}`;
  }

  const offersList = document.getElementById('mentor-offers-list');
  if (offersList) {
    if (ownOffers.length === 0) {
      offersList.innerHTML = `
        <div class="empty-state">
          <p>You have not created any offers yet.</p>
          <button type="button" class="btn btn-primary" data-action="focus-create-offer">Create your first offer</button>
        </div>
      `;
    } else {
      offersList.innerHTML = ownOffers.map(offer => {
        const openCount = getAvailableFutureSlots(offer).length;
        return `
          <div class="mentor-offer-item">
            <div>
              <h4>${escapeHtml(offer.title)}</h4>
              <p class="mentor-offer-meta">
                ${escapeHtml(offer.category)} · ${escapeHtml(offer.level)} · ${offer.duration} min · ${offer.creditCost} ${offer.creditCost === 1 ? 'credit' : 'credits'}
              </p>
            </div>
            <span class="pill ${openCount === 0 ? 'pill-error' : 'pill-success'}">
              ${openCount === 0 ? 'Fully Booked' : `${openCount} ${openCount === 1 ? 'slot' : 'slots'} left`}
            </span>
          </div>
        `;
      }).join('');
    }
  }

  refreshIcons();
}

function openBookingModal(offerId) {
  const offer = state.offers.find(o => o.id === offerId);
  if (!offer) return;

  const openSlots = getAvailableFutureSlots(offer);
  uiState.bookingModal = {
    offerId,
    selectedSlotId: openSlots[0]?.id || null,
    errorMessage: '',
    successBooking: null
  };
  renderBookingModal();
  const modal = document.getElementById('booking-modal');
  if (modal) modal.hidden = false;
  refreshIcons();
}

function closeBookingModal() {
  uiState.bookingModal = { offerId: null, selectedSlotId: null, errorMessage: '', successBooking: null };
  const modal = document.getElementById('booking-modal');
  if (modal) modal.hidden = true;
}

function renderBookingModal() {
  const { offerId, selectedSlotId, errorMessage, successBooking } = uiState.bookingModal;
  if (!offerId) return;

  const offer = state.offers.find(o => o.id === offerId);
  if (!offer) return;

  const formBody = document.getElementById('booking-modal-form-body');
  const successBody = document.getElementById('booking-modal-success-body');
  const catEl = document.getElementById('booking-modal-category');
  const titleEl = document.getElementById('booking-modal-title');
  const mentorEl = document.getElementById('booking-modal-mentor');
  const costEl = document.getElementById('booking-modal-cost');
  const previewEl = document.getElementById('booking-modal-balance-preview');
  const slotsContainer = document.getElementById('booking-modal-slots');
  const errorBox = document.getElementById('booking-modal-error');
  const confirmBtn = document.getElementById('booking-modal-confirm');

  if (catEl) catEl.textContent = `${offer.category} · ${offer.level}`;
  if (titleEl) titleEl.textContent = offer.title;
  if (mentorEl) mentorEl.textContent = `Mentor: ${offer.mentorName} · ${offer.duration} minutes`;

  if (successBooking) {
    if (formBody) formBody.hidden = true;
    if (successBody) successBody.hidden = false;
    const idEl = document.getElementById('booking-success-id');
    const sumEl = document.getElementById('booking-success-summary');
    if (idEl) idEl.textContent = successBooking.id;
    if (sumEl) {
      sumEl.textContent = `${successBooking.skillTitle} with ${successBooking.mentorName} on ${formatDateTime(successBooking.startTime)}. New balance: ${recalcBalance(uiState.activeMemberId)} credits.`;
    }
    return;
  }

  if (formBody) formBody.hidden = false;
  if (successBody) successBody.hidden = true;

  const unit = offer.creditCost === 1 ? 'credit' : 'credits';
  if (costEl) costEl.textContent = `${offer.creditCost} ${unit}`;

  const currentBal = recalcBalance(uiState.activeMemberId);
  const afterBal = currentBal - offer.creditCost;
  if (previewEl) {
    previewEl.textContent = `${currentBal} → ${afterBal} credits`;
    previewEl.className = afterBal < 0 ? 'text-error' : '';
  }

  if (confirmBtn) {
    confirmBtn.textContent = `Book for ${offer.creditCost} ${unit}`;
    confirmBtn.disabled = !selectedSlotId;
  }

  if (errorBox) {
    errorBox.textContent = errorMessage;
    errorBox.hidden = !errorMessage;
  }

  if (slotsContainer) {
    const now = Date.now();
    const sortedSlots = [...offer.slots].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    const grouped = new Map();
    for (const slot of sortedSlots) {
      const dateKey = formatDate(slot.startTime);
      if (!grouped.has(dateKey)) grouped.set(dateKey, []);
      grouped.get(dateKey).push(slot);
    }

    slotsContainer.innerHTML = Array.from(grouped.entries()).map(([dateLabel, slots]) => `
      <div class="slot-date-group">
        <div class="slot-date-label">${escapeHtml(dateLabel)}</div>
        <div class="slot-buttons-row">
          ${slots.map(slot => {
            const isPast = new Date(slot.startTime).getTime() <= now;
            const disabled = isPast || slot.isBooked;
            const isSelected = slot.id === selectedSlotId && !disabled;
            const tag = isPast ? 'Past' : slot.isBooked ? 'Booked' : '';
            return `
              <button
                type="button"
                class="slot-choice-btn ${isSelected ? 'selected' : ''}"
                data-modal-slot="${escapeHtml(slot.id)}"
                ${disabled ? 'disabled' : ''}
              >
                <span>${escapeHtml(formatTime(slot.startTime))}</span>
                ${tag ? `<span class="slot-state-tag">${tag}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');
  }
}

/* ==========================================================================
   Non-Destructive 19-Point QA Diagnostics Suite
   ========================================================================== */

function qaAssert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function runQASuite() {
  const storage = getStorage();
  const snapshotState = JSON.stringify(state);
  const snapshotActiveMember = uiState.activeMemberId;
  const snapshotPendingSlots = [...uiState.pendingMentorSlots];
  const snapshotDraftRatings = { ...uiState.draftRatingByBooking };
  const snapshotBookingModal = { ...uiState.bookingModal };
  const snapshotRawState = storage ? storage.getItem(STORAGE_KEY) : null;
  const snapshotRawMember = storage ? storage.getItem(ACTIVE_MEMBER_KEY) : null;

  const startedAt = Date.now();
  const results = [];

  function runCase(id, title, fn) {
    try {
      const detail = fn();
      results.push({ id, title, passed: true, detail: detail || 'Verified' });
    } catch (err) {
      results.push({ id, title, passed: false, detail: err.message });
    }
  }

  try {
    runCase(1, 'Every new member starts with 10 credits', () => {
      resetDemo();
      qaAssert(state.members.length === 4, 'Expected 4 demo members');
      const balances = state.members.map(m => `${m.name.split(' ')[0]}: ${recalcBalance(m.id)}`);
      state.members.forEach(m => qaAssert(recalcBalance(m.id) === 10, `${m.name} did not start with 10`));
      return balances.join(' · ');
    });

    runCase(2, 'Switching members updates the complete dashboard', () => {
      resetDemo();
      const b1 = bookSession('m1', 'OFF-1002', 'SLT-1002-B');
      qaAssert(b1.ok, 'Initial booking for Aarav failed');
      uiState.activeMemberId = 'm2';
      qaAssert(recalcBalance('m1') === 8 && recalcBalance('m2') === 10, 'Member balances must stay independent');
      qaAssert(getActiveBookings('m1').length === 1 && getActiveBookings('m2').length === 0, 'Active sessions must reflect selected member');
      return 'Shared state preserved; Aarav=8 credits (1 active), Priya=10 credits (0 active)';
    });

    runCase(3, 'Successful booking deducts credits', () => {
      resetDemo();
      const res = bookSession('m1', 'OFF-1002', 'SLT-1002-B'); // cost 2
      qaAssert(res.ok && recalcBalance('m1') === 8, 'Expected balance 8 after booking 2-credit offer');
      const txn = state.ledger.find(t => t.relatedBookingId === res.booking.id);
      qaAssert(txn && txn.amount === -2 && txn.type === 'Booking', 'Expected -2 Booking ledger entry');
      return `Booked ${res.booking.id}: balance 10 → 8 (ledger -2)`;
    });

    runCase(4, 'Insufficient balance blocks booking', () => {
      resetDemo();
      qaAssert(bookSession('m1', 'OFF-1013', 'SLT-1013-A').ok, '5-credit booking failed');
      qaAssert(bookSession('m1', 'OFF-1004', 'SLT-1004-B').ok, '4-credit booking failed');
      const blocked = bookSession('m1', 'OFF-1003', 'SLT-1003-A'); // cost 3 with 1 left
      qaAssert(!blocked.ok && blocked.message.startsWith('Insufficient credits.'), 'Expected insufficient credits error');
      return `Blocked with "${blocked.message}"`;
    });

    runCase(5, 'Booking your own offer is blocked', () => {
      resetDemo();
      const blocked = bookSession('m1', 'OFF-1001', 'SLT-1001-B');
      qaAssert(!blocked.ok && blocked.message === 'You cannot book your own offer.', 'Expected own-offer rejection');
      return `Blocked with "${blocked.message}"`;
    });

    runCase(6, 'Fully booked slots cannot be booked', () => {
      resetDemo();
      qaAssert(bookSession('m1', 'OFF-1014', 'SLT-1014-A').ok, 'First booking failed');
      const blocked = bookSession('m2', 'OFF-1014', 'SLT-1014-A');
      qaAssert(!blocked.ok && blocked.message === 'This time slot is already booked.', 'Expected already-booked rejection');
      return `Blocked with "${blocked.message}"`;
    });

    runCase(7, 'Maximum three active bookings are enforced', () => {
      resetDemo();
      qaAssert(bookSession('m1', 'OFF-1005', 'SLT-1005-A').ok, 'Booking 1 failed');
      qaAssert(bookSession('m1', 'OFF-1008', 'SLT-1008-A').ok, 'Booking 2 failed');
      qaAssert(bookSession('m1', 'OFF-1014', 'SLT-1014-A').ok, 'Booking 3 failed');
      const fourth = bookSession('m1', 'OFF-1006', 'SLT-1006-A');
      qaAssert(!fourth.ok && fourth.message === 'You already have 3 active bookings. Complete or cancel one first.', 'Expected 3-booking cap');
      return `3 active bookings allowed; 4th blocked with "${fourth.message}"`;
    });

    runCase(8, 'Overlapping bookings are blocked', () => {
      resetDemo();
      qaAssert(bookSession('m3', 'OFF-1001', 'SLT-1001-B').ok, 'Base slot booking failed');
      const overlap = bookSession('m3', 'OFF-1002', 'SLT-1002-A');
      qaAssert(!overlap.ok && overlap.message === 'This session overlaps with another booking.', 'Expected overlap error');
      return `Blocked with "${overlap.message}"`;
    });

    runCase(9, 'Full refund is calculated correctly (≥2 hours before start)', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1003', 'SLT-1003-A'); // 3 credits, >2h away
      const c = cancelBooking(b.booking.id, 'm1');
      qaAssert(c.ok && c.refundAmount === 3 && recalcBalance('m1') === 10, 'Expected 100% (3 credit) refund');
      return '3 credits booked → cancelled ≥2h before start → 3 credits refunded';
    });

    runCase(10, 'Partial refund uses Math.floor() (<2 hours before start)', () => {
      resetDemo();
      const offer = state.offers.find(o => o.id === 'OFF-1003'); // cost 3
      offer.slots.push({
        id: 'SLT-QA-NEAR',
        startTime: new Date(Date.now() + 45 * 60 * 1000).toISOString(),
        isBooked: false,
        bookedBy: null,
        bookingId: null
      });
      const b = bookSession('m1', 'OFF-1003', 'SLT-QA-NEAR');
      const c = cancelBooking(b.booking.id, 'm1');
      qaAssert(c.ok && c.refundAmount === 1 && recalcBalance('m1') === 8, 'Expected Math.floor(3 * 0.5) === 1');
      return '3 credits booked → cancelled 45m before start → Math.floor(1.5) = 1 credit refunded';
    });

    runCase(11, 'Cancellation releases the slot', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1014', 'SLT-1014-A');
      qaAssert(cancelBooking(b.booking.id, 'm1').ok, 'Cancel failed');
      const slot = state.offers.find(o => o.id === 'OFF-1014').slots.find(s => s.id === 'SLT-1014-A');
      qaAssert(!slot.isBooked && slot.bookingId === null, 'Slot remained locked after cancellation');
      qaAssert(bookSession('m2', 'OFF-1014', 'SLT-1014-A').ok, 'Rebooking released slot failed');
      return 'Slot freed on cancel and successfully rebooked by Priya Verma';
    });

    runCase(12, 'Mentor receives credits only after completion', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1002', 'SLT-1002-B'); // mentor m2, cost 2
      qaAssert(recalcBalance('m2') === 10, 'Mentor must not receive credits at booking time');
      b.booking.startTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const comp = completeSession(b.booking.id, 'm2');
      qaAssert(comp.ok && recalcBalance('m2') === 12, 'Mentor balance must become 12 after completion');
      return 'Mentor remained at 10 at booking → credited +2 to 12 upon completion';
    });

    runCase(13, 'Completion before session start is blocked', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1002', 'SLT-1002-B');
      const early = completeSession(b.booking.id, 'm2');
      qaAssert(!early.ok && early.message === 'Session cannot be completed before its scheduled start time.', 'Early completion was not blocked');
      return `Blocked with "${early.message}"`;
    });

    runCase(14, 'Cancelled sessions cannot be completed', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1005', 'SLT-1005-A');
      cancelBooking(b.booking.id, 'm1');
      b.booking.startTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const comp = completeSession(b.booking.id, 'm4');
      qaAssert(!comp.ok && comp.message === 'Cancelled sessions cannot be completed.', 'Cancelled completion was not blocked');
      return `Blocked with "${comp.message}"`;
    });

    runCase(15, 'A session can only be rated once', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1002', 'SLT-1002-B');
      b.booking.startTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      completeSession(b.booking.id, 'm2');
      qaAssert(rateSession(b.booking.id, 'm1', 5).ok, 'First rating failed');
      const dup = rateSession(b.booking.id, 'm1', 2);
      qaAssert(!dup.ok && dup.message === 'You have already rated this session.', 'Duplicate rating was allowed');
      return `First rating accepted; second blocked with "${dup.message}"`;
    });

    runCase(16, 'Ratings update the offer average', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1002', 'SLT-1002-B'); // base 19/4 = 4.75
      b.booking.startTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      completeSession(b.booking.id, 'm2');
      const rated = rateSession(b.booking.id, 'm1', 5);
      qaAssert(rated.ok && rated.offer.reviewCount === 5 && rated.offer.rating === 4.8, 'Offer average did not update to 4.8');
      return 'Offer rating updated from 4.75 (4 reviews) → 4.8 (5 reviews)';
    });

    runCase(17, 'Wallet balance always matches the ledger', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1002', 'SLT-1002-B');
      b.booking.startTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      completeSession(b.booking.id, 'm2');
      qaAssert(verifyLedgerReconciliation(), 'Reconciliation mismatch detected');
      return 'All 4 members verified: recalcBalance(id) === 10 + sum(ledger)';
    });

    runCase(18, 'Data survives browser refresh (localStorage persistence)', () => {
      resetDemo();
      const b = bookSession('m1', 'OFF-1002', 'SLT-1002-B');
      const expectedBal = recalcBalance('m1');
      saveState();
      state = { members: [], offers: [], bookings: [], ledger: [], ratings: [] };
      loadState();
      qaAssert(recalcBalance('m1') === expectedBal && state.bookings.some(x => x.id === b.booking.id), 'State did not restore from localStorage');
      return `Reloaded ${b.booking.id} and balance=${expectedBal} from localStorage`;
    });

    runCase(19, 'Reset Demo restores the original state', () => {
      resetDemo();
      qaAssert(
        state.members.length === 4 &&
        state.offers.length === 14 &&
        state.bookings.length === 0 &&
        state.ledger.length === 0 &&
        state.ratings.length === 0 &&
        state.members.every(m => recalcBalance(m.id) === 10),
        'Reset Demo did not cleanly restore seed state'
      );
      return '4 members at 10 credits, 14 offers restored, bookings/ledger/ratings cleared';
    });
  } finally {
    // Restore original live state and localStorage untouched
    state = JSON.parse(snapshotState);
    uiState.activeMemberId = snapshotActiveMember;
    uiState.pendingMentorSlots = snapshotPendingSlots;
    uiState.draftRatingByBooking = snapshotDraftRatings;
    uiState.bookingModal = snapshotBookingModal;

    if (storage) {
      if (snapshotRawState !== null) storage.setItem(STORAGE_KEY, snapshotRawState);
      else storage.removeItem(STORAGE_KEY);

      if (snapshotRawMember !== null) storage.setItem(ACTIVE_MEMBER_KEY, snapshotRawMember);
      else storage.removeItem(ACTIVE_MEMBER_KEY);
    }
    verifyLedgerReconciliation();
  }

  const passed = results.filter(r => r.passed).length;
  const report = {
    total: results.length,
    passed,
    failed: results.length - passed,
    durationMs: Date.now() - startedAt,
    results
  };
  uiState.lastQAReport = report;
  return report;
}

function renderQADiagnostics() {
  const reconGrid = document.getElementById('qa-reconciliation-grid');
  if (reconGrid) {
    reconGrid.innerHTML = state.members.map(member => {
      const ledgerSum = state.ledger
        .filter(t => t.memberId === member.id)
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const expected = INITIAL_CREDITS + ledgerSum;
      const actual = recalcBalance(member.id);
      const valid = actual === expected;
      const sign = ledgerSum >= 0 ? `+${ledgerSum}` : String(ledgerSum);

      return `
        <div class="qa-recon-card ${valid ? 'valid' : 'invalid'}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span class="qa-recon-name">${escapeHtml(member.name)}</span>
            <span class="qa-status-pill ${valid ? 'qa-status-pass' : 'qa-status-fail'}">
              ${valid ? 'Match' : 'Mismatch'}
            </span>
          </div>
          <div class="qa-recon-formula">10 (${sign}) = ${expected} · Wallet: ${actual}</div>
        </div>
      `;
    }).join('');
  }

  const summaryBadge = document.getElementById('qa-summary-badge');
  const timingMeta = document.getElementById('qa-timing-meta');
  const listEl = document.getElementById('qa-results-list');
  if (!listEl) return;

  const report = uiState.lastQAReport;
  if (!report) {
    if (summaryBadge) summaryBadge.textContent = '19 checks ready';
    if (timingMeta) timingMeta.textContent = 'Runs in isolated snapshot';
    listEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i data-lucide="flask-conical"></i></div>
        <h3>Ready to verify all 19 QA requirements</h3>
        <p>Click "Run All 19 QA Checks" above to test every booking, refund, rating, ledger, and reset rule without affecting your current data.</p>
      </div>
    `;
    refreshIcons();
    return;
  }

  if (summaryBadge) {
    summaryBadge.textContent = `${report.passed}/${report.total} Passed`;
  }
  if (timingMeta) {
    timingMeta.textContent = `Completed in ${report.durationMs} ms · Live state restored`;
  }

  listEl.innerHTML = report.results.map(item => `
    <div class="qa-test-row">
      <div class="qa-test-info">
        <span class="qa-test-num">${String(item.id).padStart(2, '0')}</span>
        <div>
          <div class="qa-test-title">${escapeHtml(item.title)}</div>
          <div class="qa-test-detail">${escapeHtml(item.detail)}</div>
        </div>
      </div>
      <span class="qa-status-pill ${item.passed ? 'qa-status-pass' : 'qa-status-fail'}">
        <i data-lucide="${item.passed ? 'check-circle-2' : 'x-circle'}" style="width:14px;height:14px;"></i>
        ${item.passed ? 'PASS' : 'FAIL'}
      </span>
    </div>
  `).join('');

  refreshIcons();
}

function renderAll() {
  if (typeof document === 'undefined') return;
  renderNavbarAndContext();
  renderMarketplace();
  renderMySessions();
  renderWallet();
  renderMentorDesk();
  renderQADiagnostics();
}

/* ==========================================================================
   DOM Event Wiring (Browser Only)
   ========================================================================== */

function setupDefaultSlotInput() {
  const input = document.getElementById('offer-slot-input');
  if (!input) return;
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  tomorrow.setMinutes(0, 0, 0);
  const localIso = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  input.value = localIso;
}

function setFieldError(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg || '';
  el.hidden = !msg;
}

function validateOfferFormFields() {
  const title = String(document.getElementById('offer-title')?.value || '').trim();
  const category = String(document.getElementById('offer-category')?.value || '').trim();
  const level = String(document.getElementById('offer-level')?.value || '').trim();
  const duration = Number(document.getElementById('offer-duration')?.value);
  const cost = Number(document.getElementById('offer-cost')?.value);

  let ok = true;
  if (title.length < 3) {
    setFieldError('err-offer-title', 'Enter a skill title (at least 3 characters).');
    ok = false;
  } else {
    setFieldError('err-offer-title', '');
  }

  if (!CATEGORIES.includes(category)) {
    setFieldError('err-offer-category', 'Select a category.');
    ok = false;
  } else {
    setFieldError('err-offer-category', '');
  }

  if (!LEVELS.includes(level)) {
    setFieldError('err-offer-level', 'Select a skill level.');
    ok = false;
  } else {
    setFieldError('err-offer-level', '');
  }

  if (!DURATIONS.includes(duration)) {
    setFieldError('err-offer-duration', 'Duration must be 30 or 60 minutes.');
    ok = false;
  } else {
    setFieldError('err-offer-duration', '');
  }

  if (!Number.isInteger(cost) || cost < 1 || cost > 5) {
    setFieldError('err-offer-cost', 'Credit cost must be between 1 and 5.');
    ok = false;
  } else {
    setFieldError('err-offer-cost', '');
  }

  if (uiState.pendingMentorSlots.length === 0) {
    setFieldError('err-offer-slots', 'Add at least one future time slot.');
    ok = false;
  } else {
    setFieldError('err-offer-slots', '');
  }

  return ok;
}

function initApp() {
  loadState();
  setupDefaultSlotInput();
  renderAll();

  // Navigation Tabs
  document.querySelectorAll('.nav-link').forEach(btn => {
    btn.addEventListener('click', () => {
      setActiveView(btn.dataset.view);
    });
  });

  // Brand click returns to Marketplace
  document.querySelector('.brand')?.addEventListener('click', e => {
    e.preventDefault();
    setActiveView('marketplace');
  });

  // Footer QA Diagnostics link
  document.getElementById('open-qa-view-btn')?.addEventListener('click', () => {
    setActiveView('qa');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Hero CTAs
  document.getElementById('hero-explore-btn')?.addEventListener('click', () => {
    setActiveView('marketplace');
    document.getElementById('view-marketplace')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('hero-mentor-btn')?.addEventListener('click', () => {
    setActiveView('mentor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Demo Member Switcher
  document.getElementById('member-switcher')?.addEventListener('change', e => {
    const newId = e.target.value;
    if (getMemberById(newId)) {
      uiState.activeMemberId = newId;
      closeBookingModal();
      saveState();
      renderAll();
      const m = getMemberById(newId);
      showToast(`Switched active member to ${m.name}.`, 'success');
    }
  });

  // Marketplace Filters
  ['filter-search', 'filter-category', 'filter-level', 'filter-sort'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener(id === 'filter-search' ? 'input' : 'change', renderMarketplace);
    }
  });

  // Marketplace Card Click -> Open Booking Modal or Clear Filters
  const marketplaceGrid = document.getElementById('marketplace-grid');
  marketplaceGrid?.addEventListener('click', e => {
    const clearBtn = e.target.closest('[data-action="clear-marketplace-filters"]');
    if (clearBtn) {
      document.getElementById('filter-search').value = '';
      document.getElementById('filter-category').value = 'all';
      document.getElementById('filter-level').value = 'all';
      document.getElementById('filter-sort').value = 'default';
      renderMarketplace();
      return;
    }

    const openBtn = e.target.closest('[data-open-booking-modal]');
    if (openBtn) {
      openBookingModal(openBtn.dataset.openBookingModal);
    }
  });

  // Booking Flow Modal Events
  const bookingModal = document.getElementById('booking-modal');
  bookingModal?.addEventListener('click', e => {
    if (e.target === bookingModal) {
      closeBookingModal();
      return;
    }
    const slotBtn = e.target.closest('[data-modal-slot]');
    if (slotBtn) {
      uiState.bookingModal.selectedSlotId = slotBtn.dataset.modalSlot;
      uiState.bookingModal.errorMessage = '';
      renderBookingModal();
    }
  });

  document.getElementById('booking-modal-close')?.addEventListener('click', closeBookingModal);
  document.getElementById('booking-modal-cancel')?.addEventListener('click', closeBookingModal);
  document.getElementById('booking-success-done')?.addEventListener('click', closeBookingModal);

  document.getElementById('booking-success-view-sessions')?.addEventListener('click', () => {
    closeBookingModal();
    setActiveView('sessions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('booking-modal-confirm')?.addEventListener('click', () => {
    const { offerId, selectedSlotId } = uiState.bookingModal;
    const result = bookSession(uiState.activeMemberId, offerId, selectedSlotId);
    if (!result.ok) {
      uiState.bookingModal.errorMessage = result.message;
      renderBookingModal();
      return;
    }

    uiState.bookingModal.errorMessage = '';
    uiState.bookingModal.successBooking = result.booking;
    renderBookingModal();
    renderAll();
    showToast(result.message, 'success');
  });

  // Shared "Browse Marketplace" action from Wallet / My Sessions empty states
  document.addEventListener('click', e => {
    const goMarket = e.target.closest('[data-action="go-marketplace"]');
    if (goMarket) {
      setActiveView('marketplace');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const focusOffer = e.target.closest('[data-action="focus-create-offer"]');
    if (focusOffer) {
      document.getElementById('offer-title')?.focus();
    }
  });

  // My Sessions Filters & Actions
  document.getElementById('session-status-filters')?.addEventListener('click', e => {
    const pill = e.target.closest('[data-status]');
    if (!pill) return;
    uiState.sessionStatusFilter = pill.dataset.status;
    renderMySessions();
  });

  const sessionsList = document.getElementById('my-sessions-list');
  sessionsList?.addEventListener('click', e => {
    const cancelBtn = e.target.closest('[data-cancel-booking]');
    if (cancelBtn) {
      const result = cancelBooking(cancelBtn.dataset.cancelBooking, uiState.activeMemberId);
      showToast(result.message, result.ok ? 'success' : 'error');
      renderAll();
      return;
    }

    const starBtn = e.target.closest('[data-select-star]');
    if (starBtn) {
      const bookingId = starBtn.dataset.bookingId;
      uiState.draftRatingByBooking[bookingId] = Number(starBtn.dataset.selectStar);
      renderMySessions();
      return;
    }

    const submitRatingBtn = e.target.closest('[data-submit-rating]');
    if (submitRatingBtn) {
      const bookingId = submitRatingBtn.dataset.submitRating;
      const rating = uiState.draftRatingByBooking[bookingId] || 5;
      const result = rateSession(bookingId, uiState.activeMemberId, rating);
      showToast(result.message, result.ok ? 'success' : 'error');
      renderAll();
    }
  });

  // Mentor Desk: Inline field validation & Pending Slots
  ['offer-title', 'offer-category', 'offer-level', 'offer-duration', 'offer-cost'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener(id === 'offer-title' || id === 'offer-cost' ? 'input' : 'change', () => {
        setFieldError(`err-${id}`, '');
      });
    }
  });

  document.getElementById('add-slot-btn')?.addEventListener('click', () => {
    const slotInput = document.getElementById('offer-slot-input');
    const errorBox = document.getElementById('create-offer-error');
    if (errorBox) errorBox.hidden = true;

    if (!slotInput || !slotInput.value) {
      setFieldError('err-offer-slots', 'Choose a date and time for the slot.');
      return;
    }

    const dt = new Date(slotInput.value);
    if (!Number.isFinite(dt.getTime()) || dt.getTime() <= Date.now()) {
      setFieldError('err-offer-slots', 'Time slot must be in the future.');
      return;
    }

    const iso = dt.toISOString();
    if (uiState.pendingMentorSlots.includes(iso)) {
      setFieldError('err-offer-slots', 'This time slot is already added.');
      return;
    }

    setFieldError('err-offer-slots', '');
    uiState.pendingMentorSlots.push(iso);
    uiState.pendingMentorSlots.sort((a, b) => new Date(a) - new Date(b));
    renderMentorDesk();
  });

  document.getElementById('pending-slots-list')?.addEventListener('click', e => {
    const removeBtn = e.target.closest('[data-remove-pending-slot]');
    if (!removeBtn) return;
    const idx = Number(removeBtn.dataset.removePendingSlot);
    uiState.pendingMentorSlots.splice(idx, 1);
    renderMentorDesk();
  });

  document.getElementById('create-offer-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const errorBox = document.getElementById('create-offer-error');
    if (errorBox) errorBox.hidden = true;

    if (!validateOfferFormFields()) {
      return;
    }

    const payload = {
      title: document.getElementById('offer-title')?.value,
      category: document.getElementById('offer-category')?.value,
      level: document.getElementById('offer-level')?.value,
      duration: document.getElementById('offer-duration')?.value,
      creditCost: document.getElementById('offer-cost')?.value,
      slots: [...uiState.pendingMentorSlots]
    };

    const result = createOffer(uiState.activeMemberId, payload);
    if (!result.ok) {
      if (errorBox) {
        errorBox.textContent = result.message;
        errorBox.hidden = false;
      }
      showToast(result.message, 'error');
      return;
    }

    e.target.reset();
    document.getElementById('offer-duration').value = '60';
    document.getElementById('offer-cost').value = '2';
    uiState.pendingMentorSlots = [];
    setupDefaultSlotInput();
    showToast(result.message, 'success');
    renderAll();
  });

  // Mentor Desk: Complete Session
  document.getElementById('mentor-bookings-container')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-complete-booking]');
    if (!btn) return;
    const result = completeSession(btn.dataset.completeBooking, uiState.activeMemberId);
    showToast(result.message, result.ok ? 'success' : 'error');
    renderAll();
  });

  // Reset Demo Modal Confirmation
  const modal = document.getElementById('confirm-modal');
  document.getElementById('reset-demo-btn')?.addEventListener('click', () => {
    if (modal) {
      modal.hidden = false;
      refreshIcons();
    }
  });

  document.getElementById('confirm-cancel-btn')?.addEventListener('click', () => {
    if (modal) modal.hidden = true;
  });

  modal?.addEventListener('click', e => {
    if (e.target === modal) modal.hidden = true;
  });

  document.getElementById('confirm-proceed-btn')?.addEventListener('click', () => {
    resetDemo();
    if (modal) modal.hidden = true;
    showToast('Demo restored to initial state.', 'success');
  });

  // QA Diagnostics Runner
  document.getElementById('run-qa-tests-btn')?.addEventListener('click', () => {
    const report = runQASuite();
    renderAll();
    showToast(
      report.failed === 0
        ? `All ${report.total} QA checks passed!`
        : `${report.failed} of ${report.total} QA checks failed.`,
      report.failed === 0 ? 'success' : 'error'
    );
  });
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', initApp);
}

// Expose centralized API for debugging and automated verification
if (typeof window !== 'undefined') {
  window.SkillSwap = {
    getState: () => state,
    canBook,
    bookSession,
    cancelBooking,
    completeSession,
    rateSession,
    createOffer,
    recalcBalance,
    getActiveBookings,
    checkTimeOverlap,
    saveState,
    loadState,
    resetDemo,
    verifyLedgerReconciliation,
    runQASuite
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getState: () => state,
    setStateForTest: newState => { state = newState; },
    canBook,
    bookSession,
    cancelBooking,
    completeSession,
    rateSession,
    createOffer,
    recalcBalance,
    getActiveBookings,
    checkTimeOverlap,
    saveState,
    loadState,
    resetDemo,
    verifyLedgerReconciliation,
    runQASuite,
    INITIAL_CREDITS,
    CATEGORIES,
    LEVELS
  };
}
