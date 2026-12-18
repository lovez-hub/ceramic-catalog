import {initSlider} from './slider.js';
import {initReviews} from './reviews/reviews.js';

document.querySelectorAll('[data-slider]').forEach((slider) => initSlider(slider));

const reviewsRoot = document.querySelector('[data-reviews]');

if (reviewsRoot) {
    initReviews(reviewsRoot);
}
