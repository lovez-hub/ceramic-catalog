export const CATEGORIES = ['workshop', 'purchase', 'visit'];
export const MIN_RATING = 1;
export const MAX_RATING = 5;
export const AUTHOR_MAX_LENGTH = 40;
export const TEXT_MIN_LENGTH = 10;
export const TEXT_MAX_LENGTH = 500;

export const DEFAULT_FILTER = Object.freeze({query: '', minRating: 0});

function createId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isValidRating(value) {
    return Number.isInteger(value) && value >= MIN_RATING && value <= MAX_RATING;
}

export function validateReviewInput(input) {
    const author = String(input.author ?? '').trim();
    const text = String(input.text ?? '').trim();
    const category = String(input.category ?? '');
    const rating = Number(input.rating);
    const errors = {};

    if (author === '') {
        errors.author = 'Enter your name. A name made only of spaces does not count.';
    } else if (author.length > AUTHOR_MAX_LENGTH) {
        errors.author = `Keep the name within ${AUTHOR_MAX_LENGTH} characters.`;
    }

    if (!CATEGORIES.includes(category)) {
        errors.category = 'Choose what you are reviewing.';
    }

    if (!isValidRating(rating)) {
        errors.rating = `Choose a rating from ${MIN_RATING} to ${MAX_RATING}.`;
    }

    if (text === '') {
        errors.text = 'Write a few words about your experience. Spaces alone do not count.';
    } else if (text.length < TEXT_MIN_LENGTH) {
        errors.text = `The review is too short: at least ${TEXT_MIN_LENGTH} characters, now ${text.length}.`;
    } else if (text.length > TEXT_MAX_LENGTH) {
        errors.text = `The review is too long: at most ${TEXT_MAX_LENGTH} characters, now ${text.length}.`;
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
        value: {author, text, category, rating},
    };
}

export function createReview(value, now = new Date()) {
    return {
        id: createId(),
        author: value.author,
        text: value.text,
        category: value.category,
        rating: value.rating,
        createdAt: now.toISOString(),
    };
}

export function isReview(item) {
    if (typeof item !== 'object' || item === null) {
        return false;
    }

    const {id, author, text, category, rating, createdAt} = item;

    return typeof id === 'string' && id !== ''
        && typeof author === 'string' && author.trim() !== '' && author.length <= AUTHOR_MAX_LENGTH
        && typeof text === 'string' && text.trim().length >= TEXT_MIN_LENGTH && text.length <= TEXT_MAX_LENGTH
        && CATEGORIES.includes(category)
        && isValidRating(rating)
        && typeof createdAt === 'string' && !Number.isNaN(Date.parse(createdAt));
}

export function addReview(reviews, review) {
    return [review, ...reviews];
}

export function removeReview(reviews, id) {
    return reviews.filter((review) => review.id !== id);
}

export function normalizeFilter(input) {
    const minRating = Number(input.minRating);

    return {
        query: String(input.query ?? '').trim().toLowerCase(),
        minRating: isValidRating(minRating) ? minRating : 0,
    };
}

export function isFilterActive(filter) {
    return filter.query !== DEFAULT_FILTER.query || filter.minRating !== DEFAULT_FILTER.minRating;
}

export function matchesFilter(review, filter) {
    const matchesQuery = filter.query === ''
        || review.author.toLowerCase().includes(filter.query)
        || review.text.toLowerCase().includes(filter.query);

    return matchesQuery && review.rating >= filter.minRating;
}

export function filterReviews(reviews, filter) {
    return reviews.filter((review) => matchesFilter(review, filter));
}
