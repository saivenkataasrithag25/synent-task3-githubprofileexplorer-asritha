
// ==========================================
// GitHub Profile Explorer
// ==========================================

// Search elements
const searchForm = document.getElementById("searchForm");
const usernameInput = document.getElementById("usernameInput");
const searchButton = document.querySelector(".search-btn");
const message = document.getElementById("message");

// Profile elements
const profileSection = document.getElementById("profileSection");
const avatar = document.getElementById("avatar");
const nameElement = document.getElementById("name");
const usernameElement = document.getElementById("username");
const bio = document.getElementById("bio");
const locationElement = document.getElementById("location");
const githubLink = document.getElementById("githubLink");

const companyDetail = document.getElementById("companyDetail");
const websiteDetail = document.getElementById("websiteDetail");
const joinedDetail = document.getElementById("joinedDetail");

// Statistics
const reposElement = document.getElementById("repos");
const followersElement = document.getElementById("followers");
const followingElement = document.getElementById("following");

// Repository elements
const repositoryList = document.getElementById("repositoryList");

// Support common IDs for repository controls
const repositorySearch =
    document.getElementById("repoSearch") ||
    document.getElementById("repositorySearch");

const sortSelect =
    document.getElementById("sortSelect") ||
    document.getElementById("sortRepositories");

const languageFilter =
    document.getElementById("languageFilter") ||
    document.getElementById("languageSelect");

// Search history elements
const searchHistorySection =
    document.getElementById("searchHistorySection");

const searchHistoryList =
    document.getElementById("searchHistoryList");

const clearHistoryBtn =
    document.getElementById("clearHistoryBtn");

// Theme element
const themeToggle = document.getElementById("themeToggle");

// Welcome section
const welcomeState = document.getElementById("welcomeState");

// Footer
const yearElement = document.getElementById("year");


// ==========================================
// Application Variables
// ==========================================

const HISTORY_KEY = "githubExplorerHistory";
const THEME_KEY = "githubExplorerTheme";
const MAX_HISTORY = 5;

let searchHistory = [];
let repositories = [];
let currentSearchController = null;
let currentSearchId = 0;


// ==========================================
// Message Handling
// ==========================================

function showMessage(text, type = "error") {
    if (!message) return;

    message.textContent = text;
    message.className = `message ${type}`;
}

function clearMessage() {
    if (!message) return;

    message.textContent = "";
    message.className = "message";
}


// ==========================================
// Username Validation
// ==========================================

function isValidUsername(username) {
    const usernamePattern = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

    return (
        username.length >= 1 &&
        username.length <= 39 &&
        usernamePattern.test(username) &&
        !username.includes("--")
    );
}


// ==========================================
// Search Form
// ==========================================

if (searchForm) {
    searchForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const username = usernameInput.value.trim();

        clearMessage();

        if (!username) {
            showMessage("Please enter a GitHub username.");
            usernameInput.focus();
            return;
        }

        if (!isValidUsername(username)) {
            showMessage("Please enter a valid GitHub username.");
            usernameInput.focus();
            return;
        }

        searchUser(username);
    });
}


// ==========================================
// Search GitHub User
// ==========================================

async function searchUser(username) {
    if (currentSearchController) {
        currentSearchController.abort();
    }

    currentSearchController = new AbortController();

    const signal = currentSearchController.signal;
    const searchId = ++currentSearchId;

    if (searchButton) {
        searchButton.disabled = true;
        searchButton.textContent = "Searching...";
    }

    clearMessage();

    try {
        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}`,
            { signal }
        );

        if (searchId !== currentSearchId) return;

        if (response.status === 404) {
            showMessage("GitHub user not found. Please check the username.");
            return;
        }

        if (response.status === 403 || response.status === 429) {
            showMessage("GitHub API rate limit reached. Please try again later.");
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to fetch GitHub profile.");
        }

        const user = await response.json();

        if (searchId !== currentSearchId) return;

        displayProfile(user);
        saveSearchHistory(user.login);

        // Fetch repositories separately.
        // The profile remains visible even if repository loading fails.
        try {
            const repoResponse = await fetch(
                `https://api.github.com/users/${encodeURIComponent(user.login)}/repos?sort=updated&per_page=100`,
                { signal }
            );

            if (searchId !== currentSearchId) return;

            if (repoResponse.status === 403 || repoResponse.status === 429) {
                showRepositoryMessage(
                    "Repository API rate limit reached. Please try again later."
                );
                return;
            }

            if (!repoResponse.ok) {
                throw new Error("Unable to load repositories.");
            }

            repositories = await repoResponse.json();

            if (searchId !== currentSearchId) return;

            populateLanguageFilter();
            displayRepositories();

        } catch (error) {
            if (error.name === "AbortError") return;

            showRepositoryMessage(
                "Profile loaded, but repositories could not be loaded."
            );
        }

    } catch (error) {
        if (error.name === "AbortError") return;

        showMessage("Network error. Please check your internet connection.");

    } finally {
        if (searchId === currentSearchId && searchButton) {
            searchButton.disabled = false;
            searchButton.textContent = "Search";
        }
    }
}


// ==========================================
// Display User Profile
// ==========================================

function displayProfile(user) {
    if (welcomeState) {
        welcomeState.classList.add("hidden");
    }

    if (profileSection) {
        profileSection.classList.remove("hidden");
    }

    avatar.src = user.avatar_url;
    avatar.alt = `${user.login}'s profile picture`;

    nameElement.textContent = user.name || "Name not available";

    usernameElement.textContent = "@" + user.login;
    usernameElement.href = user.html_url;
    usernameElement.target = "_blank";
    usernameElement.rel = "noopener noreferrer";

    bio.textContent = user.bio || "No bio available.";

    // Location
    locationElement.replaceChildren();

    const locationIcon = document.createElement("i");
    locationIcon.className = "fas fa-location-dot";

    locationElement.append(
        locationIcon,
        document.createTextNode(" " + (user.location || "Location not available"))
    );

    // Company
    if (companyDetail) {
        companyDetail.replaceChildren();

        if (user.company) {
            const companyIcon = document.createElement("i");
            companyIcon.className = "fas fa-building";

            companyDetail.append(
                companyIcon,
                document.createTextNode(" " + user.company)
            );

            companyDetail.classList.remove("hidden");
        } else {
            companyDetail.classList.add("hidden");
        }
    }

    // Website / Blog
    if (websiteDetail) {
        websiteDetail.replaceChildren();

        const website = user.blog?.trim();

        if (website) {
            let websiteUrl = website;

            if (!/^https?:\/\//i.test(websiteUrl)) {
                websiteUrl = "https://" + websiteUrl;
            }

            try {
                const parsedUrl = new URL(websiteUrl);

                if (
                    parsedUrl.protocol === "http:" ||
                    parsedUrl.protocol === "https:"
                ) {
                    const websiteIcon = document.createElement("i");
                    websiteIcon.className = "fas fa-link";

                    websiteDetail.href = parsedUrl.href;
                    websiteDetail.target = "_blank";
                    websiteDetail.rel = "noopener noreferrer";

                    websiteDetail.append(
                        websiteIcon,
                        document.createTextNode(" " + website)
                    );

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
    }

    // Account creation date
    if (joinedDetail) {
        joinedDetail.replaceChildren();

        if (user.created_at) {
            const joinedDate = new Date(user.created_at);

            const dateText = joinedDate.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric"
            });

            const joinedIcon = document.createElement("i");
            joinedIcon.className = "fas fa-calendar";

            joinedDetail.append(
                joinedIcon,
                document.createTextNode(" Joined " + dateText)
            );

            joinedDetail.classList.remove("hidden");
        } else {
            joinedDetail.classList.add("hidden");
        }
    }

    // GitHub profile link
    githubLink.href = user.html_url;
    githubLink.target = "_blank";
    githubLink.rel = "noopener noreferrer";

    // Statistics
    reposElement.textContent = user.public_repos;
    followersElement.textContent = user.followers;
    followingElement.textContent = user.following;

    clearMessage();

    // Clear previous repository data
    repositories = [];

    if (repositoryList) {
        repositoryList.replaceChildren();
    }

    if (languageFilter) {
        languageFilter.innerHTML = '<option value="all">All Languages</option>';
    }

    if (repositorySearch) {
        repositorySearch.value = "";
    }
}


// ==========================================
// Repository Message
// ==========================================

function showRepositoryMessage(text) {
    if (!repositoryList) return;

    repositoryList.replaceChildren();

    const messageElement = document.createElement("p");
    messageElement.className = "no-repositories";
    messageElement.textContent = text;

    repositoryList.appendChild(messageElement);
}


// ==========================================
// Populate Language Filter
// ==========================================

function populateLanguageFilter() {
    if (!languageFilter) return;

    languageFilter.innerHTML = '<option value="all">All Languages</option>';

    const languages = [
        ...new Set(
            repositories
                .map(repo => repo.language)
                .filter(language => language)
        )
    ].sort();

    languages.forEach(language => {
        const option = document.createElement("option");

        option.value = language;
        option.textContent = language;

        languageFilter.appendChild(option);
    });
}


// ==========================================
// Display Repositories
// ==========================================

function displayRepositories() {
    if (!repositoryList) return;

    repositoryList.replaceChildren();

    let filteredRepositories = [...repositories];

    // Search repositories by name or description
    if (repositorySearch) {
        const searchText = repositorySearch.value
            .trim()
            .toLowerCase();

        if (searchText) {
            filteredRepositories = filteredRepositories.filter(repo =>
                repo.name.toLowerCase().includes(searchText) ||
                (repo.description || "").toLowerCase().includes(searchText)
            );
        }
    }

    // Filter by programming language
    if (languageFilter) {
        const selectedLanguage = languageFilter.value;

        if (selectedLanguage !== "all") {
            filteredRepositories = filteredRepositories.filter(
                repo => repo.language === selectedLanguage
            );
        }
    }

    // Sorting
    if (sortSelect) {
        const sortValue = sortSelect.value;

        if (
            sortValue === "stars" ||
            sortValue === "most-stars"
        ) {
            filteredRepositories.sort(
                (a, b) => b.stargazers_count - a.stargazers_count
            );

        } else if (
            sortValue === "forks" ||
            sortValue === "most-forks"
        ) {
            filteredRepositories.sort(
                (a, b) => b.forks_count - a.forks_count
            );

        } else {
            filteredRepositories.sort(
                (a, b) =>
                    new Date(b.updated_at) - new Date(a.updated_at)
            );
        }
    }

    if (filteredRepositories.length === 0) {
        const emptyMessage = document.createElement("p");

        emptyMessage.className = "no-repositories";
        emptyMessage.textContent = repositories.length === 0
            ? "This user has no public repositories."
            : "No repositories match your search.";

        repositoryList.appendChild(emptyMessage);
        return;
    }

    filteredRepositories.forEach(repo => {
        const repoCard = document.createElement("div");
        repoCard.className = "repo-card";

        const repoTitle = document.createElement("h3");
        const repoLink = document.createElement("a");

        repoLink.href = repo.html_url;
        repoLink.target = "_blank";
        repoLink.rel = "noopener noreferrer";
        repoLink.textContent = repo.name;

        repoTitle.appendChild(repoLink);

        const repoDescription = document.createElement("p");
        repoDescription.className = "repo-description";
        repoDescription.textContent =
            repo.description || "No description available.";

        const repoInfo = document.createElement("div");
        repoInfo.className = "repo-info";

        if (repo.language) {
            const language = document.createElement("span");
            language.innerHTML = '<i class="fas fa-circle"></i> ';
            language.appendChild(
                document.createTextNode(repo.language)
            );
            repoInfo.appendChild(language);
        }

        const stars = document.createElement("span");
        stars.innerHTML = '<i class="fas fa-star"></i> ';
        stars.appendChild(
            document.createTextNode(repo.stargazers_count)
        );

        const forks = document.createElement("span");
        forks.innerHTML = '<i class="fas fa-code-branch"></i> ';
        forks.appendChild(
            document.createTextNode(repo.forks_count)
        );

        repoInfo.append(stars, forks);

        repoCard.append(
            repoTitle,
            repoDescription,
            repoInfo
        );

        repositoryList.appendChild(repoCard);
    });
}


// ==========================================
// Repository Search and Filter Events
// ==========================================

if (repositorySearch) {
    repositorySearch.addEventListener("input", displayRepositories);
}

if (sortSelect) {
    sortSelect.addEventListener("change", displayRepositories);
}

if (languageFilter) {
    languageFilter.addEventListener("change", displayRepositories);
}


// ==========================================
// Search History
// ==========================================

function loadSearchHistory() {
    try {
        const savedHistory = localStorage.getItem(HISTORY_KEY);
        const parsedHistory = savedHistory
            ? JSON.parse(savedHistory)
            : [];

        searchHistory = Array.isArray(parsedHistory)
            ? parsedHistory.filter(item => typeof item === "string")
            : [];

        searchHistory = searchHistory.slice(0, MAX_HISTORY);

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

    try {
        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(searchHistory)
        );
    } catch {
        // The app continues to work if browser storage is unavailable.
    }

    renderSearchHistory();
}


function renderSearchHistory() {
    if (!searchHistorySection || !searchHistoryList) return;

    searchHistoryList.replaceChildren();

    if (searchHistory.length === 0) {
        searchHistorySection.classList.add("hidden");
        return;
    }

    searchHistorySection.classList.remove("hidden");

    searchHistory.forEach(username => {
        const historyItem = document.createElement("div");
        historyItem.className = "history-item";

        const searchHistoryButton = document.createElement("button");
        searchHistoryButton.type = "button";
        searchHistoryButton.className = "history-search-btn";
        searchHistoryButton.textContent = username;

        searchHistoryButton.addEventListener("click", () => {
            usernameInput.value = username;
            searchUser(username);
        });

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-history-btn";
        removeButton.textContent = "×";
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

    try {
        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(searchHistory)
        );
    } catch {
        // Continue without saving if storage is unavailable.
    }

    renderSearchHistory();
}


function clearSearchHistory() {
    searchHistory = [];

    try {
        localStorage.removeItem(HISTORY_KEY);
    } catch {
        // Continue if browser storage is unavailable.
    }

    renderSearchHistory();
}


if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener("click", clearSearchHistory);
}


// ==========================================
// Dark Mode / Light Mode
// ==========================================

function applyTheme(theme) {
    const isDark = theme === "dark";

    document.body.classList.toggle("dark-theme", isDark);

    if (themeToggle) {
        const icon = themeToggle.querySelector("i");

        if (icon) {
            icon.className = isDark
                ? "fas fa-sun"
                : "fas fa-moon";
        }

        themeToggle.setAttribute(
            "aria-label",
            isDark ? "Switch to light mode" : "Switch to dark mode"
        );

        themeToggle.title = isDark
            ? "Switch to light mode"
            : "Switch to dark mode";
    }

    try {
        localStorage.setItem(
            THEME_KEY,
            isDark ? "dark" : "light"
        );
    } catch {
        // Theme still works for the current page.
    }
}


function loadTheme() {
    let savedTheme = "light";

    try {
        savedTheme = localStorage.getItem(THEME_KEY) || "light";
    } catch {
        savedTheme = "light";
    }

    applyTheme(savedTheme === "dark" ? "dark" : "light");
}


if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        const isDarkMode =
            document.body.classList.contains("dark-theme");

        applyTheme(isDarkMode ? "light" : "dark");
    });
}


// ==========================================
// Footer Year
// ==========================================

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}


// ==========================================
// Initialize Application
// ==========================================

loadSearchHistory();
loadTheme();
