
// ================================
// DOM ELEMENTS
// ================================

const searchForm = document.getElementById("searchForm");
const usernameInput = document.getElementById("usernameInput");
const searchButton = document.getElementById("searchButton");
const message = document.getElementById("message");

const profileSection = document.getElementById("profileSection");
const welcomeState = document.getElementById("welcomeState");

const avatar = document.getElementById("avatar");
const nameElement = document.getElementById("name");
const usernameElement = document.getElementById("username");
const bio = document.getElementById("bio");

const locationElement = document.getElementById("location");
const companyDetail = document.getElementById("companyDetail");
const websiteDetail = document.getElementById("websiteDetail");
const joinedDetail = document.getElementById("joinedDetail");

const githubLink = document.getElementById("githubLink");

const repos = document.getElementById("repos");
const followers = document.getElementById("followers");
const following = document.getElementById("following");

const repositoryList = document.getElementById("repositoryList");

const repoSearch = document.getElementById("repoSearch");
const repoSort = document.getElementById("repoSort");
const languageFilter = document.getElementById("languageFilter");
const repoMessage = document.getElementById("repoMessage");

const searchHistorySection =
    document.getElementById("searchHistorySection");

const searchHistoryList =
    document.getElementById("searchHistoryList");

const clearHistoryBtn =
    document.getElementById("clearHistoryBtn");


// ================================
// GLOBAL VARIABLES
// ================================

let allRepositories = [];

let currentController = null;

let currentSearchId = 0;

const HISTORY_KEY = "githubExplorerHistory";

const MAX_HISTORY = 5;

let searchHistory = [];


// ================================
// USERNAME VALIDATION
// ================================

function isValidUsername(username) {

    const usernamePattern =
        /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

    return usernamePattern.test(username);
}


// ================================
// MESSAGE DISPLAY
// ================================

function showMessage(text, type = "error") {

    message.textContent = text;

    message.className = "message";

    if (type === "success") {

        message.style.color = "var(--success)";

    } else {

        message.style.color = "#d64545";

    }
}


// ================================
// SEARCH HISTORY
// ================================

function loadSearchHistory() {

    try {

        const savedHistory =
            JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

        if (Array.isArray(savedHistory)) {

            searchHistory = savedHistory
                .filter(username =>
                    typeof username === "string" &&
                    isValidUsername(username)
                )
                .slice(0, MAX_HISTORY);

        } else {

            searchHistory = [];

        }

    } catch {

        searchHistory = [];

    }

    renderSearchHistory();
}


function saveSearchHistory(username) {

    searchHistory = searchHistory.filter(
        item => item.toLowerCase() !== username.toLowerCase()
    );

    searchHistory.unshift(username);

    searchHistory = searchHistory.slice(0, MAX_HISTORY);

    localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(searchHistory)
    );

    renderSearchHistory();
}


function renderSearchHistory() {

    searchHistoryList.replaceChildren();

    if (searchHistory.length === 0) {

        searchHistorySection.classList.add("hidden");

        return;
    }

    searchHistorySection.classList.remove("hidden");

    searchHistory.forEach(username => {

        const historyItem = document.createElement("div");

        historyItem.className = "history-item";

        // Search button
        const searchHistoryButton = document.createElement("button");

        searchHistoryButton.type = "button";

        searchHistoryButton.className = "history-search-btn";

        searchHistoryButton.textContent = username;

        searchHistoryButton.addEventListener("click", () => {

            usernameInput.value = username;

            searchUser(username);

        });

        // Remove button
        const removeButton = document.createElement("button");

        removeButton.type = "button";

        removeButton.className = "remove-history-btn";

        removeButton.innerHTML = '<i class="fas fa-times"></i>';

        removeButton.setAttribute(
            "aria-label",
            `Remove ${username} from search history`
        );

        removeButton.addEventListener("click", () => {

            removeSearchHistory(username);

        });

        historyItem.append(
            searchHistoryButton,
            removeButton
        );

        searchHistoryList.appendChild(historyItem);

    });
}


function removeSearchHistory(username) {

    searchHistory = searchHistory.filter(
        item => item.toLowerCase() !== username.toLowerCase()
    );

    localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(searchHistory)
    );

    renderSearchHistory();
}


function clearSearchHistory() {

    searchHistory = [];

    localStorage.removeItem(HISTORY_KEY);

    renderSearchHistory();
}


clearHistoryBtn.addEventListener(
    "click",
    clearSearchHistory
);


// ================================
// SEARCH FORM
// ================================

searchForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const username = usernameInput.value.trim();

    if (!username) {

        showMessage("Please enter a GitHub username.");

        return;
    }

    if (!isValidUsername(username)) {

        showMessage("Please enter a valid GitHub username.");

        return;
    }

    searchUser(username);

});


// ================================
// SEARCH GITHUB USER
// ================================

async function searchUser(username) {

    // Cancel previous search
    if (currentController) {

        currentController.abort();

    }

    currentController = new AbortController();

    const signal = currentController.signal;

    const searchId = ++currentSearchId;

    searchButton.disabled = true;

    searchButton.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Searching...';

    showMessage("Searching for GitHub profile...", "success");

    try {

        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}`,
            { signal }
        );

        if (searchId !== currentSearchId) return;

        if (response.status === 404) {

            throw new Error(
                "GitHub user not found. Check the username."
            );

        }

        if (response.status === 403 || response.status === 429) {

            throw new Error(
                "GitHub API rate limit reached. Please try again later."
            );

        }

        if (!response.ok) {

            throw new Error(
                "Something went wrong. Please try again."
            );

        }

        const user = await response.json();

        if (searchId !== currentSearchId) return;

        // Display profile
        displayProfile(user);

        // Save successful search
        saveSearchHistory(user.login);

        showMessage("Profile loaded successfully!", "success");

        // Reset repository filters
        repoSearch.value = "";

        repoSort.value = "updated";

        languageFilter.value = "all";

        // Fetch repositories
        await fetchRepositories(
            username,
            signal,
            searchId
        );

    } catch (error) {

        if (error.name === "AbortError") {

            return;

        }

        if (searchId !== currentSearchId) return;

        showMessage(error.message);

        if (error.message.includes("not found")) {

            profileSection.classList.add("hidden");

            welcomeState.classList.remove("hidden");

        }

    } finally {

        if (searchId === currentSearchId) {

            searchButton.disabled = false;

            searchButton.innerHTML =
                '<i class="fas fa-search"></i> Search';

        }
    }
}


// ================================
// DISPLAY USER PROFILE
// ================================

function displayProfile(user) {

    // Profile picture
    avatar.src = user.avatar_url;

    avatar.alt = `${user.login}'s profile picture`;

    // Name and username
    nameElement.textContent =
        user.name || "Name not available";

    usernameElement.textContent = "@" + user.login;

    usernameElement.href = user.html_url;

    usernameElement.target = "_blank";

    usernameElement.rel = "noopener noreferrer";

    // Bio
    bio.textContent =
        user.bio || "No bio available.";

    // Location
    locationElement.replaceChildren();

    const locationIcon = document.createElement("i");

    locationIcon.className = "fas fa-location-dot";

    locationElement.appendChild(locationIcon);

    locationElement.appendChild(
        document.createTextNode(
            " " + (user.location || "Location not available")
        )
    );

    // Company
    companyDetail.replaceChildren();

    if (user.company) {

        const companyIcon = document.createElement("i");

        companyIcon.className = "fas fa-building";

        companyDetail.appendChild(companyIcon);

        companyDetail.appendChild(
            document.createTextNode(" " + user.company)
        );

        companyDetail.classList.remove("hidden");

    } else {

        companyDetail.classList.add("hidden");

    }

    // Website or blog
    websiteDetail.replaceChildren();

    websiteDetail.removeAttribute("href");

    if (user.blog) {

        try {

            const websiteURL = new URL(
                user.blog.startsWith("http")
                    ? user.blog
                    : `https://${user.blog}`
            );

            if (
                websiteURL.protocol === "http:" ||
                websiteURL.protocol === "https:"
            ) {

                const websiteIcon = document.createElement("i");

                websiteIcon.className = "fas fa-globe";

                websiteDetail.appendChild(websiteIcon);

                websiteDetail.appendChild(
                    document.createTextNode(" " + user.blog)
                );

                websiteDetail.href = websiteURL.href;

                websiteDetail.classList.remove("hidden");

            } else {

                websiteDetail.classList.add("hidden");

            }

        } catch {

            websiteDetail.classList.add("hidden");

        }

    } else {

        websiteDetail.classList.add("hidden");

    }

    // GitHub account creation date
    joinedDetail.replaceChildren();

    if (user.created_at) {

        const joinedDate = new Date(user.created_at);

        if (!Number.isNaN(joinedDate.getTime())) {

            const calendarIcon = document.createElement("i");

            calendarIcon.className = "fas fa-calendar-days";

            joinedDetail.appendChild(calendarIcon);

            joinedDetail.appendChild(
                document.createTextNode(
                    " Joined " +
                    joinedDate.toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric"
                    })
                )
            );

            joinedDetail.classList.remove("hidden");

        } else {

            joinedDetail.classList.add("hidden");

        }

    } else {

        joinedDetail.classList.add("hidden");

    }

    // GitHub profile link
    githubLink.href = user.html_url;

    githubLink.target = "_blank";

    githubLink.rel = "noopener noreferrer";

    // Statistics
    repos.textContent = user.public_repos;

    followers.textContent = user.followers;

    following.textContent = user.following;

    // Display profile
    profileSection.classList.remove("hidden");

    welcomeState.classList.add("hidden");
}


// ================================
// FETCH USER REPOSITORIES
// ================================

async function fetchRepositories(username, signal, searchId) {

    allRepositories = [];

    repositoryList.replaceChildren();

    repoMessage.textContent = "Loading repositories...";

    repoMessage.classList.remove("hidden");

    try {

        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100`,
            { signal }
        );

        if (searchId !== currentSearchId) return;

        if (response.status === 403 || response.status === 429) {

            throw new Error(
                "GitHub API rate limit reached while loading repositories."
            );

        }

        if (!response.ok) {

            throw new Error("Unable to load repositories.");

        }

        const repositories = await response.json();

        if (searchId !== currentSearchId) return;

        allRepositories = repositories;

        populateLanguageFilter();

        filterAndSortRepositories();

    } catch (error) {

        if (error.name === "AbortError") {

            return;

        }

        if (searchId !== currentSearchId) return;

        repositoryList.replaceChildren();

        repoMessage.textContent = error.message;

        repoMessage.classList.remove("hidden");

    }
}


// ================================
// POPULATE LANGUAGE FILTER
// ================================

function populateLanguageFilter() {

    const languages = [
        ...new Set(
            allRepositories
                .map(repo => repo.language)
                .filter(Boolean)
        )
    ].sort();

    languageFilter.replaceChildren();

    const allOption = document.createElement("option");

    allOption.value = "all";

    allOption.textContent = "All Languages";

    languageFilter.appendChild(allOption);

    languages.forEach(language => {

        const option = document.createElement("option");

        option.value = language;

        option.textContent = language;

        languageFilter.appendChild(option);

    });
}


// ================================
// DISPLAY REPOSITORIES
// ================================

function displayRepositories(repositories) {

    repositoryList.replaceChildren();

    repoMessage.classList.add("hidden");

    if (repositories.length === 0) {

        repoMessage.textContent =
            "No repositories match your search.";

        repoMessage.classList.remove("hidden");

        return;
    }

    repositories.forEach(repo => {

        // Repository card
        const card = document.createElement("article");

        card.className = "repo-card";

        // Repository name
        const title = document.createElement("h3");

        const link = document.createElement("a");

        link.href = repo.html_url;

        link.target = "_blank";

        link.rel = "noopener noreferrer";

        link.textContent = repo.name;

        title.appendChild(link);

        // Repository description
        const description = document.createElement("p");

        description.textContent =
            repo.description || "No description available.";

        // Repository details
        const details = document.createElement("div");

        details.className = "repo-details";

        const language = document.createElement("span");

        language.textContent =
            repo.language || "No language";

        const stars = document.createElement("span");

        stars.textContent =
            `★ ${repo.stargazers_count}`;

        const forks = document.createElement("span");

        forks.textContent =
            `⑂ ${repo.forks_count}`;

        details.append(language, stars, forks);

        card.append(title, description, details);

        repositoryList.appendChild(card);

    });
}


// ================================
// FILTER AND SORT REPOSITORIES
// ================================

function filterAndSortRepositories() {

    const searchText =
        repoSearch.value.trim().toLowerCase();

    const selectedLanguage =
        languageFilter.value;

    const sortOption =
        repoSort.value;

    // Filter repositories
    let filteredRepositories = allRepositories.filter(repo => {

        const matchesSearch =
            repo.name.toLowerCase().includes(searchText) ||
            (repo.description || "").toLowerCase().includes(searchText);

        const matchesLanguage =
            selectedLanguage === "all" ||
            repo.language === selectedLanguage;

        return matchesSearch && matchesLanguage;

    });

    // Sort repositories
    if (sortOption === "stars") {

        filteredRepositories.sort(
            (a, b) =>
                b.stargazers_count - a.stargazers_count
        );

    } else if (sortOption === "forks") {

        filteredRepositories.sort(
            (a, b) =>
                b.forks_count - a.forks_count
        );

    } else {

        filteredRepositories.sort(
            (a, b) =>
                new Date(b.updated_at) - new Date(a.updated_at)
        );

    }

    displayRepositories(filteredRepositories);
}


// ================================
// REPOSITORY CONTROL EVENTS
// ================================

repoSearch.addEventListener(
    "input",
    filterAndSortRepositories
);

repoSort.addEventListener(
    "change",
    filterAndSortRepositories
);

languageFilter.addEventListener(
    "change",
    filterAndSortRepositories
);


// ================================
// FOOTER YEAR
// ================================

document.getElementById("year").textContent =
    new Date().getFullYear();


// ================================
// LOAD SAVED SEARCH HISTORY
// ================================

loadSearchHistory();
