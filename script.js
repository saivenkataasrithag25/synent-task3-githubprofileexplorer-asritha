
// ======================================
// 1. SELECT HTML ELEMENTS
// ======================================

const searchForm = document.getElementById("searchForm");
const usernameInput = document.getElementById("usernameInput");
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
const searchButton = searchForm.querySelector("button");


// ======================================
// 2. SEARCH CONTROL VARIABLES
// ======================================

let currentController = null;
let currentSearchId = 0;


// ======================================
// 3. VALIDATE GITHUB USERNAME
// ======================================

function isValidUsername(username) {

    const usernamePattern =
        /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

    return usernamePattern.test(username);

}


// ======================================
// 4. SHOW SEARCH MESSAGE
// ======================================

function showMessage(text, type = "error") {

    message.textContent = text;

    message.className = "message";

    if (type === "loading") {
        message.classList.add("loading-message");
    }

    if (type === "success") {
        message.classList.add("success-message");
    }

}


// ======================================
// 5. SEARCH FORM EVENT
// ======================================

searchForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const username = usernameInput.value.trim();

    if (username === "") {

        showMessage("Please enter a GitHub username.");

        usernameInput.focus();

        return;

    }

    if (!isValidUsername(username)) {

        showMessage(
            "Please enter a valid GitHub username."
        );

        usernameInput.focus();

        return;

    }

    await searchUser(username);

});


// ======================================
// 6. SEARCH GITHUB USER
// ======================================

async function searchUser(username) {

    // Cancel the previous search if it is still running.

    if (currentController) {
        currentController.abort();
    }

    currentController = new AbortController();

    const controller = currentController;

    const searchId = ++currentSearchId;

    showMessage("Searching for GitHub user...", "loading");

    profileSection.classList.add("hidden");

    welcomeState.classList.add("hidden");

    repositoryList.innerHTML = "";

    searchButton.disabled = true;

    searchButton.textContent = "Searching...";

    try {

        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}`,
            {
                signal: controller.signal,
                headers: {
                    Accept: "application/vnd.github+json"
                }
            }
        );

        if (searchId !== currentSearchId) {
            return;
        }

        if (response.status === 404) {

            throw new Error(
                "GitHub user not found. Please check the username."
            );

        }

        if (
            response.status === 403 ||
            response.status === 429
        ) {

            throw new Error(
                "GitHub API rate limit reached. Please try again later."
            );

        }

        if (!response.ok) {

            throw new Error(
                "Unable to fetch GitHub profile. Please try again."
            );

        }

        const userData = await response.json();

        if (searchId !== currentSearchId) {
            return;
        }

        // Display profile first.

        displayProfile(userData);

        // Fetch repositories separately so profile remains visible
        // even if repository loading fails.

        try {

            showMessage(
                "Profile loaded. Fetching repositories...",
                "loading"
            );

            await fetchRepositories(
                username,
                controller.signal
            );

            if (searchId !== currentSearchId) {
                return;
            }

            showMessage(
                "GitHub profile loaded successfully!",
                "success"
            );

        }

        catch (error) {

            if (error.name === "AbortError") {
                return;
            }

            if (searchId !== currentSearchId) {
                return;
            }

            repositoryList.innerHTML =
                "<p>Unable to load repositories. Please try searching again.</p>";

            showMessage(
                "Profile loaded, but repositories could not be fetched."
            );

        }

    }

    catch (error) {

        if (error.name === "AbortError") {
            return;
        }

        if (searchId !== currentSearchId) {
            return;
        }

        if (error instanceof TypeError) {

            showMessage(
                "Network error. Please check your internet connection."
            );

        } else {

            showMessage(error.message);

        }

        profileSection.classList.add("hidden");

        welcomeState.classList.remove("hidden");

    }

    finally {

        if (searchId === currentSearchId) {

            searchButton.disabled = false;

            searchButton.textContent = "Search";

            currentController = null;

        }

    }

}


// ======================================
// 7. DISPLAY USER PROFILE
// ======================================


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

}



// ======================================
// 8. FETCH USER REPOSITORIES
// ======================================

async function fetchRepositories(username, signal) {

    repositoryList.innerHTML =
        "<p>Loading repositories...</p>";

    const response = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100`,
        {
            signal,
            headers: {
                Accept: "application/vnd.github+json"
            }
        }
    );

    if (response.status === 403 || response.status === 429) {

        throw new Error(
            "GitHub API rate limit reached."
        );

    }

    if (!response.ok) {

        throw new Error(
            "Unable to fetch repositories."
        );

    }

    const repositories = await response.json();

    displayRepositories(repositories);

}


// ======================================
// 9. DISPLAY REPOSITORIES
// ======================================

function displayRepositories(repositories) {

    repositoryList.innerHTML = "";

    if (repositories.length === 0) {

        repositoryList.innerHTML =
            "<p>This user has no public repositories.</p>";

        return;

    }

    repositories.forEach(function(repo) {

        const card = document.createElement("div");

        card.className = "repo-card";

        const title = document.createElement("h3");

        const link = document.createElement("a");

        link.href = repo.html_url;

        link.target = "_blank";

        link.rel = "noopener noreferrer";

        link.textContent = repo.name;

        title.appendChild(link);

        const description = document.createElement("p");

        description.textContent =
            repo.description || "No description available.";

        const meta = document.createElement("div");

        meta.className = "repo-meta";

        const stars = document.createElement("span");

        stars.innerHTML = '<i class="fas fa-star"></i> ';

        stars.appendChild(
            document.createTextNode(repo.stargazers_count)
        );

        const forks = document.createElement("span");

        forks.innerHTML = '<i class="fas fa-code-fork"></i> ';

        forks.appendChild(
            document.createTextNode(repo.forks_count)
        );

        meta.appendChild(stars);

        meta.appendChild(forks);

        if (repo.language) {

            const language = document.createElement("span");

            language.className = "language";

            language.textContent = repo.language;

            meta.appendChild(language);

        }

        card.appendChild(title);

        card.appendChild(description);

        card.appendChild(meta);

        repositoryList.appendChild(card);

    });

}


// ======================================
// 10. FOOTER YEAR
// ======================================

document.getElementById("year").textContent =
    new Date().getFullYear();
