// Get HTML elements
const platformInput = document.getElementById("platform");
const urlInput = document.getElementById("url");
const addButton = document.getElementById("addLink");
const linksContainer = document.getElementById("linksContainer");

// Works from Live Server (port 5501) and from the backend (port 3000)
const API_BASE = location.port === "3000" ? "" : "http://127.0.0.1:3000";
const API_URL = API_BASE + "/api/links";

// Links loaded from the server
let professionalLinks = [];

// Convert dropdown value (LinkedIn) to server value (linkedin)
function toServerPlatform(platform) {
    return String(platform).toLowerCase();
}

// Convert server value (linkedin) to display name (LinkedIn)
const displayNames = {
    linkedin: "LinkedIn",
    github: "GitHub",
    behance: "Behance",
    portfolio: "Portfolio"
};

// Helper: call the server and return JSON (throws Error with server message)
async function request(url, options = {}) {
    const response = await fetch(url, {
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        ...options
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// Load links from the server
async function loadLinks() {
    try {
        professionalLinks = await request(API_URL);
        displayLinks();
    } catch (error) {
        alert("Could not load links: " + error.message);
    }
}

// Display links
function displayLinks() {
    linksContainer.replaceChildren();

    if (professionalLinks.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No links added yet.";
        linksContainer.appendChild(message);
        return;
    }

    professionalLinks.forEach((link) => {

        const card = document.createElement("div");
        card.className = "link-card";

        const title = document.createElement("h3");
        title.textContent = displayNames[link.platform] || link.platform;

        const anchor = document.createElement("a");
        anchor.textContent = link.url;
        anchor.href = link.url;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editLink(link);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteLink(link);
        });

        card.append(title, anchor, editButton, deleteButton);
        linksContainer.appendChild(card);
    });
}

// Add new link
async function addLink() {
    const platform = platformInput.value;
    const url = urlInput.value.trim();

    if (!platform || !url) {
        alert("Please choose a platform and enter a URL.");
        return;
    }

    try {
        await request(API_URL, {
            method: "POST",
            body: JSON.stringify({
                platform: toServerPlatform(platform),
                url: url
            })
        });

        platformInput.value = "";
        urlInput.value = "";

        await loadLinks();
        alert("Link added successfully!");
    } catch (error) {
        alert(error.message);
    }
}

// Edit link
async function editLink(link) {
    const newURL = prompt("Enter the new URL:", link.url);

    if (newURL === null) return;

    try {
        await request(`${API_URL}/${link.id}`, {
            method: "PUT",
            body: JSON.stringify({
                platform: link.platform,
                url: newURL.trim()
            })
        });

        await loadLinks();
    } catch (error) {
        alert(error.message);
    }
}

// Delete link
async function deleteLink(link) {
    if (!confirm("Are you sure you want to delete this link?")) {
        return;
    }

    try {
        await request(`${API_URL}/${link.id}`, { method: "DELETE" });
        await loadLinks();
    } catch (error) {
        alert(error.message);
    }
}

// Button event
addButton.addEventListener("click", addLink);

// Show saved links when page opens
loadLinks();