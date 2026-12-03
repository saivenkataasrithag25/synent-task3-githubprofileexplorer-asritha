
# 🐙 GitHub Profile Explorer

A responsive web application that allows users to search for GitHub developers, explore their profiles, and view their public repositories using the GitHub REST API.

## 📌 About the Project

GitHub Profile Explorer makes it easy to discover developer profiles by entering a GitHub username.

The application fetches public information from GitHub and displays profile details, account statistics, and repository information in a clean and user-friendly interface.

## ✨ Features

- GitHub User Search
- Profile Picture and Personal Information
- GitHub Username and Bio
- Location Information
- Public Repository Count
- Followers and Following Statistics
- Public Repository Explorer
- Repository Descriptions
- Programming Languages
- Repository Stars and Forks
- Username Validation
- Loading Indicators
- Error Handling
- GitHub API Rate Limit Handling
- Network Error Handling
- Responsive Design

## 🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript (ES6+)
- GitHub REST API
- Fetch API
- Async/Await
- Font Awesome
- Google Fonts

## 📂 Project Structure

```text
github-profile-explorer/
│
├── .vscode/
│   └── settings.json
│
├── index.html
├── style.css
├── script.js
└── README.md
```

## 🔗 API Integration

This project uses the GitHub REST API to retrieve public user and repository information.

### User Profile API

```text
https://api.github.com/users/{username}
```

### User Repositories API

```text
https://api.github.com/users/{username}/repos
```

The application uses JavaScript Fetch API and async/await to retrieve and display data.

No API key is required for basic access to public GitHub information. Unauthenticated API rate limits apply.

## 🚀 How to Run the Project

1. Clone this repository:

```bash
git clone https://github.com/saivenkataasrithag25/synent-task3-githubprofileexplorer-asritha.git
```

2. Open the project folder in VS Code.

3. Open `index.html` using the Live Server extension.

4. Enter a GitHub username in the search field.

5. Click the Search button to explore the developer's profile and repositories.

**Note:** An active internet connection is required to fetch information from the GitHub API.

## 🎯 Learning Outcomes

- Working with REST APIs
- Using JavaScript Fetch API
- Understanding Async/Await and Promises
- Handling API responses and errors
- Working with JSON data
- Creating dynamic HTML elements
- Building responsive web applications

## 👩‍💻 Author

**Galla Sai Venkata Asritha**

B.Tech – Computer Science and Engineering

GitHub: [saivenkataasrithag25](https://github.com/saivenkataasrithag25)

## 📄 License

This project is developed for educational and portfolio purposes.
