const VISIBLE_SLIDE_CLASS = 'slider__slide--visible';

function readSlidesPerView(root, slideCount) {
    const value = Number.parseInt(getComputedStyle(root).getPropertyValue('--slides-per-view'), 10);

    if (!Number.isInteger(value) || value < 1) {
        return 1;
    }

    return Math.min(value, slideCount);
}

function createDot(index, total) {
    const dot = document.createElement('button');
    dot.className = 'slider__dot';
    dot.type = 'button';
    dot.dataset.index = String(index);
    dot.setAttribute('aria-label', `Show position ${index + 1} of ${total}`);
    return dot;
}

export function initSlider(root) {
    const slides = Array.from(root.querySelectorAll('[data-slider-slide]'));
    const prevButton = root.querySelector('[data-slider-prev]');
    const nextButton = root.querySelector('[data-slider-next]');
    const dotsContainer = root.querySelector('[data-slider-dots]');

    if (slides.length === 0 || !prevButton || !nextButton || !dotsContainer) {
        return;
    }

    let currentIndex = 0;
    let slidesPerView = readSlidesPerView(root, slides.length);

    slides.forEach((slide, index) => {
        slide.setAttribute('role', 'group');
        slide.setAttribute('aria-roledescription', 'slide');
        slide.setAttribute('aria-label', `${index + 1} of ${slides.length}`);
    });

    function getLastIndex() {
        return slides.length - slidesPerView;
    }

    function renderDots() {
        const positionCount = getLastIndex() + 1;
        const dots = Array.from({length: positionCount}, (item, index) => createDot(index, positionCount));
        dotsContainer.replaceChildren(...dots);
    }

    function update() {
        slides.forEach((slide, index) => {
            const isVisible = index >= currentIndex && index < currentIndex + slidesPerView;
            slide.classList.toggle(VISIBLE_SLIDE_CLASS, isVisible);
            slide.setAttribute('aria-hidden', String(!isVisible));
        });

        Array.from(dotsContainer.children).forEach((dot, index) => {
            if (index === currentIndex) {
                dot.setAttribute('aria-current', 'true');
            } else {
                dot.removeAttribute('aria-current');
            }
        });

        prevButton.disabled = currentIndex === 0;
        nextButton.disabled = currentIndex === getLastIndex();
    }

    function goTo(index) {
        const focusedButton = document.activeElement;
        currentIndex = Math.min(Math.max(index, 0), getLastIndex());
        update();

        if (focusedButton === prevButton && prevButton.disabled) {
            nextButton.focus();
        } else if (focusedButton === nextButton && nextButton.disabled) {
            prevButton.focus();
        }
    }

    function handleResize() {
        const nextSlidesPerView = readSlidesPerView(root, slides.length);

        if (nextSlidesPerView === slidesPerView) {
            return;
        }

        slidesPerView = nextSlidesPerView;
        currentIndex = Math.min(currentIndex, getLastIndex());
        renderDots();
        update();
    }

    prevButton.addEventListener('click', () => goTo(currentIndex - 1));
    nextButton.addEventListener('click', () => goTo(currentIndex + 1));

    dotsContainer.addEventListener('click', (event) => {
        const dot = event.target.closest('.slider__dot');

        if (dot && dotsContainer.contains(dot)) {
            goTo(Number(dot.dataset.index));
        }
    });

    window.addEventListener('resize', handleResize);

    renderDots();
    update();
}
