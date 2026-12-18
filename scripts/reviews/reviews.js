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
import {loadReviews, saveReviews} from './storage.js';
import {createReviewsView} from './view.js';

export function initReviews(root) {
    const view = createReviewsView(root);
    const loaded = loadReviews();

    let reviews = loaded.reviews;
    let filter = DEFAULT_FILTER;

    if (loaded.error) {
        view.showAlert(`${loaded.error} You can keep adding reviews.`);
    }

    function render() {
        view.renderReviews(filterReviews(reviews, filter), reviews.length);
    }

    function commit(nextReviews) {
        reviews = nextReviews;
        const result = saveReviews(reviews);

        if (result.ok) {
            view.hideAlert();
        } else {
            view.showAlert(result.error);
        }

        render();
    }

    function handleSubmit(input, nativeErrors) {
        const {isValid, errors, value} = validateReviewInput(input);
        const allErrors = {...nativeErrors, ...errors};

        if (!isValid || Object.keys(allErrors).length > 0) {
            view.showFieldErrors(allErrors);
            view.showStatus('The review was not added. Please fix the highlighted fields.');
            return;
        }

        const review = createReview(value);
        commit(addReview(reviews, review));
        view.resetForm();
        view.showStatus(matchesFilter(review, filter)
            ? 'Thank you! Your review was added.'
            : 'Thank you! Your review was added but is hidden by the current filters. Reset them to see it.');
    }

    function handleDelete(id) {
        const visibleIndex = view.getVisibleIndex(id);

        commit(removeReview(reviews, id));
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

    render();
}
