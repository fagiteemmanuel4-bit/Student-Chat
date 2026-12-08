// Any website domain -> its favicon. Unknown domains return a generic icon, so SchoolIcon also falls back to initials on error.
export const faviconUrl = (domain, size = 64) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${size}`
