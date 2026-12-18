import {
    DEFAULT_FILTER,
    addReview,
    createReview,
    filterReviews,
    isFilterActive,
    matchesFilter,
    normalizeFilter,
    removeReview,
    validateReviewInput,
} from './model.js';
import {loadReviews, STORAGE_KEY, updateReviews} from './storage.js';
import {createReviewsView} from './view.js';

export function initReviews(root) {
    const view = createReviewsView(root);
    let reviews = [];
    let filter = DEFAULT_FILTER;
    let saving = false;

    function load() {
        const loaded = loadReviews();
        reviews = loaded.reviews;
        if (loaded.error) {
            view.showAlert(loaded.error);
        } else {
            view.hideAlert();
        }
        render();
    }

    function render() {
        view.renderReviews(filterReviews(reviews, filter), reviews.length);
    }

    async function commit(update) {
        if (saving) return false;
        saving = true;
        view.setBusy(true);
        view.clearStatus();
        try {
            const result = await updateReviews(update);
            if (!result.ok) {
                view.showAlert(result.error);
                return false;
            }
            reviews = result.reviews;
            view.hideAlert();
            render();
            return true;
        } finally {
            saving = false;
            view.setBusy(false);
        }
    }

    async function handleSubmit(input, nativeErrors) {
        const {isValid, errors, value} = validateReviewInput(input);
        const allErrors = {...nativeErrors, ...errors};

        if (!isValid || Object.keys(allErrors).length > 0) {
            view.showFieldErrors(allErrors);
            view.showStatus('The review was not added. Please fix the highlighted fields.');
            return;
        }

        const review = createReview(value);
        if (!await commit((current) => addReview(current, review))) return;
        view.resetForm();
        view.showStatus(matchesFilter(review, filter)
            ? 'Thank you! Your review was added.'
            : 'Thank you! Your review was added but is hidden by the current filters. Reset them to see it.');
    }

    async function handleDelete(id) {
        const visibleIndex = view.getVisibleIndex(id);

        if (!await commit((current) => removeReview(current, id))) return;
        view.showStatus('The review was deleted.');
        view.focusReviewAt(visibleIndex);
    }

    function handleFilterChange(input) {
        filter = normalizeFilter(input);
        view.clearStatus();
        render();
    }

    function handleFilterReset() {
        if (isFilterActive(filter)) {
            view.showStatus('Filters were reset. All reviews are shown.');
        } else {
            view.clearStatus();
        }

        filter = DEFAULT_FILTER;
        render();
    }

    view.onSubmit(handleSubmit);
    view.onDelete(handleDelete);
    view.onFilterChange(handleFilterChange);
    view.onFilterReset(handleFilterReset);

    window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) load();
    });
    load();
}
