let showsPerPage = 9; // Default for larger screens
let currentPage = 1;
let shows = [];

// Adjust `showsPerPage` based on screen size
function adjustShowsPerPage() {
    if (window.innerWidth <= 768) {
        showsPerPage = 6;
    } else {
        showsPerPage = 9;
    }
}

function handleResize() {
    adjustShowsPerPage();
    const totalPages = Math.max(1, Math.ceil(shows.length / showsPerPage));
    if (currentPage > totalPages) {
        currentPage = totalPages;
    }
    renderShows(currentPage);
    renderPagination();
}

window.addEventListener('resize', handleResize);

function parseShowDate(dateString) {
    if (!dateString) return null;

    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        console.warn(`Invalid date: ${dateString}`);
        return null;
    }

    return date;
}

function getToday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
}

// Future shows first (left / low pages), then past shows (right / high pages)
function sortShowsByDate(allShows) {
    return [...allShows].sort((a, b) => {
        const dateA = parseShowDate(a.date);
        const dateB = parseShowDate(b.date);
        if (!dateA && !dateB) return 0;
        if (!dateA) return 1;
        if (!dateB) return -1;
        return dateB - dateA;
    });
}

function isUpcomingShow(dateString) {
    const showDate = parseShowDate(dateString);
    if (!showDate) return false;

    return showDate >= getToday();
}

// Find the show closest to today so we can open on that page
function findClosestShowIndex() {
    if (shows.length === 0) return 0;

    const today = getToday();
    let closestIndex = 0;
    let closestDiff = Infinity;

    shows.forEach((show, index) => {
        const showDate = parseShowDate(show.date);
        if (!showDate) return;

        showDate.setHours(0, 0, 0, 0);
        const diff = Math.abs(showDate.getTime() - today.getTime());

        if (diff < closestDiff) {
            closestDiff = diff;
            closestIndex = index;
            return;
        }

        // On a tie, prefer today/upcoming over past
        if (diff === closestDiff && showDate >= today) {
            closestIndex = index;
        }
    });

    return closestIndex;
}

function getPageForIndex(index) {
    if (shows.length === 0) return 1;

    const totalPages = Math.max(1, Math.ceil(shows.length / showsPerPage));
    const page = Math.floor(index / showsPerPage) + 1;
    return Math.min(Math.max(page, 1), totalPages);
}

function setPageCenteredOnToday() {
    currentPage = getPageForIndex(findClosestShowIndex());
}

function parseCSV(csvText) {
    const rows = csvText.split("\n").filter(row => row.trim() !== "");
    const headers = rows[0].split(",").map(header => header.trim().toLowerCase());

    return rows.slice(1).map(row => {
        const values = row.split(",").map(value => value.replace(/(^"|"$)/g, "").trim());
        const rowData = headers.reduce((acc, header, index) => {
            acc[header] = values[index];
            return acc;
        }, {});

        if (rowData.city && rowData.state) {
            rowData.location = `${rowData.city}, ${rowData.state}`;
        } else if (rowData.city) {
            rowData.location = rowData.city;
        } else {
            rowData.location = "Unknown Location";
        }

        return rowData;
    });
}

function renderShows(page) {
    const startIndex = (page - 1) * showsPerPage;
    const endIndex = startIndex + showsPerPage;
    const showsList = document.getElementById("shows-list");

    if (!showsList) return;

    showsList.innerHTML = "";

    if (shows.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "shows-empty-message";
        emptyMessage.textContent = "No shows scheduled yet — please check back soon!";
        showsList.appendChild(emptyMessage);
        return;
    }

    shows.slice(startIndex, endIndex).forEach(show => {
        const div = document.createElement("div");
        if (isUpcomingShow(show.date)) {
            div.classList.add("show-upcoming");
        }
        div.innerHTML = `
            <span class="show-date">${show.date}</span><br>
            <strong>Venue:</strong> ${show.venue}<br>
            <strong>Location:</strong> ${show.location}<br>
            <strong>Time:</strong> ${show.when}
        `;
        showsList.appendChild(div);
    });
}

function renderPagination() {
    const totalPages = Math.ceil(shows.length / showsPerPage);
    const pagination = document.getElementById("pagination");

    if (!pagination) return;

    pagination.innerHTML = "";
    const todayPage = getPageForIndex(findClosestShowIndex());

    for (let i = 1; i <= totalPages; i++) {
        const button = document.createElement("button");
        button.textContent = i;

        const classes = [];
        if (i === currentPage) {
            classes.push("active");
        } else if (i === todayPage) {
            classes.push("today-page");
        }
        button.className = classes.join(" ");

        button.addEventListener("click", () => {
            currentPage = i;
            renderShows(currentPage);
            renderPagination();
        });

        pagination.appendChild(button);
    }
}

fetch('https://docs.google.com/spreadsheets/d/e/2PACX-1vTng_Wh0JJeInWPHv-cnIHWMlZ_VrVlEXNryIEtSULHntl03MBSlMXJjJs7RDgVk3ELgyCPtZtoLRyp/pub?output=csv')
    .then(response => response.text())
    .then(csvText => {
        shows = sortShowsByDate(parseCSV(csvText));
        adjustShowsPerPage();
        setPageCenteredOnToday();
        renderShows(currentPage);
        renderPagination();
    })
    .catch(error => {
        console.error("Error fetching data from Google Sheets:", error);
        shows = [];
        currentPage = 1;
        renderShows(currentPage);
        renderPagination();
    });
