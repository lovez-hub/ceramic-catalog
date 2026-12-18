import {isReview} from './model.js';

export const STORAGE_KEY = 'ceramic:reviews';

function pickReviewFields({id, author, text, category, rating, createdAt}) {
    return {id, author, text, category, rating, createdAt};
}

export function loadReviews() {
    let raw;

    try {
        raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
        return {
            reviews: [],
            error: 'Saved reviews could not be read because this browser blocks local storage.',
        };
    }

    if (raw === null) {
        return {reviews: [], error: null};
    }

    let data;

    try {
        data = JSON.parse(raw);
    } catch {
        return {
            reviews: [], raw,
            error: 'Saved reviews were damaged and could not be restored, so the list starts empty.',
        };
    }

    if (!Array.isArray(data)) {
        return {
            reviews: [], raw,
            error: 'Saved reviews have an unexpected format, so the list starts empty.',
        };
    }

    const seenIds = new Set();
    const reviews = [];

    for (const item of data) {
        if (isReview(item) && !seenIds.has(item.id)) {
            seenIds.add(item.id);
            reviews.push(pickReviewFields(item));
        }
    }

    const skippedCount = data.length - reviews.length;

    return {
        reviews,
        raw: skippedCount ? raw : undefined,
        error: skippedCount > 0
            ? `${skippedCount} saved ${skippedCount === 1 ? 'review was' : 'reviews were'} damaged and skipped.`
            : null,
    };
}

function commit(update) {
    const current = loadReviews();
    if (current.error && current.raw === undefined) {
        return {ok: false, error: current.error};
    }

    if (current.raw !== undefined) {
        const prefix = STORAGE_KEY + '.backup.';
        const saved = Object.keys(window.localStorage).some((key) =>
            key.startsWith(prefix) && window.localStorage.getItem(key) === current.raw);
        if (!saved) {
            window.localStorage.setItem(prefix + crypto.randomUUID(), current.raw);
        }
    }

    const reviews = update(current.reviews);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    return {ok: true, reviews};
}

export async function updateReviews(update) {
    try {
        return globalThis.navigator?.locks
            ? await navigator.locks.request(STORAGE_KEY, () => commit(update))
            : commit(update);
    } catch {
        return {
            ok: false,
            error: 'Changes were not saved. Check browser storage and try again.',
        };
    }
}
