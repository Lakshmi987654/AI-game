const form = document.getElementById("solverForm");
const lettersInput = document.getElementById("lettersInput");
const searchBtn = document.getElementById("searchBtn");
const clearBtn = document.getElementById("clearBtn");
const resultsGrid = document.getElementById("resultsGrid");
const emptyState = document.getElementById("emptyState");
const errorState = document.getElementById("errorState");
const loadingState = document.getElementById("loadingState");
const statusText = document.getElementById("statusText");
const resultCount = document.getElementById("resultCount");
const themeToggle = document.getElementById("themeToggle");
const themeToggleLabel = document.getElementById("themeToggleLabel");

const storageKey = "word-scramble-theme";

function setTheme(theme) {
  document.body.classList.toggle("theme-dark", theme === "dark");
  document.body.classList.toggle("theme-light", theme !== "dark");
  themeToggleLabel.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  localStorage.setItem(storageKey, theme);
}

function getSavedTheme() {
  const stored = localStorage.getItem(storageKey);
  if (stored === "dark" || stored === "light") {
    return stored;
  }
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setLoading(isLoading) {
  searchBtn.disabled = isLoading;
  clearBtn.disabled = isLoading;
  searchBtn.classList.toggle("loading", isLoading);
  loadingState.classList.toggle("hidden", !isLoading);
}

function showError(message) {
  errorState.textContent = message;
  errorState.classList.remove("hidden");
}

function clearError() {
  errorState.textContent = "";
  errorState.classList.add("hidden");
}

function clearResults() {
  resultsGrid.innerHTML = "";
  resultCount.textContent = "0 words";
  emptyState.classList.remove("hidden");
}

function renderResults(words) {
  resultsGrid.innerHTML = "";
  resultCount.textContent = `${words.length} word${words.length === 1 ? "" : "s"}`;

  if (!words.length) {
    emptyState.textContent = "No matching words found. Try a different scramble.";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  for (const word of words) {
    const card = document.createElement("article");
    card.className = "word-card";

    const title = document.createElement("div");
    title.className = "word-card__word";
    title.textContent = word;

    const meta = document.createElement("div");
    meta.className = "word-card__meta";
    meta.textContent = `${word.length} letters`;

    card.append(title, meta);
    resultsGrid.appendChild(card);
  }
}

async function searchWords() {
  const letters = lettersInput.value.trim();

  clearError();
  emptyState.textContent = "Searching the dictionary...";
  emptyState.classList.remove("hidden");
  resultsGrid.innerHTML = "";
  resultCount.textContent = "0 words";

  if (!letters) {
    showError("Enter some scrambled letters first.");
    return;
  }

  setLoading(true);
  statusText.textContent = "Looking up matches...";

  try {
    const response = await fetch("/solve", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ letters })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong while solving the scramble.");
    }

    renderResults(data.words || []);
    statusText.textContent = "Search complete.";
  } catch (error) {
    showError(error.message || "Unable to reach the solver.");
    statusText.textContent = "Search failed.";
    emptyState.classList.remove("hidden");
    emptyState.textContent = "Fix the issue and try again.";
  } finally {
    setLoading(false);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  searchWords();
});

clearBtn.addEventListener("click", () => {
  lettersInput.value = "";
  lettersInput.focus();
  clearError();
  statusText.textContent = "";
  clearResults();
});

themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("theme-dark") ? "light" : "dark";
  setTheme(nextTheme);
});

setTheme(getSavedTheme());
clearResults();
