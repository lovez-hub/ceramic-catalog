import {MAX_RATING} from './model.js';

const CATEGORY_LABELS = {
    workshop: 'Workshop',
    purchase: 'Purchase',
    visit: 'Studio visit',
};

const EMPTY_LIST_MESSAGE = 'No reviews yet. Be the first to tell how your visit went.';
const NO_MATCHES_MESSAGE = 'No reviews match the search or rating. Try other words or reset the filters.';

const dateFormatter = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});

function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    element.className = className;

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function createReviewElement(review) {
    const item = createElement('li', 'review');
    item.dataset.id = review.id;

    const header = createElement('div', 'review__header');
    const author = createElement('p', 'review__author', review.author);
    const rating = createElement('p', 'review__rating');
    const stars = createElement('span', 'review__stars', '★'.repeat(review.rating) + '☆'.repeat(MAX_RATING - review.rating));
    stars.setAttribute('aria-hidden', 'true');
    rating.append(stars, createElement('span', 'visually-hidden', `Rated ${review.rating} out of ${MAX_RATING}`));
    header.append(author, rating);

    const meta = createElement('p', 'review__meta', `${CATEGORY_LABELS[review.category]} · `);
    const date = createElement('time', 'review__date', dateFormatter.format(new Date(review.createdAt)));
    date.dateTime = review.createdAt;
    meta.append(date);

    const text = createElement('p', 'review__text', review.text);

    const deleteButton = createElement('button', 'review__delete', 'Delete');
    deleteButton.type = 'button';
    deleteButton.dataset.action = 'delete';
    deleteButton.setAttribute('aria-label', `Delete review by ${review.author}`);

    item.append(header, meta, text, deleteButton);
    return item;
}

export function createReviewsView(root) {
    const form = root.querySelector('[data-reviews-form]');
    const filterForm = root.querySelector('[data-reviews-filter]');
    const list = root.querySelector('[data-reviews-list]');
    const emptyMessage = root.querySelector('[data-reviews-empty]');
    const count = root.querySelector('[data-reviews-count]');
    const status = root.querySelector('[data-reviews-status]');
    const alert = root.querySelector('[data-reviews-alert]');
    const fieldNames = ['author', 'category', 'rating', 'text'];
    let statusTimer = null;

    function getErrorElement(name) {
        return form.querySelector(`[data-error-for="${name}"]`);
    }

    function renderReviews(visibleReviews, totalCount) {
        list.replaceChildren(...visibleReviews.map(createReviewElement));
        list.hidden = visibleReviews.length === 0;

        if (totalCount === 0) {
            emptyMessage.textContent = EMPTY_LIST_MESSAGE;
        } else if (visibleReviews.length === 0) {
            emptyMessage.textContent = NO_MATCHES_MESSAGE;
        }

        emptyMessage.hidden = visibleReviews.length > 0;
        count.textContent = totalCount === 0
            ? ''
            : `Showing ${visibleReviews.length} of ${totalCount} ${totalCount === 1 ? 'review' : 'reviews'}`;
    }

    function readForm() {
        return Object.fromEntries(new FormData(form));
    }

    function getNativeErrors() {
        const errors = {};

        for (const name of fieldNames) {
            const control = form.elements.namedItem(name);

            if (control && !control.validity.valid) {
                errors[name] = control.validationMessage;
            }
        }

        return errors;
    }

    function showFieldErrors(errors) {
        for (const name of fieldNames) {
            const control = form.elements.namedItem(name);
            const message = errors[name] ?? '';

            getErrorElement(name).textContent = message;
            control.setAttribute('aria-invalid', String(message !== ''));
        }

        const firstInvalidName = fieldNames.find((name) => errors[name]);

        if (firstInvalidName) {
            form.elements.namedItem(firstInvalidName).focus();
        }
    }

    function setBusy(busy) {
        for (const control of form.elements) control.disabled = busy;
        for (const button of list.querySelectorAll('button')) button.disabled = busy;
        form.setAttribute('aria-busy', String(busy));
    }

    function resetForm() {
        form.reset();
        showFieldErrors({});
    }

    function readFilter() {
        return Object.fromEntries(new FormData(filterForm));
    }

    function getVisibleIndex(id) {
        return Array.from(list.children).findIndex((item) => item.dataset.id === id);
    }

    function focusReviewAt(index) {
        const buttons = list.querySelectorAll('[data-action="delete"]');

        if (buttons.length > 0) {
            buttons[Math.min(index, buttons.length - 1)].focus();
        } else {
            emptyMessage.focus();
        }
    }

    function showStatus(message) {
        clearTimeout(statusTimer);
        status.textContent = '';
        statusTimer = setTimeout(() => {
            status.textContent = message;
        }, 100);
    }

    function clearStatus() {
        clearTimeout(statusTimer);
        status.textContent = '';
    }

    function showAlert(message) {
        alert.textContent = message;
        alert.hidden = false;
    }

    function hideAlert() {
        alert.textContent = '';
        alert.hidden = true;
    }

    function onSubmit(handler) {
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            handler(readForm(), getNativeErrors());
        });
    }

    function onDelete(handler) {
        list.addEventListener('click', (event) => {
            const button = event.target.closest('[data-action="delete"]');

            if (button && list.contains(button)) {
                handler(button.closest('[data-id]').dataset.id);
            }
        });
    }

    function onFilterChange(handler) {
        filterForm.addEventListener('input', () => handler(readFilter()));
        filterForm.addEventListener('submit', (event) => {
            event.preventDefault();
            handler(readFilter());
        });
    }

    function onFilterReset(handler) {
        filterForm.addEventListener('reset', () => handler());
    }

    return {
        renderReviews,
        showFieldErrors,
        setBusy,
        resetForm,
        getVisibleIndex,
        focusReviewAt,
        showStatus,
        clearStatus,
        showAlert,
        hideAlert,
        onSubmit,
        onDelete,
        onFilterChange,
        onFilterReset,
    };
}
