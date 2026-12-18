import {isReview} from './model.js';

const STORAGE_KEY = 'ceramic:reviews';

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
            reviews: [],
            error: 'Saved reviews were damaged and could not be restored, so the list starts empty.',
        };
    }

    if (!Array.isArray(data)) {
        return {
            reviews: [],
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
        error: skippedCount > 0
            ? `${skippedCount} saved ${skippedCount === 1 ? 'review was' : 'reviews were'} damaged and skipped.`
            : null,
    };
}

export function saveReviews(reviews) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
        return {ok: true, error: null};
    } catch {
        return {
            ok: false,
            error: 'Changes could not be saved in this browser and will be lost after reloading the page.',
        };
    }
}
