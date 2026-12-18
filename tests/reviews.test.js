import assert from 'node:assert/strict';
import test from 'node:test';
import {addReview, createReview, filterReviews, isReview, normalizeFilter, removeReview, validateReviewInput} from '../scripts/reviews/model.js';
import {loadReviews, STORAGE_KEY, updateReviews} from '../scripts/reviews/storage.js';

const input = {author: ' Mia ', text: ' A lovely visit ', category: 'visit', rating: '5'};
const review = createReview(validateReviewInput(input).value);

test('form normalization preserves valid reviews and rejects fractional ratings', () => {
    assert.equal(review.author, 'Mia');
    assert.equal(review.text, 'A lovely visit');
    assert.equal(isReview(review), true);
    for (const rating of ['0', '6', '1.2', '', 'NaN']) {
        assert.equal(validateReviewInput({...input, rating}).isValid, false);
    }
});

test('filtering by author and rating does not mutate the source', () => {
    const other = {...review, id: 'b', rating: 2};
    const all = addReview([review], other);
    const filter = normalizeFilter({query: ' MIA ', minRating: 4});
    assert.deepEqual(filterReviews(all, filter), [review]);
    assert.deepEqual(removeReview(all, review.id), [other]);
    assert.deepEqual(all, [other, review]);
});

function storage(t, initial) {
    const localStorage = {
        [STORAGE_KEY]: initial,
        getItem(key) { return this[key] ?? null; },
        setItem(key, value) { this[key] = value; },
    };
    globalThis.window = {localStorage};
    t.after(() => { delete globalThis.window; });
    return localStorage;
}

test('saving preserves valid rows and an exact backup of unreadable entries', async (t) => {
    const original = JSON.stringify([review, review, null]);
    const local = storage(t, original);
    const next = {...review, id: 'next'};
    assert.deepEqual(loadReviews().reviews, [review]);
    assert.equal((await updateReviews((rows) => addReview(rows, next))).ok, true);
    assert.deepEqual(loadReviews().reviews, [next, review]);
    assert.ok(Object.entries(local).some(([key, value]) => key.startsWith(STORAGE_KEY + '.backup.') && value === original));
});

test('failed backup never replaces the damaged source', async (t) => {
    const local = storage(t, '[invalid');
    local.setItem = (key, value) => {
        if (key !== STORAGE_KEY) throw new Error('Quota exceeded');
        local[key] = value;
    };
    const result = await updateReviews(() => [review]);
    assert.equal(result.ok, false);
    assert.equal(local[STORAGE_KEY], '[invalid');
});
