class TestimonialCarousel {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        this.currentIndex = 0;
        this.testimonials = [];
        this.options = {
            autoPlay: true,
            autoPlayInterval: 5000,
            showDots: true,
            showArrows: false,
            slidesPerView: 1,
            spaceBetween: 20,
            ...options
        };
        
        this.init();
    }

    async init() {
        await this.loadTestimonials();
        this.createCarousel();
        this.setupResponsive();
        this.setupEventListeners();
        
        if (this.options.autoPlay) {
            this.startAutoPlay();
        }
    }

    async loadTestimonials() {
        const sheetUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vScjxLgYnP6zvbpI6BhCeHOKlc44U8M5bi9TvqCGZeLxVik9U6b53ph5VR8qoO-vUjzRFHrfBSOnR0Z/pub?output=csv';
        
        try {
            const response = await fetch(sheetUrl);
            const csvText = await response.text();
            this.testimonials = this.parseCSV(csvText);
        } catch (error) {
            console.error('Error loading testimonials:', error);
            this.testimonials = [];
        }
    }

    parseCSV(csvText) {
        const rows = csvText.split("\n").filter(row => row.trim() !== "");
        if (rows.length === 0) return [];

        const headers = rows[0].match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g).map(header =>
            header.replace(/(^"|"$)/g, "").trim()
        );

        return rows.slice(1).map(row => {
            const values = row.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g).map(value =>
                value.replace(/(^"|"$)/g, "").trim()
            );

            return headers.reduce((acc, header, index) => {
                acc[header.toLowerCase()] = values[index] || "";
                return acc;
            }, {});
        });
    }

    createCarousel() {
        // Calculate number of pages for dots
        const numPages = Math.ceil(this.testimonials.length / this.options.slidesPerView);
        this.container.innerHTML = `
            <div class="testimonial-carousel">
                <div class="testimonial-track">
                    ${this.testimonials.map((testimonial, index) => `
                        <div class="testimonial-slide" data-index="${index}">
                            <div class="testimonial-card">
                                <div class="testimonial-content">
                                    <p class="testimonial-text">${testimonial.testimonial || ''}</p>
                                    <div class="testimonial-author">
                                        <span class="author-name">${testimonial.name || 'Anonymous'}</span>
                                        ${testimonial.venue ? `<span class="testimonial-venue">${testimonial.venue}</span>` : ''}
                                        ${testimonial.date ? `<span class="testimonial-date">${testimonial.date}</span>` : ''}
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                ${this.options.showDots ? `
                    <div class="testimonial-dots">
                        ${Array.from({length: numPages}).map((_, pageIndex) => `
                            <button class="dot ${pageIndex === 0 ? 'active' : ''}" data-index="${pageIndex * this.options.slidesPerView}"></button>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;

        this.track = this.container.querySelector('.testimonial-track');
        this.slides = this.container.querySelectorAll('.testimonial-slide');
        this.dots = this.container.querySelectorAll('.dot');
        // Ensure correct slides are active on load
        this.goToSlide(0);
    }

    setupResponsive() {
        const updateSlidesPerView = () => {
            if (window.innerWidth >= 1024) {
                this.options.slidesPerView = 3;
            } else if (window.innerWidth >= 768) {
                this.options.slidesPerView = 2;
            } else {
                this.options.slidesPerView = 1;
            }
            this.updateLayout();
            // Re-render dots and reset to first page
            this.createCarousel();
        };

        updateSlidesPerView();
        window.addEventListener('resize', updateSlidesPerView);
    }

    updateLayout() {
        const slideWidth = 100 / this.options.slidesPerView;
        this.slides.forEach(slide => {
            slide.style.width = `${slideWidth}%`;
            slide.style.padding = `0 ${this.options.spaceBetween / 2}px`;
        });
    }

    setupEventListeners() {
        // Dot navigation
        this.dots.forEach(dot => {
            dot.addEventListener('click', () => {
                const index = parseInt(dot.dataset.index);
                this.goToSlide(index);
            });
        });

        // Touch/swipe support
        let startX = 0;
        let currentX = 0;

        this.track.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
        });

        this.track.addEventListener('touchmove', (e) => {
            currentX = e.touches[0].clientX;
        });

        this.track.addEventListener('touchend', () => {
            const diff = startX - currentX;
            if (Math.abs(diff) > 50) {
                if (diff > 0) {
                    this.next();
                } else {
                    this.prev();
                }
            }
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                this.prev();
            } else if (e.key === 'ArrowRight') {
                this.next();
            }
        });
    }

    goToSlide(index) {
        // Clamp index to valid range for paging
        const maxIndex = Math.max(0, this.testimonials.length - this.options.slidesPerView);
        if (index < 0) index = 0;
        if (index > maxIndex) index = maxIndex;
        this.currentIndex = index;

        // Remove .active toggling from slides (let transform handle visibility)
        // this.slides.forEach((slide, i) => {
        //     slide.classList.toggle('active', i >= index && i < index + this.options.slidesPerView);
        // });

        // Update dots
        this.dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === Math.floor(index / this.options.slidesPerView));
        });

        // Update track position
        const slideWidth = 100 / this.options.slidesPerView;
        const offset = -(index * slideWidth);
        this.track.style.transform = `translateX(${offset}%)`;
    }

    next() {
        const maxIndex = Math.max(0, this.testimonials.length - this.options.slidesPerView);
        let nextIndex = this.currentIndex + this.options.slidesPerView;
        if (nextIndex > maxIndex) nextIndex = 0;
        this.goToSlide(nextIndex);
    }

    prev() {
        let prevIndex = this.currentIndex - this.options.slidesPerView;
        if (prevIndex < 0) prevIndex = Math.max(0, this.testimonials.length - this.options.slidesPerView);
        this.goToSlide(prevIndex);
    }

    startAutoPlay() {
        this.autoPlayInterval = setInterval(() => {
            this.next();
        }, this.options.autoPlayInterval);
    }

    stopAutoPlay() {
        if (this.autoPlayInterval) {
            clearInterval(this.autoPlayInterval);
        }
    }
}

// Initialize the carousel when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const testimonialContainer = document.getElementById('testimonial-carousel');
    if (testimonialContainer) {
        new TestimonialCarousel('testimonial-carousel', {
            autoPlay: true,
            autoPlayInterval: 6000,
            showDots: true,
            showArrows: false,
            slidesPerView: 1,
            spaceBetween: 30
        });
    }
}); 