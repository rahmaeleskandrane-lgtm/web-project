const fs = require("fs").promises;
const path = require("path");
const { randomUUID } = require("crypto");

const filePath = path.join(__dirname, "../data/links.json");

const MAX_LINKS = 10;

// Allowed platforms only (null = any valid https domain)
const PLATFORMS = {
    linkedin: ["linkedin.com"],
    github: ["github.com"],
    behance: ["behance.net"],
    portfolio: null
};

// Validate platform + url, returns { error } or { url }
function validateLink(platform, url) {
    if (!platform || !Object.keys(PLATFORMS).includes(platform)) {
        return { error: "Platform is not allowed" };
    }

    url = String(url || "").trim();

    if (!url) return { error: "URL is required" };
    if (url.length > 200) return { error: "URL is too long (max 200 characters)" };

    let parsed;
    try {
        parsed = new URL(url);
    } catch {
        return { error: "Invalid URL" };
    }

    if (parsed.protocol !== "https:") {
        return { error: "URL must start with https://" };
    }
    if (parsed.username || parsed.password) {
        return { error: "URL must not contain credentials" };
    }

    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const allowedHosts = PLATFORMS[platform];

    if (allowedHosts) {
        const ok = allowedHosts.some(d => host === d || host.endsWith("." + d));
        if (!ok) return { error: `URL must belong to ${platform}` };
    } else if (!host.includes(".") || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
        return { error: "URL must have a valid domain name" };
    }

    return { url: parsed.toString() };
}

// Read all links
async function readLinks() {
    const data = await fs.readFile(filePath, "utf8");
    return data.trim() ? JSON.parse(data) : [];
}

// Save links
async function saveLinks(links) {
    await fs.writeFile(
        filePath,
        JSON.stringify(links, null, 2),
        "utf8"
    );
}

// Check that a link belongs to the logged-in user
function isOwner(link, req) {
    return String(link.userId) === String(req.session.userId);
}

// Get allowed platforms (for the dropdown)
function getPlatforms(req, res) {
    res.status(200).json(Object.keys(PLATFORMS));
}

// Get logged-in user's links only
async function getAllLinks(req, res) {
    try {
        const links = await readLinks();
        res.status(200).json(links.filter(l => isOwner(l, req)));
    } catch (error) {
        res.status(500).json({ message: "Failed to get links" });
    }
}

// Get one link
async function getLinkById(req, res) {
    try {
        const links = await readLinks();
        const link = links.find(l => l.id === req.params.id && isOwner(l, req));

        if (!link) {
            return res.status(404).json({ message: "Link not found" });
        }

        res.status(200).json(link);
    } catch (error) {
        res.status(500).json({ message: "Failed to get link" });
    }
}

// Add new link
async function addLink(req, res) {
    try {
        const { platform, url } = req.body;

        const result = validateLink(platform, url);
        if (result.error) {
            return res.status(400).json({ message: result.error });
        }

        const links = await readLinks();

        const userLinks = links.filter(l => isOwner(l, req));

        if (userLinks.length >= MAX_LINKS) {
            return res.status(400).json({
                message: `Maximum ${MAX_LINKS} links allowed`
            });
        }

        if (userLinks.some(l => l.url === result.url)) {
            return res.status(409).json({ message: "Link already added" });
        }

        const newLink = {
            id: randomUUID(),
            userId: req.session.userId,
            platform,
            url: result.url
        };

        links.push(newLink);
        await saveLinks(links);

        res.status(201).json({
            message: "Link added successfully",
            link: newLink
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to add link" });
    }
}

// Update link
async function updateLink(req, res) {
    try {
        const links = await readLinks();
        const index = links.findIndex(l => l.id === req.params.id && isOwner(l, req));

        if (index === -1) {
            return res.status(404).json({ message: "Link not found" });
        }

        const { platform, url } = req.body;

        const result = validateLink(platform, url);
        if (result.error) {
            return res.status(400).json({ message: result.error });
        }

        links[index] = {
            id: links[index].id,
            userId: links[index].userId,
            platform,
            url: result.url
        };

        await saveLinks(links);

        res.status(200).json({
            message: "Link updated successfully",
            link: links[index]
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to update link" });
    }
}

// Delete link
async function deleteLink(req, res) {
    try {
        const links = await readLinks();
        const filteredLinks = links.filter(l => !(l.id === req.params.id && isOwner(l, req)));

        if (filteredLinks.length === links.length) {
            return res.status(404).json({ message: "Link not found" });
        }

        await saveLinks(filteredLinks);

        res.status(200).json({ message: "Link deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete link" });
    }
}

module.exports = {
    getPlatforms,
    getAllLinks,
    getLinkById,
    addLink,
    updateLink,
    deleteLink
};