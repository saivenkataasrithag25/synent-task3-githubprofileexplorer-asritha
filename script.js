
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

const githubLink = document.getElementById("githubLink");

const repos = document.getElementById("repos");

const followers = document.getElementById("followers");

const following = document.getElementById("following");

const repositoryList = document.getElementById("repositoryList");

const searchButton = searchForm.querySelector("button");


// ======================================
// 2. SEARCH GITHUB USER
// ======================================

searchForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const username = usernameInput.value.trim();

    if (username === "") {

        message.textContent = "Please enter a GitHub username.";

        return;

    }

    await searchUser(username);

});


// ======================================
// 3. FETCH USER PROFILE
// ======================================

async function searchUser(username) {

    message.textContent = "Searching for GitHub user...";

    profileSection.classList.add("hidden");

    welcomeState.classList.add("hidden");

    repositoryList.innerHTML = "";

    searchButton.disabled = true;

    try {

        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}`
        );

        if (response.status === 404) {

            throw new Error("GitHub user not found. Please check the username.");

        }

        if (response.status === 403) {

            throw new Error("GitHub API rate limit reached. Please try again later.");

        }

        if (!response.ok) {

            throw new Error("Unable to fetch GitHub profile.");

        }

        const userData = await response.json();

        displayProfile(userData);

        await fetchRepositories(username);

        message.textContent = "";

    }

    catch (error) {

        message.textContent = error.message;

        profileSection.classList.add("hidden");

        welcomeState.classList.remove("hidden");

    }

    finally {

        searchButton.disabled = false;

    }

}


// ======================================
// 4. DISPLAY USER PROFILE
// ======================================

function displayProfile(user) {

    avatar.src = user.avatar_url;

    avatar.alt = `${user.login}'s profile picture`;

    nameElement.textContent = user.name || "Name not available";

    usernameElement.textContent = "@" + user.login;

    usernameElement.href = user.html_url;

    bio.textContent = user.bio || "No bio available.";

    locationElement.innerHTML = "";

    const locationIcon = document.createElement("i");

    locationIcon.className = "fas fa-location-dot";

    locationElement.appendChild(locationIcon);

    locationElement.appendChild(
        document.createTextNode(" " + (user.location || "Location not available"))
    );

    githubLink.href = user.html_url;

    repos.textContent = user.public_repos;

    followers.textContent = user.followers;

    following.textContent = user.following;

    profileSection.classList.remove("hidden");

}


// ======================================
// 5. FETCH USER REPOSITORIES
// ======================================

async function fetchRepositories(username) {

    repositoryList.innerHTML = "<p>Loading repositories...</p>";

    const response = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100`
    );

    if (!response.ok) {

        throw new Error("Unable to fetch repositories.");

    }

    const repositories = await response.json();

    displayRepositories(repositories);

}


// ======================================
// 6. DISPLAY REPOSITORIES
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
// 7. FOOTER YEAR
// ======================================

document.getElementById("year").textContent =
    new Date().getFullYear();
