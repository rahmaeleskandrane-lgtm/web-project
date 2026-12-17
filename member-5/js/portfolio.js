
(() => {
    const API = "http://127.0.0.1:3000/api/portfolio";
    const BACKEND_ORIGIN = "http://127.0.0.1:3000";

    const params = new URLSearchParams(window.location.search);

    const allowed = [
        "academic",
        "personal",
        "workshops",
        "seminars"
    ];

    let current = allowed.includes(params.get("section"))
        ? params.get("section")
        : "academic";

    const config = {
        academic: {
            title: "Academic Projects",
            description: "Showcase the academic work you have completed.",
            experience: false
        },

        personal: {
            title: "Personal Projects",
            description: "Share personal projects and the skills you used.",
            experience: false
        },

        workshops: {
            title: "Workshops",
            description: "Add workshops you attended, your experience and a photo or file.",
            experience: true
        },

        seminars: {
            title: "Seminars",
            description: "Add seminars you attended, your impression and a photo or file.",
            experience: true
        }
    };

    const $ = id => document.getElementById(id);

    const grid = $("itemsGrid");
    const loading = $("loading");
    const empty = $("emptyState");
    const dialog = $("itemDialog");
    const form = $("itemForm");
    const notice = $("notice");

    function showNotice(message, isError = false) {
        notice.textContent = message;
        notice.hidden = false;
        notice.classList.toggle("error", isError);
    }

    function clearNotice() {
        notice.hidden = true;
        notice.textContent = "";
        notice.classList.remove("error");
    }

    // Convert relative backend file URLs into absolute backend URLs.
    function getFileURL(fileUrl) {
        if (!fileUrl) return "";

        try {
            return new URL(fileUrl, BACKEND_ORIGIN).href;
        } catch {
            return "";
        }
    }

    async function api(url, options = {}) {
        const response = await fetch(url, {
            credentials: "include",
            ...options
        });

        const contentType = response.headers.get("content-type") || "";

        const data = contentType.includes("application/json")
            ? await response.json()
            : await response.text();

        if (response.status === 401) {
            showNotice(
                "Your main-project session has expired. Please sign in through the main project, then return here.",
                true
            );

            throw new Error("Authentication required.");
        }

        if (!response.ok) {
            const message = typeof data === "object"
                ? data.message || data.error
                : data;

            throw new Error(message || "Request failed.");
        }

        return data;
    }

    function setSection(section) {
        if (!config[section]) return;

        current = section;

        const item = config[current];

        $("sectionTitle").textContent = item.title;
        $("sectionDescription").textContent = item.description;
        $("formTitle").textContent = `Add ${item.title.toLowerCase()}`;

        $("experienceField").hidden = !item.experience;

        document.querySelectorAll(".section-tabs a").forEach(link => {
            const active = link.dataset.section === current;

            link.classList.toggle("active", active);

            if (active) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        const next = new URL(window.location.href);
        next.searchParams.set("section", current);

        history.replaceState({}, "", next);
    }

    function card(item) {
        const article = document.createElement("article");
        article.className = "item-card";

        
// Preview
const preview = document.createElement("div");
preview.className = "item-preview";

if (item.fileUrl) {
    const fileURL = getFileURL(item.fileUrl);

    if (fileURL && item.mimeType?.startsWith("image/")) {

        // Load private image with the user's session
        const imageLink = document.createElement("a");
        imageLink.target = "_blank";
        imageLink.rel = "noopener noreferrer";

        const img = document.createElement("img");
        img.alt = item.title || "Project image";
        img.loading = "lazy";

        imageLink.appendChild(img);
        preview.appendChild(imageLink);

        fetch(fileURL, { credentials: "include" })
            .then(response => {
                if (!response.ok) {
                    throw new Error("Image could not be loaded");
                }
                return response.blob();
            })
            .then(blob => {
                const imageObjectURL = URL.createObjectURL(blob);
                img.src = imageObjectURL;
                imageLink.href = imageObjectURL;
            })
            .catch(() => {
                preview.textContent = "Image unavailable";
            });

    } else if (fileURL) {

        const fileInfo = document.createElement("div");
        fileInfo.className = "file-preview";

        let fileIcon = "📄";

        if (item.mimeType === "application/pdf") {
            fileIcon = "📕";
        } else if (item.mimeType?.includes("word")) {
            fileIcon = "📝";
        } else if (item.mimeType?.includes("powerpoint")) {
            fileIcon = "📊";
        }

        const icon = document.createElement("span");
        icon.className = "file-icon";
        icon.textContent = fileIcon;

        const link = document.createElement("a");
        link.href = fileURL;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "file-chip";
        link.textContent = item.originalFileName || "Open attachment";

        fileInfo.append(icon, link);
        preview.appendChild(fileInfo);

    }
} else {
    preview.textContent =
        current === "academic" || current === "personal"
            ? "▣"
            : "✦";
}


        // Item information
        const body = document.createElement("div");
        body.className = "item-body";

        const title = document.createElement("h3");
        title.textContent = item.title;

        const description = document.createElement("p");
        description.textContent = item.description;

        body.append(title, description);

        if (item.experience) {
            const experience = document.createElement("p");

            experience.className = "item-experience";
            experience.textContent = `My experience: ${item.experience}`;

            body.appendChild(experience);
        }

        const date = document.createElement("p");
        date.className = "item-date";

        if (item.createdAt) {
            const parsedDate = new Date(item.createdAt);

            if (!Number.isNaN(parsedDate.getTime())) {
                date.textContent = parsedDate.toLocaleDateString();
            }
        }

        body.appendChild(date);

        // Delete action
        const actions = document.createElement("div");
        actions.className = "card-actions";

        const del = document.createElement("button");

        del.className = "delete-button";
        del.type = "button";
        del.textContent = "Delete";

        del.addEventListener("click", async () => {
            if (!confirm("Delete this item?")) return;

            del.disabled = true;

            try {
                await api(
                    `${API}/${encodeURIComponent(item.type || current)}/${encodeURIComponent(item.id)}`,
                    { method: "DELETE" }
                );

                showNotice("Item deleted successfully.");
                await loadItems();
            } catch (error) {
                showNotice(error.message, true);
                del.disabled = false;
            }
        });

        actions.appendChild(del);

        article.append(preview, body, actions);

        return article;
    }

    async function loadItems() {
        clearNotice();

        loading.hidden = false;
        empty.hidden = true;

        grid.replaceChildren();

        try {
            const result = await api(
                `${API}/${encodeURIComponent(current)}`
            );

            const items = Array.isArray(result.items)
                ? result.items
                : [];

            items.forEach(item => {
                grid.appendChild(card(item));
            });

            empty.hidden = items.length !== 0;
        } catch (error) {
            if (error.message !== "Authentication required.") {
                showNotice(error.message, true);
            }

            empty.hidden = true;
        } finally {
            loading.hidden = true;
        }
    }

    function openForm() {
        form.reset();

        $("experienceField").hidden = !config[current].experience;

        dialog.showModal();
    }

    function closeForm() {
        if (dialog.open) {
            dialog.close();
        }
    }

    $("openFormBtn").addEventListener("click", openForm);
    $("emptyAddBtn").addEventListener("click", openForm);

    $("closeFormBtn").addEventListener("click", closeForm);
    $("cancelFormBtn").addEventListener("click", closeForm);

    // Add new item
    form.addEventListener("submit", async event => {
        event.preventDefault();

        const button = $("saveItemBtn");

        button.disabled = true;
        button.textContent = "Saving…";

        try {
            const payload = new FormData(form);

            await api(`${API}/${encodeURIComponent(current)}`, {
                method: "POST",
                body: payload
            });

            closeForm();

            await loadItems();

            showNotice("Your item has been saved.");
        } catch (error) {
            showNotice(error.message, true);
        } finally {
            button.disabled = false;
            button.textContent = "Save item";
        }
    });

    // Switch between portfolio sections
    document.querySelectorAll(".section-tabs a").forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();

            const section = link.dataset.section;

            if (!config[section] || section === current) return;

            setSection(section);
            loadItems();
        });
    });

    // Initial page load
    setSection(current);
    loadItems();
})();


// (() => {
//   const API = "http://127.0.0.1:3000/api/portfolio";
//   const params = new URLSearchParams(window.location.search);
//   const allowed = ["academic", "personal", "workshops", "seminars"];
//   let current = allowed.includes(params.get("section")) ? params.get("section") : "academic";

//   const config = {
//     academic: { title: "Academic Projects", description: "Showcase the academic work you have completed.", experience: false },
//     personal: { title: "Personal Projects", description: "Share personal projects and the skills you used.", experience: false },
//     workshops: { title: "Workshops", description: "Add workshops you attended, your experience and a photo or file.", experience: true },
//     seminars: { title: "Seminars", description: "Add seminars you attended, your impression and a photo or file.", experience: true }
//   };

//   const $ = id => document.getElementById(id);
//   const grid = $("itemsGrid");
//   const loading = $("loading");
//   const empty = $("emptyState");
//   const dialog = $("itemDialog");
//   const form = $("itemForm");
//   const notice = $("notice");

//   function showNotice(message, isError = false) {
//     notice.textContent = message;
//     notice.hidden = false;
//     notice.classList.toggle("error", isError);
//   }
//   function clearNotice() { notice.hidden = true; notice.textContent = ""; }

//   async function api(url, options = {}) {
//     const response = await fetch(url, { credentials: "include", ...options });
//     const type = response.headers.get("content-type") || "";
//     const data = type.includes("application/json") ? await response.json() : await response.text();
//     if (response.status === 401) {
//       showNotice("Your main-project session has expired. Please sign in through the main project, then return here.", true);
//       throw new Error("Authentication required.");
//     }
//     if (!response.ok) throw new Error(data.message || data.error || "Request failed.");
//     return data;
//   }

//   function setSection(section) {
//     current = section;
//     const item = config[current];
//     $("sectionTitle").textContent = item.title;
//     $("sectionDescription").textContent = item.description;
//     $("formTitle").textContent = `Add ${item.title.toLowerCase()}`;
//     $("experienceField").hidden = !item.experience;
//     document.querySelectorAll(".section-tabs a").forEach(link => {
//       const active = link.dataset.section === current;
//       link.classList.toggle("active", active);
//       if (active) link.setAttribute("aria-current", "page");
//       else link.removeAttribute("aria-current");
//     });
//     const next = new URL(window.location.href);
//     next.searchParams.set("section", current);
//     history.replaceState({}, "", next);
//   }

//   function card(item) {
//     const article = document.createElement("article");
//     article.className = "item-card";
//     const preview = document.createElement("div");
//     preview.className = "item-preview";
//     if (item.fileUrl && item.mimeType && item.mimeType.startsWith("image/")) {
//       const img = document.createElement("img");
//       img.src = item.fileUrl;
//       img.alt = item.title;
//       preview.appendChild(img);
//     } else if (item.fileUrl) {
//       const a = document.createElement("a");
//       a.href = item.fileUrl;
//       a.target = "_blank";
//       a.rel = "noopener";
//       a.className = "file-chip";
//       a.textContent = item.originalFileName || "Open attachment";
//       preview.appendChild(a);
//     } else {
//       preview.textContent = current === "academic" || current === "personal" ? "▣" : "✦";
//     }

//     const body = document.createElement("div");
//     body.className = "item-body";
//     const title = document.createElement("h3");
//     title.textContent = item.title;
//     const description = document.createElement("p");
//     description.textContent = item.description;
//     body.append(title, description);

//     if (item.experience) {
//       const experience = document.createElement("p");
//       experience.className = "item-experience";
//       experience.textContent = `My experience: ${item.experience}`;
//       body.appendChild(experience);
//     }
//     const date = document.createElement("p");
//     date.className = "item-date";
//     date.textContent = item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "";
//     body.appendChild(date);

//     const actions = document.createElement("div");
//     actions.className = "card-actions";
//     const del = document.createElement("button");
//     del.className = "delete-button";
//     del.type = "button";
//     del.textContent = "Delete";
//     del.addEventListener("click", async () => {
//       if (!confirm("Delete this item?")) return;
//       try {
//         await api(`${API}/${current}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
//         await loadItems();
//       } catch (error) { showNotice(error.message, true); }
//     });
//     actions.appendChild(del);
//     article.append(preview, body, actions);
//     return article;
//   }

//   async function loadItems() {
//     clearNotice();
//     loading.hidden = false;
//     empty.hidden = true;
//     grid.replaceChildren();
//     try {
//       const result = await api(`${API}/${current}`);
//       const items = result.items || [];
//       items.forEach(item => grid.appendChild(card(item)));
//       empty.hidden = items.length !== 0;
//     } catch (error) {
//       if (error.message !== "Authentication required.") showNotice(error.message, true);
//       empty.hidden = true;
//     } finally {
//       loading.hidden = true;
//     }
//   }

//   function openForm() {
//     form.reset();
//     $("experienceField").hidden = !config[current].experience;
//     dialog.showModal();
//   }
//   function closeForm() { dialog.close(); }

//   $("openFormBtn").addEventListener("click", openForm);
//   $("emptyAddBtn").addEventListener("click", openForm);
//   $("closeFormBtn").addEventListener("click", closeForm);
//   $("cancelFormBtn").addEventListener("click", closeForm);

//   form.addEventListener("submit", async event => {
//     event.preventDefault();
//     const button = $("saveItemBtn");
//     button.disabled = true;
//     button.textContent = "Saving…";
//     try {
//       const payload = new FormData(form);
//       await api(`${API}/${current}`, { method: "POST", body: payload });
//       closeForm();
//       await loadItems();
//       showNotice("Your item has been saved.");
//     } catch (error) {
//       showNotice(error.message, true);
//     } finally {
//       button.disabled = false;
//       button.textContent = "Save item";
//     }
//   });

//   document.querySelectorAll(".section-tabs a").forEach(link => {
//     link.addEventListener("click", event => {
//       event.preventDefault();
//       const section = link.dataset.section;
//       setSection(section);
//       loadItems();
//     });
//   });

//   setSection(current);
//   loadItems();
// })();
